// Whole-page QA for /story/kim-dung/: screenshots of every chapter plus automatic checks.
//   node script/kim-dung-art/qa_page.mjs [baseUrl]
// Needs the site running (npm start). Output: .cache/kim-dung-qa/ (shots + report.json),
// then run qa_sheet.py to build the contact sheets.
import { chromium } from "playwright-core";
import fs from "node:fs";
import path from "node:path";

const BASE = process.argv[2] || "http://localhost:3000";
const OUT = path.resolve(".cache/kim-dung-qa");
fs.mkdirSync(OUT, { recursive: true });

const VIEWS = [
  { name: "m390", width: 390, height: 844, mobile: true },
  { name: "m375", width: 375, height: 667, mobile: true },
  { name: "d1440", width: 1440, height: 900, mobile: false },
  { name: "d1366", width: 1366, height: 650, mobile: false },
];
// Views that get screenshots (all of them; trim this list for a quick run).
const SHOOT = new Set(VIEWS.map((v) => v.name));

const browser = await chromium.launch({ channel: "chrome", headless: true });
const report = { views: {} };

for (const v of VIEWS) {
  const ctx = await browser.newContext({
    viewport: { width: v.width, height: v.height },
    deviceScaleFactor: 1,
    isMobile: v.mobile,
    hasTouch: v.mobile,
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  page.on("response", (r) => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
  await page.goto(`${BASE}/story/kim-dung/?qa=${Date.now()}`, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);

  // Static checks, read once per view.
  const info = await page.evaluate(() => {
    const out = [];
    let prevStage = "";
    for (const s of document.querySelectorAll("main section")) {
      const hero = s.classList.contains("hero");
      // A chapter brings a new stage when it has its own portrait or weapon, or a painting the last one did not show.
      const stage = hero ? `hero:${s.id}` : s.dataset.weapon ? `weapon:${s.dataset.weapon}` : s.dataset.scene || "";
      out.push({
        id: s.id,
        hero,
        newStage: stage !== prevStage && stage !== "none",
        book: !!s.querySelector(".copy .book"),
        kit: hero ? s.querySelectorAll(".kit dd, .kit li, .kit div").length : null,
        h2: (s.querySelector("h2")?.textContent || "").trim(),
      });
      prevStage = stage;
    }
    return out;
  });
  const overflowX = await page.evaluate(() => document.scrollingElement.scrollWidth - innerWidth);

  const shots = [];
  if (SHOOT.has(v.name)) {
    for (const ch of info) {
      // Rest states a reader meets in the flowing story:
      //   room  - the stage alone, the words still under the timeline (only when the stage changes)
      //   read  - the first words just under the menu bar (where the contents menu lands)
      //   story - a character's story in the middle of the screen
      //   end   - the last lines above the timeline, when the words are taller than the screen
      const spots = await page.evaluate((id) => {
        const s = document.getElementById(id), c = s.querySelector(".copy");
        const vh = innerHeight, bar = document.querySelector(".bar").offsetHeight;
        const hud = document.getElementById("hud").offsetHeight;
        const top = (el) => el.getBoundingClientRect().top + scrollY;
        const r = c.getBoundingClientRect(), copyTop = r.top + scrollY, copyBottom = copyTop + r.height;
        const out = [["room", copyTop - (vh - hud + 8)], ["read", copyTop - bar - 16]];
        const more = s.querySelector(".more");
        if (more) out.push(["story", top(more) - vh * 0.45]);
        if (r.height > vh - bar - hud - 32) out.push(["end", copyBottom - (vh - hud - 16)]);
        return out.map(([t, y]) => [t, Math.max(0, Math.round(y))]);
      }, ch.id);
      for (const [tag, y] of spots) {
        if (tag === "room" && !ch.newStage) continue;
        await page.evaluate((y) => scrollTo(0, y), y);
        await page.waitForTimeout(1300);
        let broken = await page.evaluate(() =>
          [...document.querySelectorAll("#stage img, main img")]
            .filter((i) => i.getBoundingClientRect().height > 0 && i.complete && i.naturalWidth === 0)
            .map((i) => i.getAttribute("src")));
        // The portrait lives in the fixed stage and is swapped in by script.
        const portrait = ch.hero ? await page.evaluate((id) =>
          [...document.querySelectorAll("#stage .fig.on img.portrait")].some((i) =>
            i.src.includes(`portrait-${id}.webp`) && i.naturalWidth > 0), ch.id) : true;
        if (!portrait) broken.push(`portrait-${ch.id} not shown`);
        const file = `${v.name}-${String(shots.length).padStart(3, "0")}-${ch.id}-${tag}.jpg`;
        await page.screenshot({ path: path.join(OUT, file), type: "jpeg", quality: 70 });
        shots.push({ file, id: ch.id, beat: tag, broken });
      }
    }
    // The part after the story: start here, couplet, footer.
    for (const id of ["bat-dau", "cau-doi"]) {
      await page.evaluate((id) => document.getElementById(id)?.scrollIntoView(), id);
      await page.waitForTimeout(700);
      const file = `${v.name}-${String(shots.length).padStart(3, "0")}-${id}.jpg`;
      await page.screenshot({ path: path.join(OUT, file), type: "jpeg", quality: 70 });
      shots.push({ file, id, beat: "", broken: [] });
    }
  }

  report.views[v.name] = { info, shots, errors, overflowX };
  await ctx.close();
}
await browser.close();

// Plain list of problems found automatically.
const problems = [];
for (const [name, r] of Object.entries(report.views)) {
  for (const ch of r.info) {
    if (!ch.book && ch.id !== "mo-dau") problems.push(`${name} ${ch.id}: missing book/context line`);
  }
  if (r.overflowX > 1) problems.push(`${name}: page is ${r.overflowX}px wider than the screen`);
  for (const s of r.shots) if (s.broken.length) problems.push(`${name} ${s.id}: broken image ${s.broken.join(", ")}`);
  for (const e of new Set(r.errors)) problems.push(`${name} console/network: ${e}`);
}
report.problems = problems;
fs.writeFileSync(path.join(OUT, "report.json"), JSON.stringify(report, null, 2));
console.log(problems.length ? problems.join("\n") : "no automatic problems");
console.log(`shots: ${OUT}`);
