const publication = window.BiaCungPublication;
const CHAUCHAUBOOK_SERIES_URL = "/data/series/chauchaubook.json";
const BOOK_FALLBACK_COVER = "/assets/img/core/book-cover.png.avif";
// 20 fills whole rows of 5, 4 and 2 covers.
const PAGE_SIZE = 20;
const SAFE_BOOK_ID = /^[a-z0-9-]+$/;
const SAFE_BOOK_DETAIL_PATH = /^data\/book\/[a-z0-9-]+\.json$/;
const CHAUCHAUBOOK_SERIES_ID = "chauchaubook";

const page = document.querySelector(".chauchaubook-page");
const titleNode = document.querySelector("[data-chauchaubook-title]");
const kickerNode = document.querySelector("[data-chauchaubook-kicker]");
const emptyNode = document.querySelector("[data-chauchaubook-empty]");
const resultsNode = document.querySelector("[data-chauchaubook-results]");
const actionsNode = document.querySelector("[data-chauchaubook-actions]");
const loadMoreButton = document.querySelector("[data-chauchaubook-load-more]");
const managedImageLoader = window.BiaCungImageLoader;
const skeletonRenderer = window.BiaCungSkeleton;

let currentResults = [];
let visibleCount = 0;

function normalizeText(value) {
  return value == null ? "" : String(value).trim();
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
    return `/${normalized.replace(/^\.\//, "")}`;
  }

  return "";
}

function buildDetailUrl(bookId, editionId = "") {
  const value = normalizeText(bookId);
  if (!SAFE_BOOK_ID.test(value)) {
    return "/detail";
  }

  const normalizedEditionId = normalizeText(editionId);
  const query = new URLSearchParams({ id: value });
  if (SAFE_BOOK_ID.test(normalizedEditionId)) {
    query.set("edition", normalizedEditionId);
  }
  return `/detail?${query.toString()}`;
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

function setPageState(state) {
  page?.classList.toggle("is-loading", state === "loading");
  page?.classList.toggle("is-empty", state === "empty" || state === "error");
  page?.classList.toggle("is-ready", state === "ready");
}

function setLoadMoreState() {
  if (!actionsNode || !loadMoreButton) {
    return;
  }

  actionsNode.hidden = visibleCount >= currentResults.length;
}

function createCard(result, index) {
  const article = document.createElement("article");
  article.className = "book-card";

  const surface = document.createElement("div");
  surface.className = "book-card-surface";

  // The photo opens the large view on this page (wireframe 10); its name is the book's title.
  const media = document.createElement("button");
  media.type = "button";
  media.className = "book-media book-media--zoom";
  media.dataset.workZoom = String(index);
  media.setAttribute("aria-haspopup", "dialog");
  media.setAttribute("aria-label", result.title || "Bìa sách");

  const img = document.createElement("img");
  img.className = "cover";
  img.width = 360;
  img.height = 500;
  managedImageLoader?.mount({
    imageNode: img,
    frameNode: media,
    src: normalizeUrl(result.image),
    size: "card",
    alt: result.title ? `Bìa sách ${result.title}` : "Bìa sách",
    fallbackSrc: BOOK_FALLBACK_COVER,
    // The first covers are in the first screen: load them at once (as on /search).
    loading: index < 4 ? "eager" : "lazy",
    fetchPriority: index < 2 ? "high" : ""
  });
  media.appendChild(img);

  const content = document.createElement("a");
  content.className = "book-card-content";
  content.href = result.href;

  const heading = document.createElement("h3");
  heading.className = "book-title";
  heading.textContent = result.title || "Không có tiêu đề";
  content.appendChild(heading);
  if (result.isUpcoming) {
    const badge = document.createElement("span");
    badge.className = "publication-badge";
    badge.textContent = "Sắp phát hành";
    content.appendChild(badge);
  }

  if (result.subtitle) {
    const subtitleNode = document.createElement("p");
    subtitleNode.className = "book-subtitle";
    subtitleNode.textContent = result.subtitle;
    content.appendChild(subtitleNode);
  }

  if (result.meta) {
    const metaNode = document.createElement("p");
    metaNode.className = "book-meta";
    metaNode.textContent = result.meta;
    content.appendChild(metaNode);
  }

  surface.append(media, content);
  article.appendChild(surface);
  return article;
}

function appendVisibleResults() {
  if (!resultsNode || visibleCount >= currentResults.length) {
    setLoadMoreState();
    return;
  }

  const nextVisibleCount = Math.min(visibleCount + PAGE_SIZE, currentResults.length);
  currentResults.slice(visibleCount, nextVisibleCount).forEach((result, offset) => {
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

function renderLoadingSkeletons(count = PAGE_SIZE) {
  skeletonRenderer?.renderBookCardGrid(resultsNode, count);
}

function updatePageCopy() {
  if (kickerNode) {
    kickerNode.textContent = "Tuyển tập Chauchaubook";
  }
  if (titleNode) {
    titleNode.textContent = "Bìa sách được Chauchaubook thực hiện";
  }
}

function belongsToChauchaubookSeries(edition) {
  const seriesIds = Array.isArray(edition?.series_ids) ? edition.series_ids : [];
  return seriesIds.some((seriesId) => normalizeText(seriesId) === CHAUCHAUBOOK_SERIES_ID);
}

function pickEditionShowcaseImage(edition) {
  const candidates = [
    edition?.thumbnail,
    ...(Array.isArray(edition?.gellery_imgs) ? edition.gellery_imgs : [])
  ]
    .map((value) => normalizeUrl(value))
    .filter(Boolean);

  const localAsset = candidates.find((value) => value.startsWith("/") || value.startsWith("assets/"));
  return localAsset || candidates[0] || "";
}

// Every local photo of the edition, cover first, for the large view.
function pickEditionGallery(edition) {
  const images = [
    edition?.thumbnail,
    ...(Array.isArray(edition?.gellery_imgs) ? edition.gellery_imgs : [])
  ]
    .map((value) => normalizeUrl(value))
    .filter((value) => value.startsWith("/assets/img/"));
  return Array.from(new Set(images));
}

async function loadChauchaubookResults() {
  const series = await fetchJson(CHAUCHAUBOOK_SERIES_URL);
  if (normalizeText(series?.id) !== CHAUCHAUBOOK_SERIES_ID) {
    throw new Error("Invalid Chauchaubook series payload");
  }

  const workIds = Array.isArray(series?.work_ids) ? series.work_ids : [];
  const books = await Promise.all(
    workIds.map(async (workId) => {
      const bookId = normalizeText(workId);
      if (!SAFE_BOOK_ID.test(bookId)) {
        return null;
      }

      const relativeDetailPath = `data/book/${encodeURIComponent(bookId)}.json`;
      if (!SAFE_BOOK_DETAIL_PATH.test(relativeDetailPath)) {
        return null;
      }

      return fetchOptionalJson(`/${relativeDetailPath}`);
    })
  );

  const results = [];

  books.filter(Boolean).forEach((book) => {
    const bookId = normalizeText(book?.id);
    if (!SAFE_BOOK_ID.test(bookId)) {
      return;
    }

    const editions = publication.sortEditions(book?.editions);
    editions.forEach((edition) => {
      if (!belongsToChauchaubookSeries(edition)) {
        return;
      }

      results.push({
        bookId,
        title: normalizeText(edition.title || book.title || book.title_original || book.id),
        subtitle: Array.isArray(book.authors) ? book.authors.join(", ") : "",
        meta: normalizeText(edition.caption) || "Phiên bản Chauchaubook",
        image: pickEditionShowcaseImage(edition),
        gallery: pickEditionGallery(edition),
        href: buildDetailUrl(book.id, edition.id),
        isUpcoming: publication.isUpcoming(edition)
      });
    });
  });

  return results;
}

async function renderPage() {
  if (!resultsNode || !emptyNode) {
    window.BiaCungPageLoader?.hide();
    return;
  }

  setPageState("loading");
  renderLoadingSkeletons();
  emptyNode.textContent = "Đang tải tuyển tập Chauchaubook...";
  // The skeleton grid shows the page is loading; no loader over it (wireframe 10).
  window.BiaCungPageLoader?.hide();

  try {
    const results = await loadChauchaubookResults();

    updatePageCopy();
    document.title = "Tác phẩm Chauchaubook | Bìa Cứng";

    if (!results.length) {
      resultsNode.replaceChildren();
      emptyNode.textContent = "Hiện chưa có tác phẩm nào được gắn vào bộ sưu tập Chauchaubook.";
      setPageState("empty");
      return;
    }

    setResults(results);
    setPageState("ready");
  } catch (error) {
    resultsNode?.replaceChildren();
    emptyNode.textContent = "Không thể tải bộ sưu tập Chauchaubook lúc này. Vui lòng thử lại sau.";
    setPageState("error");
  } finally {
    window.BiaCungPageLoader?.hide();
  }
}

loadMoreButton?.addEventListener("click", () => {
  appendVisibleResults();
});

// ---------- Large view: the photos of one work, whole, on a dark stage (wireframe 10) ----------
// Same controls and words as the large view on /vote/chauchaubook/: ‹ › ✕ and "Xem chi tiết ↗".

const viewer = { node: null, result: null, images: [], index: 0, touchX: null, opener: null };

function getLargeUrl(src) {
  return managedImageLoader?.getOptimizedUrl?.(src, "cover") || src;
}

function buildViewer() {
  const node = document.createElement("dialog");
  node.className = "cb-viewer";
  node.setAttribute("aria-labelledby", "cb-viewer-title");
  node.innerHTML =
    '<div class="cb-viewer-inner">' +
    '<button class="cb-viewer-close" type="button" aria-label="Đóng" data-viewer-close>' +
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></button>' +
    '<div class="cb-viewer-stage">' +
    '<img class="cb-viewer-image" alt="" data-viewer-image />' +
    '<button class="cb-viewer-nav cb-viewer-nav--prev" type="button" aria-label="Ảnh trước" data-viewer-prev>' +
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>' +
    '<button class="cb-viewer-nav cb-viewer-nav--next" type="button" aria-label="Ảnh sau" data-viewer-next>' +
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>' +
    "</div>" +
    '<div class="cb-viewer-bar">' +
    '<div><h2 class="cb-viewer-title" id="cb-viewer-title" data-viewer-title></h2>' +
    '<p class="cb-viewer-meta"><span data-viewer-author></span><span class="cb-viewer-counter" data-viewer-counter></span></p></div>' +
    '<a class="cb-viewer-link" data-viewer-link>Xem chi tiết ↗</a>' +
    "</div></div>";

  const image = node.querySelector("[data-viewer-image]");
  image.addEventListener("error", () => {
    // The resized copy failed: fall back to the original file once.
    const raw = image.dataset.raw;
    if (raw && image.getAttribute("src") !== raw) image.src = raw;
  });
  node.querySelector("[data-viewer-close]").addEventListener("click", () => node.close());
  node.querySelector("[data-viewer-prev]").addEventListener("click", () => showViewerImage(viewer.index - 1));
  node.querySelector("[data-viewer-next]").addEventListener("click", () => showViewerImage(viewer.index + 1));
  // A click on the dark backdrop lands on the dialog itself.
  node.addEventListener("click", (event) => {
    if (event.target === node) node.close();
  });
  node.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") showViewerImage(viewer.index - 1);
    else if (event.key === "ArrowRight") showViewerImage(viewer.index + 1);
  });
  node.addEventListener("touchstart", (event) => {
    viewer.touchX = event.touches[0]?.clientX ?? null;
  }, { passive: true });
  node.addEventListener("touchend", (event) => {
    const endX = event.changedTouches[0]?.clientX;
    if (viewer.touchX !== null && typeof endX === "number" && Math.abs(endX - viewer.touchX) > 45) {
      showViewerImage(viewer.index + (endX < viewer.touchX ? 1 : -1));
    }
    viewer.touchX = null;
  }, { passive: true });
  node.addEventListener("close", () => {
    document.documentElement.classList.remove("cb-viewer-open");
    // Back to the photo that opened the view.
    viewer.opener?.focus({ preventScroll: true });
  });

  document.body.appendChild(node);
  return node;
}

function showViewerImage(index) {
  const total = viewer.images.length;
  if (!total) return;
  viewer.index = (index + total) % total;
  const src = viewer.images[viewer.index];
  const image = viewer.node.querySelector("[data-viewer-image]");
  image.dataset.raw = src;
  image.src = getLargeUrl(src);
  image.alt = `${viewer.result.title}, ảnh ${viewer.index + 1} trên ${total}`;
  viewer.node.querySelector("[data-viewer-counter]").textContent = total > 1 ? `${viewer.index + 1} / ${total}` : "";
  viewer.node.querySelectorAll("[data-viewer-prev], [data-viewer-next]").forEach((button) => {
    button.hidden = total < 2;
  });
  // Warm up the next photo so moving on feels instant.
  if (total > 1) new Image().src = getLargeUrl(viewer.images[(viewer.index + 1) % total]);
}

function openViewer(index, opener) {
  const result = currentResults[index];
  if (!result) return;
  viewer.node = viewer.node || buildViewer();
  viewer.result = result;
  viewer.opener = opener;
  viewer.images = result.gallery?.length ? result.gallery : [normalizeUrl(result.image)].filter(Boolean);
  viewer.node.querySelector("[data-viewer-title]").textContent = result.title || "";
  viewer.node.querySelector("[data-viewer-author]").textContent = result.subtitle || "";
  viewer.node.querySelector("[data-viewer-link]").href = result.href;
  showViewerImage(0);
  if (!viewer.node.open) {
    document.documentElement.classList.add("cb-viewer-open");
    viewer.node.showModal();
  }
}

resultsNode?.addEventListener("click", (event) => {
  const button = event.target.closest("[data-work-zoom]");
  if (button) openViewer(Number(button.dataset.workZoom), button);
});

renderPage();
