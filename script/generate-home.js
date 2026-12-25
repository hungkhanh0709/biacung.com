#!/usr/bin/env node
// Builds the data-driven parts of the home page (index.html), between marker comments:
// - home-hero: the newest release, picked by the agreed rule (see pickHeroEdition);
// - home-new-*: "Bìa Mới", the 3 newest titles plus a row of 12 covers;
// - home-series-*: "Sách Bộ", a shelf that fills up year by year, then the series from data/home.json.
// The vote and "Ôn Truyện" steps are written by hand in index.html.

"use strict";

const fs = require("node:fs");
const path = require("node:path");
const publication = require("../assets/js/publication-date.js");

const ROOT_DIR = path.join(__dirname, "..");
const HERO_WINDOW_DAYS = 5;
const NEW_STEP_COUNT = 3;
const NEW_ROW_COUNT = 12;
const SHELF_SERIES_ID = "dong-a-classic-hoa-van";
const SHELF_STEP_COUNT = 4;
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

function renderHero(rootDir, pick) {
  if (!pick) return "";
  const { book, edition } = pick;
  const url = detailUrl(book.id, edition.id);
  const cover = text(edition.thumbnail) || FALLBACK_COVER;
  const title = text(edition.title) || text(book.title);
  const authors = (book.authors || []).map(text).filter(Boolean).join(", ");
  return [
    '<section class="home-hero" aria-labelledby="home-hero-title">',
    '      <div class="home-hero__inner">',
    `        <a class="home-hero__plate" href="${escapeHtml(url)}">`,
    `          <img src="${escapeHtml(cover)}"${imageAttributes(rootDir, cover)} alt="Bìa sách ${escapeHtml(title)}" fetchpriority="high" decoding="async" />`,
    "        </a>",
    '        <div class="home-hero__copy">',
    `          <h1 class="home-hero__title" id="home-hero-title">${escapeHtml(title)}</h1>`,
    authors ? `          <p class="home-hero__author">${escapeHtml(authors)}</p>` : "",
    `          <p class="home-hero__tag">${escapeHtml(editionTag(book, edition))}</p>`,
    `          <a class="button button-on-cloth home-hero__cta" href="${escapeHtml(url)}">Xem chi tiết</a>`,
    "        </div>",
    "      </div>",
    "    </section>"
  ].filter(Boolean).join("\n");
}

// Stage pictures use data-src (and spines data-cover): story.js loads a scene's pictures only when
// one of its steps comes near, so the first visit does not download the whole story at once.
function coverScene(rootDir, id, src) {
  return [
    `<div class="story__scene" data-scene="${id}" aria-hidden="true">`,
    '          <figure class="story-cover">',
    `            <img data-src="${escapeHtml(src)}"${imageAttributes(rootDir, src)} alt="" decoding="async" />`,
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
      `                  <img class="home-row__cover" src="${escapeHtml(cover)}"${imageAttributes(rootDir, cover)} alt="" loading="lazy" decoding="async" />`,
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
      publication.isUpcoming(edition) ? '          <span class="publication-badge">Sắp phát hành</span>' : "",
      `          <h3 class="home-step__title"><a href="${escapeHtml(detailUrl(book.id))}">${escapeHtml(title)}</a></h3>`,
      authors ? `          <p class="home-step__author">${escapeHtml(authors)}</p>` : "",
      editions.length ? `          <p class="home-step__meta">(${editions.length} phiên bản)</p>` : "",
      isLast ? [
        '          <ul class="home-row">',
        row,
        "          </ul>",
        '          <a class="button button-primary home-step__more" href="/search">Xem thêm</a>'
      ].join("\n") : "",
      "        </article>"
    ].filter(Boolean).join("\n");
  });
  return { scenes: scenes.join("\n        "), steps: steps.join("\n        ") };
}

// Spread `count` picks over a list, always keeping the first and the last.
function spread(list, count) {
  if (list.length <= count) return list;
  return Array.from({ length: count }, (item, index) => list[Math.round((index * (list.length - 1)) / (count - 1))]);
}

function renderSeriesParts(rootDir, homeConfig) {
  const series = readJson(rootDir, `data/series/${SHELF_SERIES_ID}.json`);
  const works = (series.work_ids || []).map((bookId) => {
    let book;
    try {
      book = publication.normalizeBookDetail(readJson(rootDir, `data/book/${bookId}.json`));
    } catch (error) {
      return null;
    }
    const editions = (book.editions || []).filter((edition) => (edition.series_ids || []).includes(series.id));
    const dated = editions.filter((edition) => !publication.isUpcoming(edition) && publication.getEditionYear(edition));
    const edition = publication.sortEditions(editions).at(-1) || editions[0] || firstEdition(book);
    const year = dated.map((item) => publication.getEditionYear(item)).sort()[0] || null;
    return { book, edition, year };
  }).filter(Boolean).sort((left, right) => (left.year || 9999) - (right.year || 9999));

  const years = Array.from(new Set(works.filter((work) => work.year).map((work) => work.year))).sort();
  const stepYears = spread(years, SHELF_STEP_COUNT);
  const countUntil = (year) => works.filter((work) => work.year && work.year <= year).length;
  const seriesUrl = `/series?id=${encodeURIComponent(series.id)}`;

  // One spine per work, cut from its own cover by CSS. Each step's scene lights the works out by then;
  // scenes cross-fade, so the shelf seems to fill up. Works without a year yet keep a dashed outline.
  const spinesUntil = (year) => works.map((work) => {
    const cover = text(work.edition.thumbnail) || FALLBACK_COVER;
    const state = !work.year ? " is-upcoming" : work.year <= year ? " is-lit" : "";
    return `<span class="shelf__spine${state}" data-cover="${escapeHtml(cover)}"></span>`;
  }).join("");
  const scenes = stepYears.map((year) => [
    `<div class="story__scene" data-scene="shelf-${year}" aria-hidden="true">`,
    `          <div class="shelf">`,
    `            <div class="shelf__row">${spinesUntil(year)}</div>`,
    `            <p class="shelf__year">${year}</p>`,
    "          </div>",
    "        </div>"
  ].join("\n"));

  const focusIds = (homeConfig.find((section) => section.id === "series-focus")?.item_ids || []);
  const focus = focusIds.map((id) => {
    try {
      return readJson(rootDir, `data/series/${id}.json`);
    } catch (error) {
      return null;
    }
  }).filter(Boolean);
  scenes.push([
    '<div class="story__scene" data-scene="series-all" aria-hidden="true">',
    '          <div class="home-mosaic">',
    focus.map((item) => `            <img data-src="${escapeHtml(text(item.thumbnail) || FALLBACK_COVER)}"${imageAttributes(rootDir, item.thumbnail)} alt="" decoding="async" />`).join("\n"),
    "          </div>",
    "        </div>"
  ].join("\n"));

  const steps = stepYears.map((year, index) => [
    `<article class="story__step home-step home-step--shelf" ${index === 0 ? 'id="series-focus" ' : `id="sach-bo-${year}" `}data-step data-scene="shelf-${year}" data-chapter="series">`,
    index === 0 ? '          <h2 class="home-step__heading">Sách Bộ</h2>' : "",
    index === 0 ? `          <h3 class="home-step__title"><a href="${escapeHtml(seriesUrl)}">${escapeHtml(series.name)}</a></h3>` : "",
    `          <p class="home-step__year">${year}</p>`,
    `          <p class="home-step__meta">${countUntil(year)} tác phẩm</p>`,
    "        </article>"
  ].filter(Boolean).join("\n"));

  steps.push([
    '<article class="story__step home-step" id="sach-bo" data-step data-scene="series-all" data-chapter="series">',
    '          <ul class="home-series">',
    focus.map((item) => {
      const count = Array.isArray(item.work_ids) ? item.work_ids.length : 0;
      return [
        "            <li>",
        `              <a class="home-series__link" href="${escapeHtml(item.id === "chauchaubook" ? "/chauchaubook/works/" : `/series?id=${encodeURIComponent(item.id)}`)}">`,
        `                <img class="home-series__cover" src="${escapeHtml(text(item.thumbnail) || FALLBACK_COVER)}"${imageAttributes(rootDir, item.thumbnail)} alt="" loading="lazy" decoding="async" />`,
        `                <span class="home-series__name">${escapeHtml(item.name || item.id)}</span>`,
        `                <span class="home-series__count">${count ? `${count} tác phẩm` : "Series tuyển chọn"}</span>`,
        "              </a>",
        "            </li>"
      ].join("\n");
    }).join("\n"),
    "          </ul>",
    '          <a class="button button-primary home-step__more" href="/series">Xem thêm</a>',
    "        </article>"
  ].join("\n"));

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

module.exports = { generateHome, pickHeroEdition, priceValue, editionTag, todayInVietnam, readImageSize, spread };
