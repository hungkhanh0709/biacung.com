// Motion QA for /story/kim-dung/ on an emulated phone (390x844, CPU slowed 4x).
//   node script/kim-dung-art/qa_motion.mjs [baseUrl] [label] [--reduced]
// Needs the site running (npm start). Output: .cache/kim-dung-qa/motion-<label>/
//   report.json  numbers below
//   frames/      screencast frames of one fast fling, through to the settled state
//                (make a strip with: python3 script/kim-dung-art/qa_sheet.py --motion <label>)
// --reduced runs the same tests with prefers-reduced-motion: reduce.
// What it measures:
//   1. Fast and slow flings: gap between the page's own animation frames, long frames,
//      DOM writes per frame, and main-thread time by kind (from a trace).
//   2. Rest states: stop anywhere, wait, then look for things left half faded,
//      two paintings mixed, or rail labels on top of each other.
//   3. Slow drag: share of the scroll during which visible words do not move with the finger.
//   4. Figure rooms (plain paper, phone layout): a fling into the room must show the figure whole
//      for a moment before it steps back for its words (wholeMs); a fling back up out of the words
//      must not flash it (backPeak stays at the pale level); a slow scroll back up must bring it
//      back whole in the gap above the words (upPeak); arriving from the chapter below, it must
//      show whole for a moment too (belowMs).
import { chromium } from "playwright-core";
import fs from "node:fs";
import path from "node:path";

const ARGS = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const REDUCED = process.argv.includes("--reduced");
const BASE = ARGS[0] || "http://localhost:3000";
const LABEL = ARGS[1] || (REDUCED ? "reduced" : "now");
const OUT = path.resolve(`.cache/kim-dung-qa/motion-${LABEL}`);
fs.rmSync(path.join(OUT, "frames"), { recursive: true, force: true });
fs.mkdirSync(path.join(OUT, "frames"), { recursive: true });

const browser = await chromium.launch({ channel: "chrome", headless: true });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, reducedMotion: REDUCED ? "reduce" : "no-preference" });
const page = await ctx.newPage();
const cdp = await ctx.newCDPSession(page);
await page.goto(`${BASE}/story/kim-dung/?m=${Date.now()}`, { waitUntil: "networkidle" });
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(1200);

const pct = (a, p) => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y); return +s[Math.min(s.length - 1, Math.floor(p * s.length))].toFixed(1); };
const report = { label: LABEL, reducedMotion: REDUCED, flings: [], rest: {}, drag: {} };

// Page-side recorders: animation frame times, DOM mutations, long animation frames.
await page.evaluate(() => {
  const m = (window.__m = { on: false, frames: [], muts: 0, loaf: [] });
  const loop = (t) => { if (m.on) m.frames.push(t); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
  new MutationObserver((list) => { if (m.on) m.muts += list.length; })
    .observe(document.documentElement, { subtree: true, attributes: true, childList: true, characterData: true });
  try {
    new PerformanceObserver((l) => {
      if (!m.on) return;
      for (const e of l.getEntries()) m.loaf.push({ d: Math.round(e.duration), block: Math.round(e.blockingDuration || 0) });
    }).observe({ type: "long-animation-frame" });
  } catch { /* not supported */ }
});

async function waitStill() {
  let last = -1, still = 0;
  for (let n = 0; n < 80 && still < 4; n++) {
    const y = await page.evaluate(() => scrollY);
    still = y === last ? still + 1 : 0; last = y;
    await page.waitForTimeout(100);
  }
  return last;
}

// Collect a trace of one fling: main-thread time by kind.
async function traced(fn) {
  const chunks = [];
  const done = new Promise((res) => cdp.once("Tracing.tracingComplete", res));
  await cdp.send("Tracing.start", {
    transferMode: "ReturnAsStream",
    traceConfig: { includedCategories: ["devtools.timeline", "disabled-by-default-devtools.timeline", "blink"] },
  });
  await fn();
  await cdp.send("Tracing.end");
  const { stream } = await done;
  for (;;) {
    const r = await cdp.send("IO.read", { handle: stream, size: 1 << 20 });
    chunks.push(r.base64Encoded ? Buffer.from(r.data, "base64").toString() : r.data);
    if (r.eof) break;
  }
  await cdp.send("IO.close", { handle: stream });
  const events = JSON.parse(chunks.join("")).traceEvents || JSON.parse(chunks.join(""));
  // Find the renderer main thread of this page.
  const names = events.filter((e) => e.ph === "M" && e.name === "thread_name");
  const main = names.filter((e) => e.args.name === "CrRendererMain").map((e) => `${e.pid}:${e.tid}`);
  const kinds = { script: ["FunctionCall", "FireAnimationFrame", "TimerFire", "EventDispatch", "v8.callFunction"], style: ["UpdateLayoutTree", "RecalculateStyles"], layout: ["Layout"], paint: ["Paint", "PaintImage", "PrePaint", "Layerize", "UpdateLayer"], decode: ["Decode Image", "ImageDecodeTask", "Decode LazyPixelRef"] };
  const sum = Object.fromEntries(Object.keys(kinds).map((k) => [k, 0]));
  for (const e of events) {
    if (e.ph !== "X" || !main.includes(`${e.pid}:${e.tid}`)) continue;
    for (const [k, list] of Object.entries(kinds)) if (list.includes(e.name)) sum[k] += (e.dur || 0) / 1000;
  }
  return Object.fromEntries(Object.entries(sum).map(([k, v]) => [k, Math.round(v)]));
}

async function fling(name, dy, speed, film = false) {
  const from = await page.evaluate(() => scrollY);
  const frames = [];
  const onFrame = async (f) => {
    frames.push({ t: f.metadata.timestamp, data: f.data });
    try { await cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }); } catch { /* closed */ }
  };
  if (film) { cdp.on("Page.screencastFrame", onFrame); await cdp.send("Page.startScreencast", { format: "jpeg", quality: 55, maxWidth: 390, maxHeight: 844, everyNthFrame: 1 }); }
  await page.evaluate(() => { Object.assign(window.__m, { on: true, frames: [], muts: 0, loaf: [] }); });
  const t0 = Date.now();
  const main = await traced(async () => {
    await cdp.send("Input.synthesizeScrollGesture", { x: 195, y: dy < 0 ? 680 : 220, yDistance: dy, speed, gestureSourceType: "touch", preventFling: false });
    await waitStill();
  });
  const ms = Date.now() - t0;
  const m = await page.evaluate(() => { window.__m.on = false; return { frames: window.__m.frames, muts: window.__m.muts, loaf: window.__m.loaf }; });
  if (film) {
    // Keep filming after the scroll stops, so the strip ends on the settled stage.
    await page.waitForTimeout(1200);
    await cdp.send("Page.stopScreencast"); cdp.off("Page.screencastFrame", onFrame);
    frames.forEach((f, k) => fs.writeFileSync(path.join(OUT, "frames", `${String(k).padStart(3, "0")}-${Math.round((f.t - frames[0].t) * 1000)}ms.jpg`), Buffer.from(f.data, "base64")));
  }
  const gaps = m.frames.slice(1).map((t, k) => t - m.frames[k]);
  const to = await page.evaluate(() => scrollY);
  const r = {
    name, travelled: Math.round(to - from), ms, frames: m.frames.length,
    gapP50: pct(gaps, 0.5), gapP95: pct(gaps, 0.95), gapMax: +Math.max(0, ...gaps).toFixed(1),
    over20ms: gaps.filter((g) => g > 20).length, over34ms: gaps.filter((g) => g > 34).length,
    domWritesPerFrame: +(m.muts / Math.max(1, m.frames.length)).toFixed(1),
    longFrames: m.loaf.length, mainThreadMs: main,
  };
  report.flings.push(r);
  console.log(name, JSON.stringify(r));
}

// 1. Flings, CPU slowed 4x like a mid-range phone.
await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
await page.evaluate(() => { const s = document.getElementById("thien-long"); scrollTo(0, s.offsetTop); });
await page.waitForTimeout(1500);
await fling("fast-1", -1400, 5000, true);
await fling("fast-2", -1400, 5000);
await fling("fast-3", -1400, 5000);
await fling("slow-1", -500, 900);
await fling("slow-2", -500, 900);
await fling("back-up", 1400, 5000);
await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });

// 2. Rest states: stop at many places, wait for anything time-based to finish, then look.
const story = await page.evaluate(() => {
  const s = [...document.querySelectorAll("main [data-stop]")];
  return { top: s[1].offsetTop, end: document.querySelector(".after").offsetTop - innerHeight };
});
const N = 60, rest = [];
for (let k = 0; k < N; k++) {
  const y = Math.round(story.top + (story.end - story.top) * (k + 0.37) / N);
  await page.evaluate((y) => scrollTo(0, y), y);
  // A figure that arrives with its words holds whole for 1.2s, then steps back in 0.5s.
  await page.waitForTimeout(2000);
  const found = await page.evaluate(() => {
    const out = [];
    const vh = innerHeight;
    const seen = (el) => { const r = el.getBoundingClientRect(); return r.height > 0 && r.bottom > 0 && r.top < vh; };
    const op = (el) => { let o = 1; for (let n = el; n && n !== document.documentElement; n = n.parentElement) { const cs = getComputedStyle(n); if (cs.visibility === "hidden" || cs.display === "none") return 0; o *= +cs.opacity; } return o; };
    const check = (el, name, restAt) => { if (!seen(el)) return; const o = op(el); if (!restAt.some((v) => Math.abs(o - v) < 0.05)) out.push(`${name} ${o.toFixed(2)}`); };
    document.querySelectorAll("main .copy > :is(h1, h2, p, dl, .more, .deck)").forEach((el) => check(el, `words#${el.closest("section").id}`, [0, 1]));
    const scenes = [...document.querySelectorAll("#stage .sc")].filter((s) => op(s) > 0.05);
    if (scenes.length > 1) out.push(`${scenes.length} paintings mixed`);
    // A painting rests at full strength or at the dim its chapter asks for (data-dim).
    const dims = [1, ...[...document.querySelectorAll("main [data-dim]")].map((c) => +c.dataset.dim)];
    scenes.forEach((s, k) => check(s, `painting${k}`, dims));
    // A portrait rests in full, or stepped back behind the words (phone layout).
    document.querySelectorAll("#stage .fig").forEach((f, k) => {
      if (op(f) <= 0.05) return;
      check(f, `portrait-frame${k}`, [1]);
      const img = f.querySelector(".portrait");
      if (img) check(img, `portrait${k}`, [1, 0.26]);
    });
    const labels = [...document.querySelectorAll(".rail-svg text.han")].filter((t) => op(t) > 0.15).map((t) => t.getBoundingClientRect().left).sort((a, b) => a - b);
    if (labels.some((x, k) => k && x - labels[k - 1] < 12)) out.push("rail labels overlap");
    return out;
  });
  if (found.length) rest.push({ y, found });
}
report.rest = { positions: N, withHalfStates: rest.length, share: +(rest.length / N).toFixed(2), samples: rest.slice(0, 12) };
console.log("rest", JSON.stringify({ positions: N, withHalfStates: rest.length }));

// 3. Slow drag: does visible text move with the finger?
const drag = await page.evaluate(async ({ top, end }) => {
  const step = 24; let pinned = 0, moving = 0, empty = 0, prev = null;
  const vh = innerHeight;
  const visibleWords = () => {
    for (const el of document.querySelectorAll("main .copy > :is(h1, h2, p, dl, .more, .deck)")) {
      const r = el.getBoundingClientRect();
      if (r.bottom < 60 || r.top > vh - 120 || r.height === 0) continue;
      let o = 1; for (let n = el; n && n.tagName !== "MAIN"; n = n.parentElement) o *= +getComputedStyle(n).opacity;
      if (o > 0.5) return { el, top: r.top };
    }
    return null;
  };
  for (let y = top; y < end; y += step) {
    scrollTo(0, y);
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const w = visibleWords();
    if (!w) empty += step;
    else if (prev && prev.el === w.el && Math.abs(prev.top - w.top) < step / 3) pinned += step;
    else moving += step;
    prev = w;
  }
  const all = pinned + moving + empty;
  return { pinned: +(pinned / all).toFixed(2), moving: +(moving / all).toFixed(2), noWords: +(empty / all).toFixed(2), screens: +(all / vh).toFixed(1) };
}, story);
report.drag = drag;
console.log("drag", JSON.stringify(drag));

// 4. Figure rooms: fling in from the chapter above, then fling back up out of the words.
// The fling starts with section `from` (default: the room itself) at startVh screens from the top.
async function figureFling(id, startVh, dy, speed, from = id) {
  await page.evaluate(([id, v]) => { const s = document.getElementById(id); scrollTo(0, s.getBoundingClientRect().top + scrollY - innerHeight * v); }, [from, startVh]);
  await page.waitForTimeout(2200);
  await page.evaluate((id) => {
    const log = (window.__fig = []), t0 = performance.now();
    const sec = document.getElementById(id), hero = sec.dataset.hero, wpn = sec.dataset.weapon;
    const loop = (t) => {
      const f = hero ? [...document.querySelectorAll("#stage .fig")].find((e) => e.querySelector(".portrait")?.src.includes(`portrait-${hero}.`))
        : [...document.querySelectorAll("#stage img.weapon")].find((e) => e.src.includes(`/${wpn}.webp`));
      const p = hero ? f?.querySelector(".portrait") : null;
      log.push({ t: t - t0, o: (f ? +getComputedStyle(f).opacity : 0) * (p ? +getComputedStyle(p).opacity : 1) });
      if (t - t0 < 3600) requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }, id);
  await cdp.send("Input.synthesizeScrollGesture", { x: 195, y: dy < 0 ? 700 : 200, yDistance: dy, speed, gestureSourceType: "touch", preventFling: false });
  await page.waitForTimeout(3700);
  return page.evaluate(() => window.__fig);
}
const rooms = await page.evaluate(() => {
  const all = [...document.querySelectorAll('main [data-stop][data-scene="none"]')].filter((s) => s.dataset.hero || s.dataset.weapon);
  return [...new Set([all[0], all[1], all.find((s) => !s.dataset.hero), all.at(-1)].filter(Boolean).map((s) => s.id))];
});
// Reduced motion from the start gives a plain article (no .live), with no stage to check.
const liveStory = await page.evaluate(() => document.documentElement.classList.contains("live"));
report.figures = [];
for (const id of liveStory ? rooms : []) {
  const into = await figureFling(id, 1.6, -1100, 3200);
  const k0 = into.findIndex((r) => r.o >= 0.85);
  const k1 = k0 < 0 ? -1 : into.findIndex((r, k) => k > k0 && r.o < 0.85);
  const wholeMs = k0 < 0 ? 0 : Math.round((k1 < 0 ? into.at(-1).t : into[k1].t) - into[k0].t);
  const back = await figureFling(id, -0.35, 1000, 3000);
  const backPeak = +Math.max(...back.map((r) => r.o)).toFixed(2);
  const up = await figureFling(id, -0.35, 950, 350);
  const upPeak = +Math.max(...up.map((r) => r.o)).toFixed(2);
  const next = await page.evaluate((id) => { let n = document.getElementById(id).nextElementSibling; while (n && !n.matches("[data-stop]")) n = n.nextElementSibling; return n?.id || null; }, id);
  let belowMs = null;
  if (next) {
    const below = await figureFling(id, 0.45, 350, 400, next);
    const b0 = below.findIndex((r) => r.o >= 0.85), b1 = b0 < 0 ? -1 : below.findIndex((r, k) => k > b0 && r.o < 0.85);
    belowMs = b0 < 0 ? 0 : Math.round((b1 < 0 ? below.at(-1).t : below[b1].t) - below[b0].t);
  }
  const r = { id, wholeMs, backPeak, upPeak, belowMs, ok: wholeMs >= 800 && backPeak <= 0.35 && upPeak >= 0.85 && (belowMs === null || belowMs >= 800) };
  report.figures.push(r);
  console.log("figure", JSON.stringify(r));
}

fs.writeFileSync(path.join(OUT, "report.json"), JSON.stringify(report, null, 2));
await browser.close();
