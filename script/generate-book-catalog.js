const fs = require("fs");
const path = require("path");

// Bundles book data for list pages (home, search) into one file, so they do not load hundreds of JSON files.
// Generated file: do not edit by hand. Pages still load a book's own JSON when it is missing from the catalog
// or its updated_at differs from data/book.json, so a stale catalog never shows wrong data.
const CATALOG_PATH = path.join("data", "book-catalog.json");
// Heavy fields that only the detail page uses.
const OMITTED_EDITION_FIELDS = ["detail", "gellery_imgs"];

function normalizeText(value) {
  return value == null ? "" : String(value).trim();
}

function loadJson(filePath, fallback) {
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch (error) {
    return fallback;
  }
}

function toCatalogBook(book) {
  const editions = Array.isArray(book.editions) ? book.editions : [];
  return {
    ...book,
    editions: editions.map((edition) => {
      const result = { ...edition };
      OMITTED_EDITION_FIELDS.forEach((field) => delete result[field]);
      return result;
    })
  };
}

function buildBookCatalog(rootDir) {
  const bookIndex = loadJson(path.join(rootDir, "data", "book.json"), []);
  const books = [];

  (Array.isArray(bookIndex) ? bookIndex : []).forEach((entry) => {
    const detail = normalizeText(entry?.detail);
    if (!/^data\/book\/[a-z0-9-]+\.json$/.test(detail)) {
      return;
    }

    const book = loadJson(path.join(rootDir, detail), null);
    if (!book || typeof book !== "object") {
      return;
    }

    books.push({
      detail,
      updated_at: normalizeText(entry.updated_at),
      book: toCatalogBook(book)
    });
  });

  return { books };
}

function serializeBookCatalog(catalog) {
  // One book per line: a small file whose git diffs stay readable.
  const lines = catalog.books.map((item) => JSON.stringify(item));
  return `{"books":[\n${lines.join(",\n")}\n]}\n`;
}

function writeBookCatalog(rootDir = path.resolve(__dirname, "..")) {
  const catalog = buildBookCatalog(rootDir);
  const outputPath = path.join(rootDir, CATALOG_PATH);
  fs.writeFileSync(outputPath, serializeBookCatalog(catalog));
  return { outputPath, count: catalog.books.length };
}

if (require.main === module) {
  const { outputPath, count } = writeBookCatalog();
  console.log(`Generated ${path.relative(process.cwd(), outputPath)} (${count} books)`);
}

module.exports = { buildBookCatalog, serializeBookCatalog, writeBookCatalog, CATALOG_PATH };
