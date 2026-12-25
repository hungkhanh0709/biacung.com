// Whole-page QA for /kim-dung/: screenshots of every chapter plus automatic checks.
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
];
// Only these sizes get screenshots; m375 is checked for overflow only.
const SHOOT = new Set(["m390", "d1440"]);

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
  await page.goto(`${BASE}/kim-dung/?qa=${Date.now()}`, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);

  // Static checks, read once per view.
  const info = await page.evaluate(() => {
    const out = [];
    for (const s of document.querySelectorAll("main section")) {
      const c = s.querySelector(".copy");
      const hero = s.classList.contains("hero");
      out.push({
        id: s.id,
        hero,
        top: c ? parseInt(getComputedStyle(c).top) : 0,
        book: !!s.querySelector(".copy .book"),
        kit: hero ? s.querySelectorAll(".kit dd, .kit li, .kit div").length : null,
        h2: (s.querySelector("h2")?.textContent || "").trim(),
      });
    }
    return out;
  });

  const shots = [];
  if (SHOOT.has(v.name)) {
    for (const ch of info) {
      // Hero chapters have two beats: name + kit first, then the story.
      const points = ch.hero ? [["a", 0.08], ["b", 0.3]] : [["", 0.3]];
      for (const [tag, k] of points) {
        await page.evaluate(([id, k]) => {
          const s = document.getElementById(id);
          scrollTo(0, s.offsetTop + s.offsetHeight * k);
        }, [ch.id, k]);
        await page.waitForTimeout(900);
        let broken = await page.evaluate(() =>
          [...document.querySelectorAll("#stage img, main img")]
            .filter((i) => i.getBoundingClientRect().height > 0 && i.complete && i.naturalWidth === 0)
            .map((i) => i.getAttribute("src")));
        // The portrait lives in the fixed stage and is swapped in by script.
        const portrait = ch.hero ? await page.evaluate((id) =>
          [...document.querySelectorAll("#stage img")].some((i) =>
            i.src.includes(`portrait-${id}.webp`) && i.naturalWidth > 0), ch.id) : true;
        if (!portrait) broken.push(`portrait-${ch.id} not shown`);
        const file = `${v.name}-${String(shots.length).padStart(2, "0")}-${ch.id}${tag ? "-" + tag : ""}.jpg`;
        await page.screenshot({ path: path.join(OUT, file), type: "jpeg", quality: 70 });
        shots.push({ file, id: ch.id, beat: tag, broken });
      }
    }
    // The part after the story: start here, couplet, footer.
    for (const id of ["bat-dau", "cau-doi"]) {
      await page.evaluate((id) => document.getElementById(id)?.scrollIntoView(), id);
      await page.waitForTimeout(700);
      const file = `${v.name}-${String(shots.length).padStart(2, "0")}-${id}.jpg`;
      await page.screenshot({ path: path.join(OUT, file), type: "jpeg", quality: 70 });
      shots.push({ file, id, beat: "", broken: [] });
    }
  }

  report.views[v.name] = { info, shots, errors };
  await ctx.close();
}
await browser.close();

// Plain list of problems found automatically.
const problems = [];
for (const [name, r] of Object.entries(report.views)) {
  for (const ch of r.info) {
    if (!ch.book && ch.id !== "mo-dau") problems.push(`${name} ${ch.id}: missing book/context line`);
    if (ch.top < -10 && !ch.hero) problems.push(`${name} ${ch.id}: copy overflows by ${-ch.top}px`);
  }
  for (const s of r.shots) if (s.broken.length) problems.push(`${name} ${s.id}: broken image ${s.broken.join(", ")}`);
  for (const e of new Set(r.errors)) problems.push(`${name} console/network: ${e}`);
}
report.problems = problems;
fs.writeFileSync(path.join(OUT, "report.json"), JSON.stringify(report, null, 2));
console.log(problems.length ? problems.join("\n") : "no automatic problems");
console.log(`shots: ${OUT}`);
