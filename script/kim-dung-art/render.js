/* Render page art to assets/img/kim-dung/.
   Usage: node script/kim-dung-art/render.js [scene...]
   Needs a Chromium: playwright, or playwright-core with CHROME_PATH set. */
const fs = require("fs");
const path = require("path");
let chromium;
try { ({ chromium } = require("playwright")); } catch (error) { ({ chromium } = require("playwright-core")); }

const OUT = path.join(__dirname, "..", "..", "assets", "img", "kim-dung");
const SIZES = { p: [900, 1900], l: [1800, 1160] };

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  const page = await browser.newPage();
  page.on("pageerror", (error) => console.error(error));
  await page.addScriptTag({ path: path.join(__dirname, "paint.js") });
  await page.addScriptTag({ path: path.join(__dirname, "scenes.js") });
  const names = process.argv.slice(2).length ? process.argv.slice(2) : await page.evaluate(() => Object.keys(SCENES));
  let total = 0;
  for (const name of names) {
    for (const [tag, [W, H]] of Object.entries(SIZES)) {
      const out = await page.evaluate(async ([name, W, H, tall]) => {
        const layers = {};
        for (const key of ["bg", "mid", "fg"]) { const k = document.createElement("canvas"); k.width = W; k.height = H; layers[key] = k.getContext("2d"); }
        SCENES[name]({ ...layers, W, H, tall });
        const res = {};
        for (const key of ["bg", "mid", "fg"]) { grain(layers[key], W, H, 0.75); res[key] = layers[key].canvas.toDataURL("image/webp", 0.74); }
        return res;
      }, [name, W, H, tag === "p"]);
      for (const [key, url] of Object.entries(out)) {
        const buf = Buffer.from(url.split(",")[1], "base64"); total += buf.length;
        fs.writeFileSync(path.join(OUT, `${name}-${key}-${tag}.webp`), buf);
      }
    }
  }
  console.log(`${names.length} scenes, ${Math.round(total / 1024)} KB`);
  await browser.close();
})();
