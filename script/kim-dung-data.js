/* Build data/kim-dung/cards.json from the Kim Dung knowledge cards (Markdown).
   Usage: node script/kim-dung-data.js <folder with people/ arts/ items/ sects/> */
const fs = require("fs");
const path = require("path");

const KINDS = { people: "p", arts: "a", items: "i", sects: "s" };

function parseCard(text) {
  const [, head = "", body = ""] = text.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/) || [];
  const meta = {};
  head.split("\n").forEach((line) => {
    const at = line.indexOf(":");
    if (at < 0) return;
    const raw = line.slice(at + 1).trim();
    try { meta[line.slice(0, at)] = JSON.parse(raw); } catch (error) { meta[line.slice(0, at)] = raw; }
  });
  return { meta, body };
}

// Card text links to other cards with [id]; readers do not need the ids.
function clean(text) {
  return String(text || "").replace(/\s*\[[a-z0-9-]+\]/g, "").replace(/\*+/g, "").replace(/\s+/g, " ").trim();
}

function buildCards(rootDir) {
  const cards = [];
  Object.entries(KINDS).forEach(([folder, kind]) => {
    fs.readdirSync(path.join(rootDir, folder)).filter((file) => file.endsWith(".md")).sort().forEach((file) => {
      const { meta, body } = parseCard(fs.readFileSync(path.join(rootDir, folder, file), "utf8"));
      const summary = body.match(/\*\*Tóm tắt\.\*\*\s*(.+)/);
      cards.push({
        k: kind,
        id: file.replace(/\.md$/, ""),
        n: meta.name_vi,
        h: meta.name_zh || "",
        w: (meta.novels || []),
        r: clean(meta.role || meta.type),
        t: clean(summary && summary[1]),
        f: clean(meta.fate)
      });
    });
  });
  return cards;
}

if (require.main === module) {
  const source = process.argv[2];
  if (!source) { console.error("Thiếu thư mục thẻ Kim Dung."); process.exit(1); }
  const cards = buildCards(path.resolve(source));
  const out = path.join(__dirname, "..", "data", "kim-dung", "cards.json");
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, `[\n${cards.map((card) => JSON.stringify(card)).join(",\n")}\n]\n`);
  console.log(`${cards.length} thẻ, ${Math.round(fs.statSync(out).size / 1024)} KB`);
}

module.exports = { buildCards, clean, parseCard };
