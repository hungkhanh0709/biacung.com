const fs = require("fs");
const path = require("path");

// Counts shown on the about page, computed once at release time so the page loads one small file
// instead of every book JSON. Generated file: do not edit by hand.
const STATS_PATH = path.join("data", "site-stats.json");

function loadJson(filePath, fallback) {
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch (error) {
    return fallback;
  }
}

function buildSiteStats(rootDir) {
  const authors = loadJson(path.join(rootDir, "data", "author.json"), []);
  const bookIndex = loadJson(path.join(rootDir, "data", "book.json"), []);
  let books = 0;
  let editions = 0;

  (Array.isArray(bookIndex) ? bookIndex : []).forEach((entry) => {
    const detail = entry?.detail == null ? "" : String(entry.detail).trim();
    if (!/^data\/book\/[a-z0-9-]+\.json$/.test(detail)) {
      return;
    }

    // Same rule the about page used: count only books whose JSON can be read.
    const book = loadJson(path.join(rootDir, detail), null);
    if (!book || typeof book !== "object") {
      return;
    }

    books += 1;
    editions += Array.isArray(book.editions) ? book.editions.length : 0;
  });

  return {
    authors: Array.isArray(authors) ? authors.length : 0,
    books,
    editions
  };
}

function serializeSiteStats(stats) {
  return `${JSON.stringify(stats, null, 2)}\n`;
}

function writeSiteStats(rootDir = path.resolve(__dirname, "..")) {
  const stats = buildSiteStats(rootDir);
  const outputPath = path.join(rootDir, STATS_PATH);
  fs.writeFileSync(outputPath, serializeSiteStats(stats));
  return { outputPath, stats };
}

if (require.main === module) {
  const { outputPath, stats } = writeSiteStats();
  console.log(`Generated ${path.relative(process.cwd(), outputPath)} (${stats.authors} authors, ${stats.books} books, ${stats.editions} editions)`);
}

module.exports = { buildSiteStats, serializeSiteStats, writeSiteStats, STATS_PATH };
