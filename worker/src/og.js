// Social preview Worker for biacung.com, served on the routes biacung.com/detail* and biacung.com/series*.
// Facebook, Zalo and other link crawlers do not run JavaScript, so they only see the
// generic meta tags in detail.html / series.html. This Worker fills in the title, description
// and cover image for /detail?id=<book>&edition=<edition> and /series?id=<series>
// before the HTML leaves the edge.
// Any problem (unknown id, fetch error, changed template) returns the page unchanged.
import publication from "../../assets/js/publication-date.js";

const SITE_URL = "https://biacung.com/";
const SITE_NAME = "Bìa Cứng";
const FALLBACK_IMAGE = "https://biacung.com/assets/img/favicon/android-chrome-512x512.png";
const SAFE_ID = /^[a-z0-9-]+$/;
const MAX_BOOK_ID_LENGTH = 120;
const MAX_SERIES_ID_LENGTH = 120;
const MAX_EDITION_ID_LENGTH = 240;
const DESCRIPTION_LENGTH = 220;
const DATA_JSON_CACHE_SECONDS = 600;
// Keep in sync with LEGACY_EDITION_IDS in assets/js/detail.js.
const LEGACY_EDITION_IDS = new Map([
  ["gustave-flaubert-madame-bovary-2026-dong-a-bia-mem", "gustave-flaubert-madame-bovary-dong-a-bia-mem-180k"]
]);

function normalizeText(value) {
  return value == null ? "" : String(value).trim();
}

function sanitizeId(value, maxLength) {
  const normalized = normalizeText(value)
    .toLowerCase()
    .replace(/[\u0000-\u001F\u007F]+/g, "")
    .slice(0, maxLength);
  return SAFE_ID.test(normalized) ? normalized : "";
}

function normalizeUrl(value) {
  const normalized = normalizeText(value).replace(/\s+/g, "");
  if (!normalized) return "";
  if (/^(https?:)?\/\//i.test(normalized) || normalized.startsWith("/")) return normalized;
  return /^[a-z0-9./_-]+$/i.test(normalized) ? normalized : "";
}

function toAbsoluteUrl(value) {
  const normalized = normalizeText(value);
  if (!normalized) return "";
  try {
    return new URL(normalized, SITE_URL).toString();
  } catch {
    return "";
  }
}

function dedupeStrings(values) {
  return Array.from(new Set((Array.isArray(values) ? values : []).map(normalizeText).filter(Boolean)));
}

function truncateText(value, maxLength) {
  const normalized = normalizeText(value);
  if (normalized.length <= maxLength) return normalized;
  return `${normalized.slice(0, Math.max(0, maxLength - 1)).trimEnd()}…`;
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// The functions below mirror assets/js/detail.js so crawlers get the same text the page shows.
function getDisplayTitle(book) {
  const title = normalizeText(book?.title);
  if (title && title.toLowerCase() !== "ma hang" && title.toLowerCase() !== "mã hàng") return title;
  return normalizeText(book?.title_original || book?.id);
}

function getEditionTitle(book, edition) {
  return normalizeText(edition?.title) || getDisplayTitle(book);
}

function getEditionCaption(book, edition) {
  const caption = normalizeText(edition?.caption);
  const editionTitle = getEditionTitle(book, edition);
  return caption && caption.toLocaleLowerCase("vi") !== editionTitle.toLocaleLowerCase("vi") ? caption : "";
}

function summarizeBook(book, edition) {
  const parts = [];
  const series = dedupeStrings(book?.series);
  if (series.length) parts.push(`Thuộc series ${series.join(", ")}.`);

  const caption = getEditionCaption(book, edition);
  if (caption) parts.push(caption);

  if (normalizeText(edition?.detail)) {
    parts.push(
      normalizeText(edition.detail)
        .split(/\n+/)
        .map((line) => line.replace(/^[-*]\s*/, ""))
        .filter(Boolean)[0] || ""
    );
  }

  if (!parts.length) {
    const editionCount = Array.isArray(book?.editions) ? book.editions.length : 0;
    return editionCount
      ? `Hiện có ${editionCount} phiên bản bìa được lưu trong kho dữ liệu cho đầu sách này.`
      : "Đầu sách này hiện chưa có mô tả chi tiết.";
  }
  return parts.join(" ");
}

function selectEdition(editions, requestedEditionId) {
  let index = requestedEditionId
    ? editions.findIndex((edition) => sanitizeId(edition?.id, MAX_EDITION_ID_LENGTH) === requestedEditionId)
    : -1;
  if (index < 0 && LEGACY_EDITION_IDS.has(requestedEditionId)) {
    const currentId = LEGACY_EDITION_IDS.get(requestedEditionId);
    index = editions.findIndex((edition) => edition?.id === currentId);
  }
  return editions[index >= 0 ? index : 0];
}

// Build the preview data for one book, or null when the book has nothing to show.
export function buildBookMeta(book, requestedEditionId = "") {
  const bookId = sanitizeId(book?.id, MAX_BOOK_ID_LENGTH);
  const editions = publication.sortEditions(book?.editions);
  const edition = selectEdition(editions, requestedEditionId);
  if (!bookId || !edition) return null;

  const displayTitle = getEditionTitle(book, edition);
  const authors = dedupeStrings(book.authors);
  const heroImage = normalizeUrl(book.thumbnail) || normalizeUrl(editions[0]?.thumbnail);
  const image = toAbsoluteUrl(normalizeUrl(edition.thumbnail) || heroImage) || FALLBACK_IMAGE;

  const query = new URLSearchParams({ id: bookId });
  const editionId = sanitizeId(edition.id, MAX_EDITION_ID_LENGTH);
  if (editionId) query.set("edition", editionId);

  return {
    title: `${displayTitle} | ${SITE_NAME}`,
    imageAlt: [displayTitle, authors.join(", ")].filter(Boolean).join(" - "),
    description: truncateText(
      [authors.length ? `${displayTitle} - ${authors.join(", ")}.` : displayTitle, summarizeBook(book, edition)]
        .filter(Boolean)
        .join(" "),
      DESCRIPTION_LENGTH
    ),
    image,
    url: toAbsoluteUrl(`/detail?${query.toString()}`)
  };
}

// Build the preview data for one series page, or null when the series has no usable id.
// The page itself also counts loaded editions; here we only use work_ids so one request stays one fetch.
export function buildSeriesMeta(series) {
  const seriesId = sanitizeId(series?.id, MAX_SERIES_ID_LENGTH);
  if (!seriesId) return null;

  const name = normalizeText(series.name) || seriesId;
  const workCount = Array.isArray(series.work_ids) ? series.work_ids.filter((id) => normalizeText(id)).length : 0;
  return {
    title: `${name} | ${SITE_NAME}`,
    imageAlt: name,
    description: truncateText(
      [normalizeText(series.description), workCount ? `Series gồm ${workCount} tác phẩm trên Bìa Cứng.` : ""]
        .filter(Boolean)
        .join(" "),
      DESCRIPTION_LENGTH
    ),
    image: toAbsoluteUrl(normalizeUrl(series.thumbnail)) || FALLBACK_IMAGE,
    url: toAbsoluteUrl(`/series?id=${encodeURIComponent(seriesId)}`)
  };
}

// Pages this Worker knows: which query id to read, which JSON to load and how to build the meta.
const PAGES = [
  {
    paths: new Set(["/detail", "/detail.html", "/detail/"]),
    maxIdLength: MAX_BOOK_ID_LENGTH,
    dataPath: (id) => `/data/book/${id}.json`,
    buildMeta: (book, url) => buildBookMeta(book, sanitizeId(url.searchParams.get("edition"), MAX_EDITION_ID_LENGTH))
  },
  {
    paths: new Set(["/series", "/series.html", "/series/"]),
    maxIdLength: MAX_SERIES_ID_LENGTH,
    // data/series/<id>.json holds one object; older files may wrap it in an array.
    dataPath: (id) => `/data/series/${id}.json`,
    buildMeta: (series) => buildSeriesMeta(Array.isArray(series) ? series.find((entry) => entry && typeof entry === "object") : series)
  }
];

function metaPattern(attribute, key) {
  return new RegExp(`<meta\\s+${attribute}="${key.replace(/[.:]/g, "\\$&")}"[^>]*>`, "i");
}

// Replace the first tag that matches pattern, or add the tag before </head> when it is missing.
function upsertTag(html, pattern, tag) {
  if (pattern.test(html)) return html.replace(pattern, () => tag);
  return html.replace(/<\/head>/i, () => `  ${tag}\n</head>`);
}

// Put the book-specific values into the generic detail.html head.
export function rewriteDetailHtml(html, meta) {
  if (!/<\/head>/i.test(html)) return html;
  const attr = (value) => escapeHtml(value);
  const tags = [
    [/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(meta.title)}</title>`],
    [metaPattern("name", "description"), `<meta name="description" content="${attr(meta.description)}" />`],
    [/<link\s+rel="canonical"[^>]*>/i, `<link rel="canonical" href="${attr(meta.url)}" />`],
    [metaPattern("property", "og:url"), `<meta property="og:url" content="${attr(meta.url)}" />`],
    [metaPattern("property", "og:title"), `<meta property="og:title" content="${attr(meta.title)}" />`],
    [metaPattern("property", "og:description"), `<meta property="og:description" content="${attr(meta.description)}" />`],
    [metaPattern("property", "og:image"), `<meta property="og:image" content="${attr(meta.image)}" />`],
    [metaPattern("property", "og:image:alt"), `<meta property="og:image:alt" content="${attr(meta.imageAlt)}" />`],
    [metaPattern("name", "twitter:card"), `<meta name="twitter:card" content="summary_large_image" />`],
    [metaPattern("name", "twitter:title"), `<meta name="twitter:title" content="${attr(meta.title)}" />`],
    [metaPattern("name", "twitter:description"), `<meta name="twitter:description" content="${attr(meta.description)}" />`],
    [metaPattern("name", "twitter:image"), `<meta name="twitter:image" content="${attr(meta.image)}" />`]
  ];
  return tags.reduce((result, [pattern, tag]) => upsertTag(result, pattern, tag), html);
}

async function fetchData(origin, path, fetchImpl) {
  const response = await fetchImpl(new URL(path, origin).toString(), {
    cf: { cacheTtl: DATA_JSON_CACHE_SECONDS, cacheEverything: true }
  });
  if (!response.ok) return null;
  const data = await response.json();
  return data && typeof data === "object" ? data : null;
}

export async function handleRequest(request, { fetchImpl = fetch } = {}) {
  const url = new URL(request.url);
  const pageType = PAGES.find((entry) => entry.paths.has(url.pathname));
  const id = pageType ? sanitizeId(url.searchParams.get("id"), pageType.maxIdLength) : "";
  if (request.method !== "GET" || !pageType || !id) {
    return fetchImpl(request);
  }

  // A Worker's fetch to its own route goes to the origin (the biacung-site Worker), not back to this Worker.
  const [page, data] = await Promise.all([
    fetchImpl(request),
    fetchData(url.origin, pageType.dataPath(id), fetchImpl).catch(() => null)
  ]);
  const contentType = page.headers.get("Content-Type") || "";
  if (!page.ok || !contentType.includes("text/html") || !data) return page;

  const meta = pageType.buildMeta(data, url);
  if (!meta) return page;

  const html = rewriteDetailHtml(await page.text(), meta);
  const headers = new Headers(page.headers);
  headers.delete("Content-Length");
  headers.delete("Content-Encoding");
  return new Response(html, { status: page.status, statusText: page.statusText, headers });
}

export default {
  async fetch(request, env, ctx) {
    // If the Worker throws, serve the original page from the origin instead of an error.
    ctx.passThroughOnException();
    return handleRequest(request);
  }
};
