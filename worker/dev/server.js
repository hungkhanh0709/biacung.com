// Local vote API on http://localhost:8787, using node:sqlite instead of D1 (no Cloudflare account needed).
// Run the site with `npm start` and this server with `npm run vote:dev`; the vote page on localhost talks to it.
import http from "node:http";
import { fileURLToPath } from "node:url";
import { handleRequest } from "../src/index.js";
import { createSqliteD1 } from "./d1-sqlite.js";

const PORT = Number(process.env.VOTE_PORT) || 8787;
const DB_PATH = fileURLToPath(new URL("./local-votes.sqlite", import.meta.url));
const env = {
  DB: createSqliteD1(DB_PATH),
  IP_SALT: "local-dev",
  MAX_VOTES_PER_IP: process.env.MAX_VOTES_PER_IP || "1000",
  TURNSTILE_SITE_KEY: ""
};

const server = http.createServer(async (req, res) => {
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(chunk);
  }
  const body = Buffer.concat(chunks);
  const request = new Request(`http://localhost:${PORT}${req.url}`, {
    method: req.method,
    headers: { ...req.headers, "cf-connecting-ip": req.socket.remoteAddress || "" },
    body: ["GET", "HEAD"].includes(req.method) ? undefined : body
  });

  const response = await handleRequest(request, env);
  res.writeHead(response.status, Object.fromEntries(response.headers));
  res.end(Buffer.from(await response.arrayBuffer()));
});

server.listen(PORT, () => {
  console.log(`Vote API: http://localhost:${PORT}/api/vote/andersen-s500 (data: ${DB_PATH})`);
});
