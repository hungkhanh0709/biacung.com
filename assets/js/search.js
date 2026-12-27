const publication = window.BiaCungPublication;
const bookFormat = window.BiaCungBookFormat;
const HOME_DATA_URL = "data/home.json";
const BOOK_INDEX_URL = "data/book.json";
const BOOK_FALLBACK_COVER = "assets/img/core/book-cover.png.avif";
const SERIES_DETAIL_DIR = "data/series";
// 20 fills whole rows of 4 and of 5 covers.
const SEARCH_PAGE_SIZE = 20;
const MAX_QUERY_LENGTH = 120;
const SAFE_BOOK_DETAIL_PATH = /^data\/book\/[a-z0-9-]+\.json$/;
const SAFE_SERIES_DETAIL_PATH = /^data\/series\/[a-z0-9-]+\.json$/;
const SEARCH_QUERY_PRESETS = {
  chauchaubook: {
    label: "Chauchaubook",
    aliases: ["chauchaubook", "chau chau book", "chau chau books", "chauchau book", "chauchau books"],
    loadingCopy: "Đang tìm sách được custom bởi Chauchaubook.",
    emptyCopy: "Hiện chưa tìm thấy bìa sách nào được custom bởi Chauchaubook."
  }
};

const params = new URLSearchParams(window.location.search);
const keyword = sanitizeQueryParam(decodeSharedQuery(params.get("q")));

const page = document.querySelector(".search-page");
// The header search box is the only one on the page.
const headerInput = document.querySelector("[data-quick-search-input]");
const summaryNode = document.querySelector("[data-search-summary]");
const emptyNode = document.querySelector("[data-search-empty]");
const resultsNode = document.querySelector("[data-search-results]");
const actionsNode = document.querySelector("[data-search-actions]");
const loadMoreButton = document.querySelector("[data-search-load-more]");
const managedImageLoader = window.BiaCungImageLoader;
const bookData = window.BiaCungBookData;
const skeletonRenderer = window.BiaCungSkeleton;

let currentResults = [];
let visibleCount = 0;

function normalizeText(value) {
  return value == null ? "" : String(value).trim();
}

// Some apps re-encode a shared link (% becomes %25), so q arrives still percent-encoded.
function decodeSharedQuery(value) {
  let query = normalizeText(value);
  for (let pass = 0; pass < 2 && /%[0-9a-f]{2}/i.test(query); pass += 1) {
    try {
      query = decodeURIComponent(query.replace(/\+/g, " "));
    } catch (error) {
      break;
    }
  }
  return query;
}

function sanitizeQueryParam(value) {
  return normalizeText(value)
    .replace(/[\u0000-\u001F\u007F]+/g, " ")
    .replace(/\s+/g, " ")
    .slice(0, MAX_QUERY_LENGTH);
}

function normalizeSearchText(value) {
  return normalizeText(value)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

function getSearchPreset(query) {
  const normalizedQuery = normalizeSearchText(query);
  return SEARCH_QUERY_PRESETS[normalizedQuery] || null;
}

function maybeRedirectPresetPage(query) {
  const preset = getSearchPreset(query);
  if (!preset || normalizeSearchText(query) !== "chauchaubook") {
    return false;
  }

  window.location.replace("/chauchaubook/works/");
  return true;
}

function getSearchNeedles(query) {
  const normalizedQuery = normalizeSearchText(query);
  const preset = SEARCH_QUERY_PRESETS[normalizedQuery];
  const values = preset?.aliases?.length ? preset.aliases : [query];

  return Array.from(
    new Set(
      values
        .map((value) => normalizeSearchText(value))
        .filter(Boolean)
    )
  );
}

function normalizeUrl(value) {
  const normalized = normalizeText(value).replace(/\s+/g, "");
  if (!normalized) {
    return "";
  }

  if (/^(https?:)?\/\//i.test(normalized) || normalized.startsWith("/")) {
    return normalized;
  }

  if (/^[a-z0-9./_-]+$/i.test(normalized)) {
    return normalized;
  }

  return "";
}

function isSafeDetailPath(path, pattern) {
  return pattern.test(normalizeText(path));
}

function buildDetailUrl(type, slug, editionId = "") {
  const value = normalizeText(slug);
  if (!value) {
    return "";
  }

  if (type === "series") {
    if (value === "chauchaubook") {
      return "/chauchaubook/works/";
    }
    return `/series?id=${encodeURIComponent(value)}`;
  }

  const query = new URLSearchParams({ id: value });
  const normalizedEditionId = normalizeText(editionId).toLowerCase();
  if (/^[a-z0-9-]+$/.test(normalizedEditionId)) {
    query.set("edition", normalizedEditionId);
  }
  return `/detail?${query.toString()}`;
}

function createSearchMatcher(needles) {
  const editionCode = /^\p{L}+\p{N}+$/u;
  const patterns = needles.map((needle) => {
    const words = needle.split(" ");
    const start = editionCode.test(words[0]) ? "(?:^| )" : "";
    const end = editionCode.test(words[words.length - 1]) ? "(?: |$)" : "";
    return new RegExp(`${start}${needle}${end}`, "u");
  });
  return (value) => {
    const searchableText = normalizeSearchText(value);
    return patterns.some((pattern) => pattern.test(searchableText));
  };
}

function getMatchingEditions(book, matchesQuery) {
  const editions = publication.sortEditions(book.editions);
  const sharedFields = [book.title, book.title_original, ...(book.authors || []), ...(book.awards || [])];
  if (sharedFields.some(matchesQuery)) {
    return editions;
  }

  const matchingSeries = (Array.isArray(book.series) ? book.series : []).filter(matchesQuery);
  const seriesNames = new Set(matchingSeries.map(normalizeSearchText));
  const hasEditionSeries = editions.some((edition) => Array.isArray(edition?.series_ids) && edition.series_ids.length);
  if (matchingSeries.length && !hasEditionSeries) {
    return editions;
  }

  return editions.filter((edition) => {
    const fields = [
      edition?.title,
      edition?.caption,
      edition?.publisher,
      ...(Array.isArray(edition?.issuers) ? edition.issuers : []),
      ...(Array.isArray(edition?.translators) ? edition.translators : []),
      ...(Array.isArray(edition?.illustrators) ? edition.illustrators : []),
      ...(Array.isArray(edition?.proofreaders) ? edition.proofreaders : []),
      ...bookFormat.list(edition?.format),
      edition?.pub_year,
      edition?.pub_date,
      edition?.cover_price,
      edition?.isbn,
      publication.isUpcoming(edition) ? "Sắp phát hành" : ""
    ];

    const seriesIds = Array.isArray(edition?.series_ids) ? edition.series_ids : [];
    return fields.some(matchesQuery) || seriesIds.some((id) =>
      matchesQuery(id) || seriesNames.has(normalizeSearchText(id))
    );
  });
}

function getEditionMeta(edition) {
  const issuers = Array.isArray(edition.issuers) ? edition.issuers.join(", ") : "";
  const date = publication.isUpcoming(edition) ? "" : publication.formatPublicationDate(edition);
  return [edition.caption, bookFormat.text(edition.format), issuers || edition.publisher, date]
    .map(normalizeText)
    .filter(Boolean)
    .join(" · ");
}

async function fetchJson(url) {
  const response = await fetch(url, { cache: "no-cache" });
  if (!response.ok) {
    throw new Error(`Failed to fetch ${url}`);
  }

  return response.json();
}

async function fetchOptionalJson(url) {
  try {
    return await fetchJson(url);
  } catch (error) {
    return null;
  }
}

function syncSearchInputs(value) {
  [headerInput].forEach((input) => {
    if (input) {
      input.value = value;
    }
  });
}

function setPageState(state) {
  page?.classList.toggle("is-loading", state === "loading");
  page?.classList.toggle("is-empty", state === "empty" || state === "error" || state === "idle");
  page?.classList.toggle("is-ready", state === "results");
}

function updateEmptyState(copy) {
  if (emptyNode) {
    emptyNode.textContent = copy;
  }
}

// An empty copy hides the line, so it takes no space.
function updateSummary(copy) {
  if (summaryNode) {
    summaryNode.textContent = copy;
    summaryNode.hidden = !copy;
  }
}

function setLoadMoreState() {
  if (!actionsNode || !loadMoreButton) {
    return;
  }

  const hasMore = visibleCount < currentResults.length;
  actionsNode.hidden = !hasMore;
  loadMoreButton.textContent = "Xem thêm";
}

// index: the card's place in the list; the first covers on screen load first (they are the page's LCP).
function createCard({ title, subtitle, image, href, meta, is_upcoming: isUpcoming }, index = Infinity) {
  const article = document.createElement("article");
  article.className = "book-card";

  const link = document.createElement("a");
  link.href = href;

  const media = document.createElement("div");
  media.className = "book-media";

  const img = document.createElement("img");
  img.className = "cover";
  img.width = 360;
  img.height = 500;
  managedImageLoader?.mount({
    imageNode: img,
    frameNode: media,
    src: normalizeUrl(image),
    size: "card",
    alt: title ? `Bìa sách ${title}` : "Bìa sách",
    fallbackSrc: BOOK_FALLBACK_COVER,
    loading: index < 4 ? "eager" : "lazy",
    fetchPriority: index < 2 ? "high" : ""
  });
  media.appendChild(img);

  const content = document.createElement("div");
  content.className = "book-card-content";

  const heading = document.createElement("h3");
  heading.className = "book-title";
  heading.textContent = title || "Không có tiêu đề";
  content.appendChild(heading);

  if (subtitle) {
    const subtitleNode = document.createElement("p");
    subtitleNode.className = "book-subtitle";
    subtitleNode.textContent = subtitle;
    content.appendChild(subtitleNode);
  }

  if (meta) {
    const metaNode = document.createElement("p");
    metaNode.className = "book-meta";
    metaNode.textContent = meta;
    content.appendChild(metaNode);
  }

  // Not out yet: a label under the words. Nothing is laid over the cover (wireframe 05).
  if (isUpcoming) {
    const badge = document.createElement("span");
    badge.className = "publication-badge";
    badge.textContent = "Sắp phát hành";
    content.appendChild(badge);
  }

  link.append(media, content);
  article.appendChild(link);
  return article;
}

function resetRenderedResults() {
  currentResults = [];
  visibleCount = 0;
  resultsNode?.replaceChildren();
  setLoadMoreState();
}

function appendVisibleResults() {
  if (!resultsNode || visibleCount >= currentResults.length) {
    setLoadMoreState();
    return;
  }

  const nextVisibleCount = Math.min(visibleCount + SEARCH_PAGE_SIZE, currentResults.length);
  const nextItems = currentResults.slice(visibleCount, nextVisibleCount);

  nextItems.forEach((result, offset) => {
    resultsNode.appendChild(createCard(result, visibleCount + offset));
  });

  visibleCount = nextVisibleCount;
  setLoadMoreState();
}

function setResults(results) {
  currentResults = Array.isArray(results) ? results : [];
  visibleCount = 0;
  resultsNode?.replaceChildren();
  appendVisibleResults();
}

function renderLoadingSkeletons(count = SEARCH_PAGE_SIZE) {
  skeletonRenderer?.renderBookCardGrid(resultsNode, count);
}

async function loadSeriesMatches(normalizedKeyword) {
  const matchesQuery = normalizedKeyword ? createSearchMatcher([normalizedKeyword]) : null;
  const homeConfig = await fetchJson(HOME_DATA_URL);
  const seriesConfig = Array.isArray(homeConfig)
    ? homeConfig.find((entry) => entry && entry.id === "series-focus")
    : null;
  const seriesIds = Array.isArray(seriesConfig?.item_ids) ? seriesConfig.item_ids : [];

  if (!seriesIds.length) {
    return [];
  }

  const seriesEntries = await Promise.all(
    seriesIds.map((seriesId) => {
      const detailPath = `${SERIES_DETAIL_DIR}/${encodeURIComponent(normalizeText(seriesId))}.json`;
      return isSafeDetailPath(detailPath, SAFE_SERIES_DETAIL_PATH) ? fetchOptionalJson(detailPath) : null;
    })
  );

  return seriesEntries
    .filter(Boolean)
    .map((series) => {
      const text = [series.name, series.id, series.description, ...(Array.isArray(series.work_ids) ? series.work_ids : [])].join(" ");
      if (matchesQuery && !matchesQuery(text)) {
        return null;
      }

      return series;
    })
    .filter(Boolean)
    .map((series) => ({
      type: "series",
      title: normalizeText(series.name || series.id),
      subtitle: Array.isArray(series.work_ids) ? `${series.work_ids.length} tác phẩm` : "Series tuyển chọn",
      description: normalizeText(series.description).split("\n")[0],
      image: series.thumbnail,
      href: buildDetailUrl("series", series.id),
      meta: ""
    }));
}

function loadBookDetail(entry) {
  return bookData ? bookData.loadBook(entry) : fetchOptionalJson(normalizeText(entry?.detail));
}

async function loadBookMatches(searchNeedles) {
  // Load the catalog in parallel with book.json; only books missing or outdated in the catalog load their own JSON.
  bookData?.loadCatalog();
  const bookIndex = await fetchJson(BOOK_INDEX_URL);
  const needles = Array.isArray(searchNeedles) ? searchNeedles.filter(Boolean) : [];
  const matchesQuery = needles.length ? createSearchMatcher(needles) : null;
  const matchedEntries = Array.isArray(bookIndex)
    ? bookIndex.filter((entry) => {
      const searchableText = [
        entry?.search_text, publication.isUpcoming(entry) ? "Sắp phát hành" : ""
      ].join(" ");
      return !matchesQuery || matchesQuery(searchableText);
    })
    : [];

  if (!matchedEntries.length) {
    return [];
  }

  const books = await Promise.all(
    matchedEntries.map(async (entry) => {
      const detailPath = normalizeText(entry?.detail);
      if (!detailPath || !isSafeDetailPath(detailPath, SAFE_BOOK_DETAIL_PATH)) {
        return [];
      }

      const book = await loadBookDetail(entry);
      if (!book) {
        return [];
      }

      const editions = Array.isArray(book.editions) ? book.editions : [];
      const selectedEditions = matchesQuery
        ? getMatchingEditions(book, matchesQuery)
        : [publication.sortEditions(editions)[0] || {}];
      const subtitle = Array.isArray(book.authors) ? book.authors.join(", ") : "";
      const editionCount = editions.length ? `(${editions.length} phiên bản)` : "";

      return selectedEditions.map((edition) => ({
        type: "book",
        title: normalizeText(edition.title || book.title || book.title_original || book.id),
        subtitle,
        image: edition.thumbnail || book.thumbnail,
        href: buildDetailUrl("book", book.id, edition.id),
        meta: matchesQuery ? getEditionMeta(edition) : editionCount,
        updated_at: entry.updated_at,
        ...publication.getPublicationSummary({ editions: [edition] })
      }));
    })
  );

  return publication.sortBookEntries(books.flat());
}

async function renderResults() {
  if (!resultsNode || !emptyNode) {
    window.BiaCungPageLoader?.hide();
    return;
  }

  if (maybeRedirectPresetPage(keyword)) {
    return;
  }

  syncSearchInputs(keyword);
  resetRenderedResults();
  const hasKeyword = Boolean(keyword);
  const preset = getSearchPreset(keyword);
  document.title = hasKeyword
    ? `Kết quả tìm kiếm “${preset?.label || keyword}” | Bìa Cứng`
    : "Tất cả kết quả | Bìa Cứng";
  setPageState("loading");
  renderLoadingSkeletons();
  updateSummary(hasKeyword ? "Đang tìm phiên bản sách phù hợp..." : "");
  updateEmptyState(
    hasKeyword
      ? preset?.loadingCopy || `Đang tra cứu dữ liệu cho “${keyword}”.`
      : "Đang tải toàn bộ bìa sách và series hiện có."
  );
  window.BiaCungPageLoader?.handoff("Đang tải kết quả tìm kiếm...");

  try {
    const searchNeedles = getSearchNeedles(keyword);
    const [seriesMatches, bookMatches] = await Promise.all([
      // loadSeriesMatches(searchNeedles[0]), // Currently disabled due to limited series data
      Promise.resolve([]),
      loadBookMatches(searchNeedles)
    ]);

    const results = [...seriesMatches, ...bookMatches];

    if (!results.length) {
      resultsNode?.replaceChildren();
      setPageState("empty");
      updateSummary("");
      updateEmptyState(
        hasKeyword
          ? preset?.emptyCopy ||
          `Không tìm thấy kết quả phù hợp cho “${keyword}”. Thử dùng tên tác giả, tên sách, NXB hoặc một từ khóa ngắn hơn.`
          : "Hiện chưa có dữ liệu để hiển thị. Kho dữ liệu hiện chưa có sách hoặc series nào."
      );
      return;
    }

    setResults(results);
    // Without a keyword there is no search condition, and each result is a book instead of an edition:
    // the page's own hint stays above the grid (wireframe 05).
    updateSummary(hasKeyword
      ? `Tìm thấy ${results.length} phiên bản sách phù hợp “${keyword}”`
      : "Nhập từ khóa vào ô tìm kiếm để xem những bìa sách, series và tác phẩm phù hợp trong kho dữ liệu.");
    setPageState("results");
  } catch (error) {
    resultsNode?.replaceChildren();
    setPageState("error");
    updateSummary("");
    updateEmptyState("Không thể tải dữ liệu tìm kiếm lúc này. Vui lòng thử lại sau.");
  } finally {
    window.BiaCungPageLoader?.hide();
  }
}

loadMoreButton?.addEventListener("click", () => {
  appendVisibleResults();
});

renderResults();
