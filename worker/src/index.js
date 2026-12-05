// Vote API for biacung.com, served by a Cloudflare Worker on the route biacung.com/api/vote*.
//   GET  /api/vote/:pollId  -> live results
//   POST /api/vote/:pollId  -> cast one vote { device_id, option_id, other_text?, turnstile_token? }
import { getPoll, getPollStatus } from "./polls.js";

const ROUTE_PATTERN = /^\/api\/vote\/([a-z0-9-]{1,64})\/?$/;
const DEVICE_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_BODY_BYTES = 4096;
const DEFAULT_MAX_VOTES_PER_IP = 30;
const ALLOWED_ORIGINS = new Set(["https://biacung.com", "https://www.biacung.com"]);
const LOCAL_ORIGIN_PATTERN = /^http:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?$/;
const TURNSTILE_VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

function isAllowedOrigin(origin) {
  return ALLOWED_ORIGINS.has(origin) || LOCAL_ORIGIN_PATTERN.test(origin);
}

// The site calls the API from the same origin; CORS headers are only needed for local development.
function corsHeaders(request) {
  const origin = request.headers.get("Origin") || "";
  if (!origin || !isAllowedOrigin(origin)) {
    return {};
  }
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin"
  };
}

function json(request, status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      ...corsHeaders(request)
    }
  });
}

// Trim, drop control characters, squeeze spaces and cut to the poll's limit.
export function cleanOtherText(value, maxLength) {
  if (typeof value !== "string") {
    return "";
  }
  return value
    .replace(/[\u0000-\u001f\u007f-\u009f]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLength);
}

async function sha256Hex(text) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function readResults(env, poll) {
  const { results } = await env.DB.prepare("SELECT option_id, count FROM vote_tallies WHERE poll_id = ?")
    .bind(poll.id)
    .all();
  const counts = Object.fromEntries(poll.options.map((option) => [option.id, 0]));
  (results || []).forEach((row) => {
    if (Object.hasOwn(counts, row.option_id)) {
      counts[row.option_id] = Number(row.count) || 0;
    }
  });
  const total = Object.values(counts).reduce((sum, count) => sum + count, 0);
  return {
    poll_id: poll.id,
    status: getPollStatus(poll),
    total,
    counts,
    updated_at: new Date().toISOString(),
    turnstile_site_key: env.TURNSTILE_SITE_KEY || ""
  };
}

async function verifyTurnstile(env, token, ip) {
  if (!env.TURNSTILE_SECRET) {
    return true;
  }
  if (typeof token !== "string" || !token) {
    return false;
  }
  const form = new FormData();
  form.append("secret", env.TURNSTILE_SECRET);
  form.append("response", token);
  if (ip) {
    form.append("remoteip", ip);
  }
  try {
    const response = await fetch(TURNSTILE_VERIFY_URL, { method: "POST", body: form });
    const outcome = await response.json();
    return outcome.success === true;
  } catch (error) {
    return false;
  }
}

async function readJsonBody(request) {
  const text = await request.text();
  if (new TextEncoder().encode(text).length > MAX_BODY_BYTES) {
    return { error: "payload_too_large" };
  }
  try {
    const body = JSON.parse(text);
    return body && typeof body === "object" && !Array.isArray(body) ? { body } : { error: "invalid_body" };
  } catch (error) {
    return { error: "invalid_body" };
  }
}

function isUniqueViolation(error) {
  return /UNIQUE constraint failed|SQLITE_CONSTRAINT/i.test(String(error?.message || error));
}

async function findVote(env, poll, deviceId) {
  return env.DB.prepare("SELECT option_id, other_text FROM votes WHERE poll_id = ? AND device_id = ?")
    .bind(poll.id, deviceId)
    .first();
}

async function handleVote(request, env, poll) {
  const origin = request.headers.get("Origin");
  if (origin && !isAllowedOrigin(origin)) {
    return json(request, 403, { error: "forbidden_origin" });
  }
  if (!/^application\/json\b/i.test(request.headers.get("Content-Type") || "")) {
    return json(request, 415, { error: "unsupported_media_type" });
  }

  const { body, error } = await readJsonBody(request);
  if (error) {
    return json(request, error === "payload_too_large" ? 413 : 400, { error });
  }

  const status = getPollStatus(poll);
  if (status !== "open") {
    return json(request, 403, { error: status === "upcoming" ? "poll_not_open" : "poll_closed" });
  }

  const deviceId = typeof body.device_id === "string" ? body.device_id.toLowerCase() : "";
  if (!DEVICE_ID_PATTERN.test(deviceId)) {
    return json(request, 400, { error: "invalid_device" });
  }

  const option = poll.options.find((item) => item.id === body.option_id);
  if (!option) {
    return json(request, 400, { error: "invalid_option" });
  }
  const otherText = option.allows_text ? cleanOtherText(body.other_text, poll.other_max_length || 80) : "";

  const ip = request.headers.get("CF-Connecting-IP") || "";
  if (!(await verifyTurnstile(env, body.turnstile_token, ip))) {
    return json(request, 403, { error: "captcha_failed" });
  }

  const existing = await findVote(env, poll, deviceId);
  if (existing) {
    return json(request, 409, {
      error: "already_voted",
      your_choice: existing.option_id,
      results: await readResults(env, poll)
    });
  }

  // Store only a salted hash of the IP, never the IP itself.
  const ipHash = ip ? await sha256Hex(`${env.IP_SALT || ""}:${poll.id}:${ip}`) : null;
  if (ipHash) {
    const limit = Number(env.MAX_VOTES_PER_IP) || DEFAULT_MAX_VOTES_PER_IP;
    const row = await env.DB.prepare("SELECT COUNT(*) AS n FROM votes WHERE poll_id = ? AND ip_hash = ?")
      .bind(poll.id, ipHash)
      .first();
    if (Number(row?.n) >= limit) {
      return json(request, 429, { error: "too_many_votes" });
    }
  }

  // Both statements run in one transaction: if the device already voted, the tally is not changed.
  try {
    await env.DB.batch([
      env.DB.prepare(
        "INSERT INTO votes (poll_id, device_id, option_id, other_text, ip_hash, created_at) VALUES (?, ?, ?, ?, ?, ?)"
      ).bind(poll.id, deviceId, option.id, otherText || null, ipHash, new Date().toISOString()),
      env.DB.prepare(
        "INSERT INTO vote_tallies (poll_id, option_id, count) VALUES (?, ?, 1) " +
          "ON CONFLICT (poll_id, option_id) DO UPDATE SET count = count + 1"
      ).bind(poll.id, option.id)
    ]);
  } catch (insertError) {
    if (!isUniqueViolation(insertError)) {
      throw insertError;
    }
    const raced = await findVote(env, poll, deviceId);
    return json(request, 409, {
      error: "already_voted",
      your_choice: raced?.option_id || option.id,
      results: await readResults(env, poll)
    });
  }

  return json(request, 201, { ok: true, your_choice: option.id, results: await readResults(env, poll) });
}

export async function handleRequest(request, env) {
  const url = new URL(request.url);
  const match = url.pathname.match(ROUTE_PATTERN);
  const poll = match ? getPoll(match[1]) : null;
  if (!poll) {
    return json(request, 404, { error: "not_found" });
  }

  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders(request) });
  }

  try {
    if (request.method === "GET") {
      return json(request, 200, await readResults(env, poll));
    }
    if (request.method === "POST") {
      return await handleVote(request, env, poll);
    }
  } catch (error) {
    // D1 errors (including the free plan's daily limit) end up here; the page shows a "try later" message.
    console.error("vote api error", error);
    return json(request, 503, { error: "unavailable" });
  }

  return json(request, 405, { error: "method_not_allowed" });
}

export default {
  fetch: handleRequest
};
