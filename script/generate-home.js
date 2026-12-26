#!/usr/bin/env node
// Builds the data-driven parts of the home page (index.html), between marker comments:
// - home-hero: the newest release, picked by the agreed rule (see pickHeroEdition);
// - home-new-*: "Bìa Mới", the 3 newest titles plus a row of 12 covers;
// - home-series-*: "Sách Bộ", one shelf per series that got a new book most recently, then the series
//   hand-picked in data/home.json.
// The vote and "Ôn Truyện" steps are written by hand in index.html.

"use strict";

const fs = require("node:fs");
const path = require("node:path");
const publication = require("../assets/js/publication-date.js");

const ROOT_DIR = path.join(__dirname, "..");
const HERO_WINDOW_DAYS = 5;
const NEW_STEP_COUNT = 3;
const NEW_ROW_COUNT = 12;
// Sách Bộ: the series with the newest releases lead, so the shelves change as books come out.
const SHELF_STEP_COUNT = 3;
const SHELF_MIN_WORKS = 4;
const SHELF_FACE_COUNT = 1;
const SHELF_MAX_SPINES = 18;
// Chauchaubook is not shown on the home page (DoD); it has its own pages.
const SHELF_SKIP_IDS = new Set(["chauchaubook"]);
const HERO_SLOGAN = "Mỗi bìa sách là một tác phẩm nghệ thuật.";
const HERO_LEAD = "Nơi tụ lại của những cuốn sách không chỉ để đọc, mà còn để giữ.";
const FALLBACK_COVER = "/assets/img/core/book-cover.png.avif";

function escapeHtml(value) {
  return String(value == null ? "" : value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function text(value) {
  return value == null ? "" : String(value).trim();
}

function readJson(rootDir, relativePath) {
  return JSON.parse(fs.readFileSync(path.join(rootDir, relativePath.replace(/^\/+/, "")), "utf8"));
}

// Today's date in Vietnam as YYYY-MM-DD.
function todayInVietnam(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

function shiftDate(isoDate, days) {
  const date = new Date(`${isoDate}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

// Cover price as a number of thousands, only to compare: 250k → 250, 2tr400k → 2400, 5tr9 → 5900, 12tr → 12000.
// Prices in another currency (65USD) sort last. Empty price → null.
function priceValue(price) {
  const value = text(price).toLowerCase().replace(/\s+/g, "");
  if (!value) return null;
  const match = value.match(/^(?:(\d+)tr(\d*))?(?:(\d+)k)?$/);
  if (!match || (!match[1] && !match[3])) return -1;
  const millions = match[1] ? Number(match[1]) * 1000 : 0;
  const rest = match[2] ? Number(match[2].padEnd(3, "0").slice(0, 3)) : 0;
  const thousands = match[3] ? Number(match[3]) : 0;
  return millions + rest + thousands;
}

// Hero rule (agreed 26/12/2026):
// 1. editions released in the last 5 days, not "Sắp phát hành"; 2. newest date first;
// 3. same date: no price first, then highest price; 4. still tied: the title added to the archive later;
// 5. nothing in 5 days: the nearest earlier release, same order.
function pickHeroEdition(books, today) {
  const from = shiftDate(today, -HERO_WINDOW_DAYS);
  const candidates = [];
  books.forEach((book, archiveOrder) => {
    (book.editions || []).forEach((edition) => {
      const date = publication.normalizePubDate(edition.pub_date);
      if (!date || date > today || publication.isUpcoming(edition)) return;
      candidates.push({ book, edition, date, price: priceValue(edition.cover_price), archiveOrder });
    });
  });
  const compare = (left, right) => {
    if (left.date !== right.date) return left.date < right.date ? 1 : -1;
    const leftNoPrice = left.price === null;
    const rightNoPrice = right.price === null;
    if (leftNoPrice !== rightNoPrice) return leftNoPrice ? -1 : 1;
    if (left.price !== right.price) return (right.price ?? 0) - (left.price ?? 0);
    return left.archiveOrder - right.archiveOrder;
  };
  const recent = candidates.filter((item) => item.date >= from).sort(compare);
  if (recent.length) return recent[0];
  return candidates.sort(compare)[0] || null;
}

function editionTag(book, edition) {
  const caption = text(edition.caption);
  const title = text(edition.title) || text(book.title);
  const shownCaption = caption && caption.toLocaleLowerCase("vi") !== title.toLocaleLowerCase("vi") ? caption : "";
  const issuers = Array.isArray(edition.issuers) ? edition.issuers.map(text).filter(Boolean) : [];
  return [shownCaption, issuers.join(", ") || text(edition.publisher) || "Bìa Cứng"].filter(Boolean).join(" • ");
}

function detailUrl(bookId, editionId) {
  const base = `/detail?id=${encodeURIComponent(bookId)}`;
  return editionId ? `${base}&edition=${encodeURIComponent(editionId)}` : base;
}

// Width and height from the file header (JPEG, PNG, WebP), so images keep their space before they load.
function readImageSize(rootDir, src) {
  const file = path.join(rootDir, text(src).replace(/^\/+/, ""));
  let buffer;
  try {
    buffer = fs.readFileSync(file);
  } catch (error) {
    return null;
  }
  if (buffer.slice(1, 4).toString() === "PNG") return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
  if (buffer.slice(0, 4).toString() === "RIFF" && buffer.slice(8, 12).toString() === "WEBP") {
    const chunk = buffer.slice(12, 16).toString();
    if (chunk === "VP8 ") return { width: buffer.readUInt16LE(26) & 0x3fff, height: buffer.readUInt16LE(28) & 0x3fff };
    if (chunk === "VP8L") {
      const bits = buffer.readUInt32LE(21);
      return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
    }
    if (chunk === "VP8X") return { width: buffer.readUIntLE(24, 3) + 1, height: buffer.readUIntLE(27, 3) + 1 };
    return null;
  }
  if (buffer[0] === 0xff && buffer[1] === 0xd8) {
    let offset = 2;
    while (offset < buffer.length) {
      if (buffer[offset] !== 0xff) return null;
      const marker = buffer[offset + 1];
      const length = buffer.readUInt16BE(offset + 2);
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
        return { width: buffer.readUInt16BE(offset + 7), height: buffer.readUInt16BE(offset + 5) };
      }
      offset += 2 + length;
    }
  }
  return null;
}

function imageAttributes(rootDir, src) {
  const size = readImageSize(rootDir, src);
  return size ? ` width="${size.width}" height="${size.height}"` : "";
}

function loadBooks(rootDir) {
  return readJson(rootDir, "data/book.json")
    .map((entry) => {
      try {
        return publication.normalizeBookDetail(readJson(rootDir, entry.detail));
      } catch (error) {
        return null;
      }
    })
    .filter(Boolean);
}

function firstEdition(book) {
  return publication.sortEditions(book.editions || [])[0] || {};
}

// The hero cover is the page's largest picture (its LCP): ask for it before the stylesheets and scripts.
function renderHeroPreload(pick) {
  if (!pick) return "";
  const cover = text(pick.edition.thumbnail) || FALLBACK_COVER;
  return `<link rel="preload" as="image" href="${escapeHtml(cover)}" fetchpriority="high" />`;
}

// A picture for an .art frame (base.css): shown exactly as its file. With lazy=true it waits in
// data-src for story.js.
function artImage(rootDir, src, alt, { lazy = false, extra = "" } = {}) {
  const attr = lazy ? "data-src" : "src";
  return `<img ${attr}="${escapeHtml(src)}"${imageAttributes(rootDir, src)} alt="${escapeHtml(alt)}"${extra} decoding="async" />`;
}

// The opening: the site's own line (kept from the old home page), and the newest release shown like a
// work on a wall, with a small label: edition tag, title, author, "Xem chi tiết".
function renderHero(rootDir, pick) {
  if (!pick) return "";
  const { book, edition } = pick;
  const url = detailUrl(book.id, edition.id);
  const cover = text(edition.thumbnail) || FALLBACK_COVER;
  const title = text(edition.title) || text(book.title);
  const authors = (book.authors || []).map(text).filter(Boolean).join(", ");
  const pic = artImage(rootDir, cover, `Bìa sách ${title}`, { extra: ' fetchpriority="high"' });
  return [
    '<section class="home-hero" aria-labelledby="home-hero-title">',
    '      <div class="home-hero__inner">',
    '        <div class="home-hero__words">',
    `          <h1 class="home-hero__title" id="home-hero-title">${escapeHtml(HERO_SLOGAN)}</h1>`,
    `          <p class="home-hero__lead">${escapeHtml(HERO_LEAD)}</p>`,
    "        </div>",
    `        <a class="art home-hero__art" href="${escapeHtml(url)}" tabindex="-1">`,
    `          ${pic}`,
    "        </a>",
    '        <div class="home-hero__label">',
    `          <p class="home-hero__tag">${escapeHtml(editionTag(book, edition))}</p>`,
    `          <h2 class="home-hero__book"><a href="${escapeHtml(url)}">${escapeHtml(title)}</a></h2>`,
    authors ? `          <p class="home-hero__author">${escapeHtml(authors)}</p>` : "",
    `          <a class="button button-primary home-hero__cta" href="${escapeHtml(url)}">Xem chi tiết</a>`,
    "        </div>",
    "      </div>",
    "    </section>"
  ].filter(Boolean).join("\n");
}

// Stage pictures use data-src (and spines data-cover): story.js loads a scene's pictures only when
// one of its steps comes near, so the first visit does not download the whole story at once.
function coverScene(rootDir, id, src) {
  const pic = artImage(rootDir, src, "", { lazy: true });
  return [
    `<div class="story__scene" data-scene="${id}" aria-hidden="true">`,
    '          <figure class="art story-cover">',
    `            ${pic}`,
    "          </figure>",
    "        </div>"
  ].join("\n");
}

function renderNewParts(rootDir, books) {
  const newest = books.slice(0, NEW_ROW_COUNT);
  const scenes = newest.slice(0, NEW_STEP_COUNT)
    .map((book, index) => coverScene(rootDir, `new-${index + 1}`, text(firstEdition(book).thumbnail) || FALLBACK_COVER));
  const row = newest.map((book) => {
    const edition = firstEdition(book);
    const cover = text(edition.thumbnail) || FALLBACK_COVER;
    const title = text(edition.title) || text(book.title);
    return [
      '              <li class="home-row__item">',
      `                <a class="home-row__link" href="${escapeHtml(detailUrl(book.id))}">`,
      `                  <span class="pic-box home-row__cover"><img src="${escapeHtml(cover)}"${imageAttributes(rootDir, cover)} alt="" loading="lazy" decoding="async" /></span>`,
      `                  <span class="home-row__title">${escapeHtml(title)}</span>`,
      "                </a>",
      "              </li>"
    ].join("\n");
  }).join("\n");
  const steps = newest.slice(0, NEW_STEP_COUNT).map((book, index) => {
    const editions = publication.sortEditions(book.editions || []);
    const edition = editions[0] || {};
    const cover = text(edition.thumbnail) || FALLBACK_COVER;
    const title = text(edition.title) || text(book.title);
    const authors = (book.authors || []).map(text).filter(Boolean).join(", ");
    const isLast = index === NEW_STEP_COUNT - 1;
    return [
      `<article class="story__step home-step" ${index === 0 ? 'id="recently-archived" ' : `id="bia-moi-${index + 1}" `}data-step data-scene="new-${index + 1}" data-chapter="new">`,
      index === 0 ? '          <h2 class="home-step__heading">Bìa Mới</h2>' : "",
      '          <div class="story__step-media">',
      `            <img src="${escapeHtml(cover)}"${imageAttributes(rootDir, cover)} alt="Bìa sách ${escapeHtml(title)}" loading="lazy" decoding="async" />`,
      "          </div>",
      `          <h3 class="home-step__title"><a href="${escapeHtml(detailUrl(book.id))}">${escapeHtml(title)}</a></h3>`,
      authors ? `          <p class="home-step__author">${escapeHtml(authors)}</p>` : "",
      publication.isUpcoming(edition) ? '          <span class="publication-badge">Sắp phát hành</span>' : "",
      editions.length ? `          <p class="home-step__meta">(${editions.length} phiên bản)</p>` : "",
      isLast ? [
        '          <ul class="home-row">',
        row,
        "          </ul>",
        '          <a class="button home-step__more" href="/search">Xem thêm</a>'
      ].join("\n") : "",
      "        </article>"
    ].filter(Boolean).join("\n");
  });
  return { scenes: scenes.join("\n        "), steps: steps.join("\n        ") };
}

function loadSeries(rootDir, id) {
  try {
    return readJson(rootDir, `data/series/${id}.json`);
  } catch (error) {
    return null;
  }
}

// One series as a shelf: its works in the order they came out, each with the date of its first
// release in this series. Works not out yet (only "Sắp phát hành" editions) come last.
function shelfOf(rootDir, series, bookCache) {
  const works = (series.work_ids || []).map((bookId) => {
    if (!bookCache.has(bookId)) {
      try {
        bookCache.set(bookId, publication.normalizeBookDetail(readJson(rootDir, `data/book/${bookId}.json`)));
      } catch (error) {
        bookCache.set(bookId, null);
      }
    }
    const book = bookCache.get(bookId);
    if (!book) return null;
    const editions = (book.editions || []).filter((edition) => (edition.series_ids || []).includes(series.id));
    if (!editions.length) return null;
    const out = editions.filter((edition) => !publication.isUpcoming(edition));
    const dates = out.map((edition) => publication.normalizePubDate(edition.pub_date)).filter(Boolean).sort();
    // The newest edition of the series is the picture people know today.
    const edition = publication.sortEditions(editions)[0] || editions[0];
    return { book, edition, isOut: out.length > 0, first: dates[0] || null, last: dates.at(-1) || null };
  }).filter(Boolean);
  // Out but undated works go first (older than any dated one), then by date.
  const byDate = (left, right) => (left.first || "") < (right.first || "") ? -1 : (left.first || "") > (right.first || "") ? 1 : 0;
  const released = works.filter((work) => work.isOut).sort(byDate);
  const upcoming = works.filter((work) => !work.isOut);
  const last = released.map((work) => work.last).filter(Boolean).sort().at(-1) || null;
  return { series, released, upcoming, count: works.length, last };
}

// The series that got a new book most recently come first (ties: the larger series).
function pickShelves(rootDir, bookCache) {
  return readJson(rootDir, "data/series.json")
    .map((entry) => loadSeries(rootDir, entry.id))
    .filter((series) => series && !SHELF_SKIP_IDS.has(series.id))
    .map((series) => shelfOf(rootDir, series, bookCache))
    .filter((shelf) => shelf.last && shelf.released.length >= SHELF_MIN_WORKS)
    .sort((left, right) => (left.last === right.last ? right.count - left.count : left.last < right.last ? 1 : -1))
    .slice(0, SHELF_STEP_COUNT);
}

// A series card shows the first three covers of the series fanned out (wireframe 03), not a poster.
function seriesFan(rootDir, series, bookCache, { lazy = false } = {}) {
  const covers = (series.work_ids || []).map((bookId) => {
    if (!bookCache.has(bookId)) {
      try {
        bookCache.set(bookId, publication.normalizeBookDetail(readJson(rootDir, `data/book/${bookId}.json`)));
      } catch (error) {
        bookCache.set(bookId, null);
      }
    }
    const book = bookCache.get(bookId);
    if (!book) return "";
    const own = (book.editions || []).filter((edition) => (edition.series_ids || []).includes(series.id));
    const edition = publication.sortEditions(own.length ? own : book.editions || [])[0];
    return text(edition?.thumbnail) || text(book.thumbnail);
  }).filter(Boolean).slice(0, 3);
  if (!covers.length) covers.push(text(series.thumbnail) || FALLBACK_COVER);
  const attr = lazy ? "data-src" : "src";
  const loading = lazy ? "" : ' loading="lazy"';
  return `<span class="fan">${covers.map((src) => `<span class="fan__card"><img ${attr}="${escapeHtml(src)}"${imageAttributes(rootDir, src)} alt=""${loading} decoding="async" /></span>`).join("")}</span>`;
}

function seriesUrl(id) {
  return id === "chauchaubook" ? "/chauchaubook/works/" : `/series?id=${encodeURIComponent(id)}`;
}

// The shelf: spines for the older works (story.js colours each spine from its cover), the newest
// work standing face out with the red ribbon, then empty places for books to come.
function shelfRow(rootDir, shelf) {
  const faces = shelf.released.slice(-SHELF_FACE_COUNT);
  const spines = shelf.released.slice(0, -SHELF_FACE_COUNT).slice(-SHELF_MAX_SPINES);
  const cover = (work) => text(work.edition.thumbnail) || FALLBACK_COVER;
  const parts = [
    ...spines.map((work) => `<span class="shelf__spine" data-cover="${escapeHtml(cover(work))}"></span>`),
    ...faces.map((work, index) => `<span class="shelf__face${index === faces.length - 1 ? " is-newest" : ""}"><img data-src="${escapeHtml(cover(work))}"${imageAttributes(rootDir, cover(work))} alt="" decoding="async" /></span>`),
    ...shelf.upcoming.slice(0, 4).map(() => '<span class="shelf__spine is-upcoming"></span>')
  ];
  return `<div class="shelf__row">${parts.join("")}</div>`;
}

function shelfScene(rootDir, shelf) {
  return [
    `<div class="story__scene" data-scene="shelf-${escapeHtml(shelf.series.id)}" aria-hidden="true">`,
    '          <div class="shelf shelf--home">',
    `            ${shelfRow(rootDir, shelf)}`,
    "          </div>",
    "        </div>"
  ].join("\n");
}

// "2018 → 2026": the years the series has been coming out.
function shelfYears(shelf) {
  const first = shelf.released.find((work) => work.first)?.first?.slice(0, 4);
  const last = shelf.last?.slice(0, 4);
  if (!first || !last) return "";
  return first === last ? first : `${first} → ${last}`;
}

function renderSeriesParts(rootDir, homeConfig) {
  const bookCache = new Map();
  const shelves = pickShelves(rootDir, bookCache);
  const scenes = shelves.map((shelf) => shelfScene(rootDir, shelf));

  const focusIds = (homeConfig.find((section) => section.id === "series-focus")?.item_ids || []);
  const focus = focusIds.map((id) => loadSeries(rootDir, id)).filter(Boolean);
  // Last scene: the shelves above, one over another, as a bookcase. The cards beside it lead to more series.
  if (shelves.length) {
    scenes.push([
      '<div class="story__scene" data-scene="series-all" aria-hidden="true">',
      '          <div class="shelf shelf--home shelf--case">',
      shelves.map((shelf) => `            ${shelfRow(rootDir, shelf)}`).join("\n"),
      "          </div>",
      "        </div>"
    ].join("\n"));
  } else {
    scenes.push([
      '<div class="story__scene" data-scene="series-all" aria-hidden="true">',
      '          <div class="home-mosaic">',
      focus.map((item) => `            ${seriesFan(rootDir, item, bookCache, { lazy: true })}`).join("\n"),
      "          </div>",
      "        </div>"
    ].join("\n"));
  }

  const steps = shelves.map((shelf, index) => {
    const newest = shelf.released.at(-1);
    const newestTitle = text(newest.edition.title) || text(newest.book.title);
    return [
      `<article class="story__step home-step home-step--shelf" ${index === 0 ? 'id="series-focus" ' : `id="sach-bo-${index + 1}" `}data-step data-scene="shelf-${escapeHtml(shelf.series.id)}" data-chapter="series">`,
      index === 0 ? '          <h2 class="home-step__heading">Sách Bộ</h2>' : "",
      `          <h3 class="home-step__title"><a href="${escapeHtml(seriesUrl(shelf.series.id))}">${escapeHtml(shelf.series.name || shelf.series.id)}</a></h3>`,
      '          <div class="story__step-media">',
      `            <img src="${escapeHtml(text(newest.edition.thumbnail) || FALLBACK_COVER)}"${imageAttributes(rootDir, newest.edition.thumbnail)} alt="" loading="lazy" decoding="async" />`,
      "          </div>",
      `          <p class="home-step__meta">(${shelf.count} tác phẩm)${shelfYears(shelf) ? ` · ${shelfYears(shelf)}` : ""}</p>`,
      `          <p class="home-step__newest"><span>Bìa Mới</span> <a href="${escapeHtml(detailUrl(newest.book.id, newest.edition.id))}">${escapeHtml(newestTitle)}</a></p>`,
      "        </article>"
    ].filter(Boolean).join("\n");
  });

  steps.push([
    '<article class="story__step home-step" id="sach-bo" data-step data-scene="series-all" data-chapter="series">',
    shelves.length ? "" : '          <h2 class="home-step__heading">Sách Bộ</h2>',
    '          <ul class="home-series">',
    focus.map((item) => {
      const count = Array.isArray(item.work_ids) ? item.work_ids.length : 0;
      return [
        "            <li>",
        `              <a class="home-series__link" href="${escapeHtml(seriesUrl(item.id))}">`,
        `                ${seriesFan(rootDir, item, bookCache)}`,
        `                <span class="home-series__name">${escapeHtml(item.name || item.id)}</span>`,
        `                <span class="home-series__count">${count ? `${count} tác phẩm` : "Series tuyển chọn"}</span>`,
        "              </a>",
        "            </li>"
      ].join("\n");
    }).join("\n"),
    "          </ul>",
    '          <a class="button home-step__more" href="/series">Xem thêm</a>',
    "        </article>"
  ].filter(Boolean).join("\n"));

  return { scenes: scenes.join("\n        "), steps: steps.join("\n        ") };
}

function replaceBetween(html, name, content, indent = "        ") {
  const pattern = new RegExp(`(<!-- ${name}:start -->)[\\s\\S]*?(<!-- ${name}:end -->)`);
  if (!pattern.test(html)) throw new Error(`index.html: missing <!-- ${name}:start --> marker`);
  return html.replace(pattern, (match, start, end) => `${start}\n${indent}${content}\n${indent}${end}`);
}

function generateHome({ rootDir = ROOT_DIR, now = new Date(), log = console.log } = {}) {
  const books = loadBooks(rootDir);
  const today = todayInVietnam(now);
  const pick = pickHeroEdition(books, today);
  const newParts = renderNewParts(rootDir, books);
  const seriesParts = renderSeriesParts(rootDir, readJson(rootDir, "data/home.json"));
  const file = path.join(rootDir, "index.html");
  let html = fs.readFileSync(file, "utf8");
  html = replaceBetween(html, "home-preload", renderHeroPreload(pick), "  ");
  html = replaceBetween(html, "home-hero", renderHero(rootDir, pick));
  html = replaceBetween(html, "home-new-scenes", newParts.scenes);
  html = replaceBetween(html, "home-new-steps", newParts.steps);
  html = replaceBetween(html, "home-series-scenes", seriesParts.scenes);
  html = replaceBetween(html, "home-series-steps", seriesParts.steps);
  fs.writeFileSync(file, html);
  log(`Home: hero ${pick ? `${pick.book.title} (${pick.date})` : "none"}, ${books.length} books.`);
  return { pick };
}

if (require.main === module) {
  generateHome();
}

module.exports = { generateHome, pickHeroEdition, pickShelves, priceValue, editionTag, todayInVietnam, readImageSize };
