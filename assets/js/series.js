const publication = window.BiaCungPublication;
const bookFormat = window.BiaCungBookFormat;
const bookData = window.BiaCungBookData;
const SERIES_INDEX_URL = "data/series.json";
// Series shown mostly as wide photos (made by script/generate-picture-shapes.js).
const PICTURE_SHAPES_URL = "data/picture-shapes.json";
const BOOK_FALLBACK_COVER = "assets/img/core/book-cover.png.avif";
// 20 fills whole rows of 5, 4 and 2 covers.
const SEARCH_PAGE_SIZE = 20;
const MAX_SERIES_ID_LENGTH = 120;
const SAFE_SERIES_ID = /^[a-z0-9-]+$/;
const SAFE_BOOK_ID = /^[a-z0-9-]+$/;
const SAFE_SERIES_DETAIL_PATH = /^data\/series\/[a-z0-9-]+\.json$/;
const SAFE_BOOK_DETAIL_PATH = /^data\/book\/[a-z0-9-]+\.json$/;

const params = new URLSearchParams(window.location.search);
const seriesId = sanitizeSlugParam(params.get("id"));

const page = document.querySelector(".series-page");
const headerInput = document.querySelector("#site-search");
const titleNode = document.querySelector("#series-results-title");
const introNode = document.querySelector("[data-series-intro]");
const summaryNode = document.querySelector("[data-series-summary]");
const emptyNode = document.querySelector("[data-series-empty]");
const resultsNode = document.querySelector("[data-series-results]");
const actionsNode = document.querySelector("[data-series-actions]");
const loadMoreButton = document.querySelector("[data-series-load-more]");
const managedImageLoader = window.BiaCungImageLoader;
const skeletonRenderer = window.BiaCungSkeleton;

let currentResults = [];
let visibleCount = 0;

function normalizeText(value) {
  return value == null ? "" : String(value).trim();
}

function normalizeSeriesDetailPayload(payload) {
  if (Array.isArray(payload)) {
    return payload.find((entry) => entry && typeof entry === "object") || null;
  }

  return payload && typeof payload === "object" ? payload : null;
}

function getNormalizedSeriesItems(indexEntries) {
  const dedupedEntries = [];
  const seenKeys = new Set();

  (Array.isArray(indexEntries) ? indexEntries : []).forEach((entry) => {
    const id = sanitizeSlugParam(entry?.id);
    const detail = normalizeText(entry?.detail);
    const key = `${id}::${detail}`;

    if (!id || !detail || seenKeys.has(key)) {
      return;
    }

    seenKeys.add(key);
    dedupedEntries.push({ id, detail });
  });

  return dedupedEntries;
}

function sanitizeSlugParam(value) {
  const normalized = normalizeText(value)
    .toLowerCase()
    .replace(/[\u0000-\u001F\u007F]+/g, "")
    .slice(0, MAX_SERIES_ID_LENGTH);

  return SAFE_SERIES_ID.test(normalized) ? normalized : "";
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

function buildSeriesDetailUrl(slug) {
  const value = sanitizeSlugParam(slug);
  if (value === "chauchaubook") {
    return "/chauchaubook/works";
  }
  return value ? `/series?id=${encodeURIComponent(value)}` : "/series";
}

function buildBookDetailUrl(slug, editionId = "") {
  const value = normalizeText(slug).toLowerCase();
  if (!SAFE_BOOK_ID.test(value)) {
    return "";
  }

  const normalizedEditionId = normalizeText(editionId).toLowerCase();
  const query = new URLSearchParams({ id: value });
  if (SAFE_BOOK_ID.test(normalizedEditionId)) {
    query.set("edition", normalizedEditionId);
  }
  return value ? `/detail?${query.toString()}` : "";
}

function buildBookDetailDataUrl(slug) {
  const value = normalizeText(slug).toLowerCase();
  if (!SAFE_BOOK_ID.test(value)) {
    return "";
  }

  return value ? `data/book/${encodeURIComponent(value)}.json` : "";
}

function truncateText(value, maxLength) {
  const normalized = normalizeText(value);
  if (!normalized || normalized.length <= maxLength) {
    return normalized;
  }

  return `${normalized.slice(0, Math.max(0, maxLength - 1)).trimEnd()}…`;
}

function isSafeDetailPath(path, pattern) {
  return pattern.test(normalizeText(path));
}

function getBookDisplayTitle(book) {
  const title = normalizeText(book?.title);
  if (title && title.toLowerCase() !== "ma hang" && title.toLowerCase() !== "mã hàng") {
    return title;
  }

  return normalizeText(book?.title_original || book?.id);
}

function getMatchingSeriesEditions(editions, seriesSlug) {
  const normalizedSeriesSlug = sanitizeSlugParam(seriesSlug);
  if (!normalizedSeriesSlug) {
    return [];
  }

  return (Array.isArray(editions) ? editions : []).filter((edition) => {
    const seriesIds = Array.isArray(edition?.series_ids) ? edition.series_ids : [];
    return seriesIds.some((id) => sanitizeSlugParam(id) === normalizedSeriesSlug);
  });
}

function getEditionMeta(edition) {
  return [edition?.caption, publication.getEditionYear(edition), bookFormat.text(edition?.format)]
    .map((value) => normalizeText(value))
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

function syncSearchInput() {
  if (headerInput) {
    headerInput.value = "";
  }
}

function setPageState(state) {
  page?.classList.toggle("is-loading", state === "loading");
  page?.classList.toggle("is-empty", state === "empty" || state === "error");
  page?.classList.toggle("is-ready", state === "results");
}

function updateCopy({ title, summary, empty }) {
  if (titleNode) {
    titleNode.textContent = title;
  }

  if (summaryNode) {
    summaryNode.textContent = summary;
  }

  if (emptyNode) {
    emptyNode.textContent = empty;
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
function createCard({ title, subtitle, description, image, href, meta, isUpcoming }, index = Infinity) {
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

  if (description) {
    const descriptionNode = document.createElement("p");
    descriptionNode.className = "book-description";
    descriptionNode.textContent = description;
    content.appendChild(descriptionNode);
  }

  if (meta) {
    const metaNode = document.createElement("p");
    metaNode.className = "book-meta";
    metaNode.textContent = meta;
    content.appendChild(metaNode);
  }

  // Not out yet: a label under the words, as on the search page.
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

// One series in the list: its stack of covers, then its name and how many works it has.
function createSeriesCard({ title, subtitle, covers, href }, index = Infinity) {
  const article = document.createElement("article");
  article.className = "series-card";

  const link = document.createElement("a");
  link.href = href;

  const fan = document.createElement("span");
  fan.className = "fan series-card__fan";
  covers.forEach((cover, coverIndex) => {
    const card = document.createElement("span");
    card.className = "fan__card";
    const img = document.createElement("img");
    img.width = 300;
    img.height = 400;
    managedImageLoader?.mount({
      imageNode: img,
      frameNode: card,
      src: cover,
      size: "card",
      alt: "",
      fallbackSrc: BOOK_FALLBACK_COVER,
      // The first row is the page's main picture: it loads first.
      loading: index < 5 ? "eager" : "lazy",
      fetchPriority: index < 5 && coverIndex === covers.length - 1 ? "high" : ""
    });
    card.appendChild(img);
    fan.appendChild(card);
  });

  const name = document.createElement("h2");
  name.className = "series-card__name";
  name.textContent = title;

  const count = document.createElement("p");
  count.className = "series-card__count";
  count.textContent = subtitle;

  link.append(fan, name, count);
  article.appendChild(link);
  return article;
}

function createSeriesCardSkeleton() {
  const article = document.createElement("article");
  article.className = "series-card series-card--skeleton";
  article.setAttribute("aria-hidden", "true");
  const fan = document.createElement("span");
  fan.className = "fan series-card__fan";
  for (let index = 0; index < SERIES_FAN_SIZE; index += 1) {
    const card = document.createElement("span");
    card.className = "fan__card";
    const blank = document.createElement("span");
    blank.className = "skeleton-block series-card__blank";
    card.appendChild(blank);
    fan.appendChild(card);
  }
  const line = document.createElement("span");
  line.className = "skeleton-block skeleton-line skeleton-line--title";
  article.append(fan, line);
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

  // The list of series is short and its line says "all": show every series at once.
  const pageSize = seriesId ? SEARCH_PAGE_SIZE : currentResults.length;
  const nextVisibleCount = Math.min(visibleCount + pageSize, currentResults.length);
  const nextItems = currentResults.slice(visibleCount, nextVisibleCount);

  nextItems.forEach((result, offset) => {
    const index = visibleCount + offset;
    resultsNode.appendChild(result.covers ? createSeriesCard(result, index) : createCard(result, index));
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
  if (!seriesId && resultsNode) {
    resultsNode.replaceChildren(...Array.from({ length: 10 }, createSeriesCardSkeleton));
    return;
  }

  skeletonRenderer?.renderBookCardGrid(resultsNode, count);
}

// Under the title: the page's own line on the list of series, the series description on one series.
// A long description shows its first paragraph; "Xem thêm" opens the rest, so the shelf stays near.
function setIntro(text) {
  if (!introNode) {
    return;
  }

  const paragraphs = normalizeText(text).split(/\n+/).map((line) => line.trim()).filter(Boolean);
  const nodes = paragraphs.map((line, index) => {
    const node = document.createElement("p");
    node.textContent = line;
    node.hidden = index > 0;
    return node;
  });

  if (nodes.length > 1) {
    const more = document.createElement("button");
    more.type = "button";
    more.className = "series-intro__more";
    more.textContent = "Xem thêm";
    more.addEventListener("click", () => {
      nodes.forEach((node) => {
        node.hidden = false;
      });
      more.remove();
      // The shelf story below moved down: let it measure again.
      window.dispatchEvent(new Event("resize"));
    });
    nodes.push(more);
  }

  introNode.replaceChildren(...nodes);
  introNode.hidden = !paragraphs.length;
}

// A series card shows its first works as a small stack of covers (as on the home page):
// for each work the newest edition that belongs to the series, from the book catalog.
const SERIES_FAN_SIZE = 3;

function getSeriesFanCovers(series, catalog) {
  const covers = [];
  const workIds = Array.isArray(series.work_ids) ? series.work_ids : [];

  for (const workId of workIds) {
    if (covers.length >= SERIES_FAN_SIZE) {
      break;
    }

    const book = catalog.get(`data/book/${normalizeText(workId)}.json`)?.book;
    if (!book) {
      continue;
    }

    const editions = publication.sortEditions(book.editions);
    const ownEditions = getMatchingSeriesEditions(editions, series.id);
    const edition = (ownEditions.length ? ownEditions : editions)[0];
    const cover = normalizeUrl(edition?.thumbnail || book.thumbnail);
    if (cover) {
      covers.push(cover);
    }
  }

  // A series with no works yet keeps its own picture.
  if (!covers.length) {
    covers.push(normalizeUrl(series.thumbnail) || BOOK_FALLBACK_COVER);
  }

  return covers;
}

async function loadAllSeriesCards() {
  // The catalog loads while the series files do; without it the cards keep each series' own picture.
  const catalogPromise = bookData?.loadCatalog ? bookData.loadCatalog() : Promise.resolve(new Map());
  const seriesIndex = await fetchJson(SERIES_INDEX_URL);
  const detailEntries = getNormalizedSeriesItems(seriesIndex);

  const [seriesDetails, catalog] = await Promise.all([
    Promise.all(
      detailEntries.map((entry) => {
        const detailPath = normalizeText(entry?.detail);
        return isSafeDetailPath(detailPath, SAFE_SERIES_DETAIL_PATH) ? fetchOptionalJson(detailPath) : null;
      })
    ),
    catalogPromise
  ]);

  return seriesDetails
    .map((series) => normalizeSeriesDetailPayload(series))
    .filter(Boolean)
    .sort((a, b) => normalizeText(a.name || a.id).localeCompare(normalizeText(b.name || b.id), "vi"))
    .map((series) => ({
      title: normalizeText(series.name || series.id),
      subtitle: `(${Array.isArray(series.work_ids) ? series.work_ids.length : 0} tác phẩm)`,
      covers: getSeriesFanCovers(series, catalog),
      href: buildSeriesDetailUrl(series.id)
    }));
}

async function loadSeriesBooks(seriesSlug) {
  const detailPath = `data/series/${encodeURIComponent(seriesSlug)}.json`;
  if (!isSafeDetailPath(detailPath, SAFE_SERIES_DETAIL_PATH)) {
    throw new Error("Invalid series id");
  }

  const series = normalizeSeriesDetailPayload(await fetchJson(detailPath));
  if (!series) {
    throw new Error("Invalid series detail payload");
  }

  const workIds = Array.isArray(series.work_ids) ? series.work_ids.map((workId) => normalizeText(workId)).filter(Boolean) : [];
  const works = [];

  const bookGroups = await Promise.all(
    workIds.map(async (workId, workIndex) => {
      const bookDetailUrl = buildBookDetailDataUrl(workId);
      const book = bookDetailUrl && isSafeDetailPath(bookDetailUrl, SAFE_BOOK_DETAIL_PATH)
        ? await fetchOptionalJson(bookDetailUrl)
        : null;
      if (!book) {
        return null;
      }

      const editions = publication.sortEditions(book.editions);
      const matchingEditions = getMatchingSeriesEditions(editions, seriesSlug);
      const selectedEditions = matchingEditions.length ? matchingEditions : editions.slice(0, 1);
      // Keep the series order (fetches finish in any order).
      works[workIndex] = createShelfWork(book, matchingEditions.length ? matchingEditions : editions);

      return selectedEditions.map((edition) => ({
        title: normalizeText(edition.title) || getBookDisplayTitle(book),
        subtitle: Array.isArray(book.authors) ? book.authors.join(", ") : "",
        description: "",
        image: edition.thumbnail || book.thumbnail,
        href: buildBookDetailUrl(book.id, edition.id),
        isUpcoming: publication.isUpcoming(edition),
        meta: matchingEditions.length
          ? getEditionMeta(edition)
          : (editions.length ? `(${editions.length} phiên bản)` : "")
      }));
    })
  );

  return {
    series,
    works: works.filter(Boolean),
    books: bookGroups.flat().filter(Boolean)
  };
}

// The shelf: one spine per work, lit from the year its first edition in this series came out.
// story.js colours each spine from its cover (data-cover), as on the home page: no new images.
const SHELF_MIN_WORKS = 4;
const SHELF_MAX_STEPS = 6;
const STEP_COVER_COUNT = 4;

function createShelfWork(book, editions) {
  const dated = editions.filter((edition) => !publication.isUpcoming(edition) && publication.getEditionYear(edition));
  const years = dated.map((edition) => publication.getEditionYear(edition)).sort((left, right) => left - right);
  // The oldest edition of the series gives the spine its cover.
  const edition = editions[editions.length - 1] || null;
  return {
    title: normalizeText(edition?.title) || getBookDisplayTitle(book),
    href: buildBookDetailUrl(book.id, edition?.id || ""),
    cover: normalizeUrl(edition?.thumbnail || book.thumbnail) || BOOK_FALLBACK_COVER,
    year: years[0] || null
  };
}

// Keep the first and last year and spread the rest, so the story stays short.
function spreadYears(years, count) {
  if (years.length <= count) {
    return years;
  }

  return Array.from({ length: count }, (item, index) => years[Math.round((index * (years.length - 1)) / (count - 1))]);
}

function createShelfScene(works, beat, beatYears) {
  const scene = document.createElement("div");
  scene.className = "story__scene";
  scene.dataset.scene = `shelf-${beat.key}`;
  scene.setAttribute("aria-hidden", "true");

  const shelf = document.createElement("div");
  shelf.className = "shelf shelf--grow";
  const row = document.createElement("div");
  row.className = "shelf__row";

  works.forEach((work) => {
    const spine = document.createElement("a");
    spine.className = "shelf__spine";
    if (!work.year) {
      spine.classList.add("is-upcoming");
      spine.classList.toggle("is-next", beat.key === "upcoming");
    } else if (work.year <= beat.year) {
      spine.classList.add("is-lit");
    }
    spine.href = work.href;
    spine.title = work.title;
    // The same books are listed below as cards: keep the spines out of the tab order.
    spine.tabIndex = -1;
    if (work.year) {
      spine.dataset.cover = work.cover;
    }
    row.appendChild(spine);
  });

  // Under the board, the years of the story; the year of this scene is marked.
  const ruler = document.createElement("p");
  ruler.className = "shelf__ruler";
  beatYears.forEach((year) => {
    const mark = document.createElement("span");
    mark.textContent = String(year);
    if (year === beat.year) {
      mark.className = "is-on";
    }
    ruler.appendChild(mark);
  });

  shelf.append(row, ruler);
  scene.appendChild(shelf);
  return scene;
}

// One beat of the story: its year, how many works the series has by then, and the covers of the
// works that came out in it (shown as their files, at their own shape).
function createShelfStep(beat, total, newWorks) {
  const step = document.createElement("article");
  step.className = "story__step series-step";
  step.dataset.step = "";
  step.dataset.scene = `shelf-${beat.key}`;

  const box = document.createElement("div");
  box.className = "series-step__box";

  const label = document.createElement(beat.key === "upcoming" ? "span" : "p");
  label.className = beat.key === "upcoming" ? "publication-badge series-step__badge" : "series-step__year";
  label.textContent = beat.label;

  const count = document.createElement("p");
  count.className = "series-step__count";
  count.textContent = `(${total} tác phẩm)`;
  box.append(label, count);

  if (newWorks.length) {
    const covers = document.createElement("div");
    covers.className = "series-step__covers";
    newWorks.slice(0, STEP_COVER_COUNT).forEach((work) => {
      const frame = document.createElement("span");
      frame.className = "pic-box series-step__cover";
      const img = document.createElement("img");
      img.width = 300;
      img.height = 400;
      managedImageLoader?.mount({
        imageNode: img,
        frameNode: frame,
        src: work.cover,
        size: "card",
        alt: "",
        fallbackSrc: BOOK_FALLBACK_COVER,
        loading: "lazy"
      });
      frame.appendChild(img);
      covers.appendChild(frame);
    });
    box.appendChild(covers);
  }

  step.appendChild(box);
  return step;
}

function renderSeriesShelf(works) {
  const shelfNode = document.querySelector("[data-series-shelf]");
  const stageNode = shelfNode?.querySelector("[data-stage]");
  const stepsNode = shelfNode?.querySelector("[data-series-steps]");
  if (!shelfNode || !stageNode || !stepsNode) {
    return;
  }

  const ordered = [...works].sort((left, right) => (left.year || 9999) - (right.year || 9999));
  const years = Array.from(new Set(ordered.filter((work) => work.year).map((work) => work.year))).sort((a, b) => a - b);
  const beatYears = spreadYears(years, SHELF_MAX_STEPS);
  const beats = beatYears.map((year) => ({ key: String(year), label: String(year), year }));
  if (ordered.some((work) => !work.year)) {
    beats.push({ key: "upcoming", label: "Sắp phát hành", year: Infinity });
  }

  // Short series (Dune: 2 works) go straight to the list.
  if (ordered.length < SHELF_MIN_WORKS || !beats.length) {
    shelfNode.hidden = true;
    delete shelfNode.dataset.story;
    return;
  }

  stageNode.replaceChildren();
  stepsNode.replaceChildren();
  beats.forEach((beat, beatIndex) => {
    stageNode.appendChild(createShelfScene(ordered, beat, beatYears));

    // The works new in this beat: out after the year of the beat before, up to this year.
    const after = beatIndex > 0 ? beats[beatIndex - 1].year : -Infinity;
    const newWorks = beat.key === "upcoming"
      ? ordered.filter((work) => !work.year)
      : ordered.filter((work) => work.year && work.year > after && work.year <= beat.year);
    const total = beat.key === "upcoming"
      ? ordered.length
      : ordered.filter((work) => work.year && work.year <= beat.year).length;
    stepsNode.appendChild(createShelfStep(beat, total, newWorks));
  });

  shelfNode.hidden = false;
  shelfNode.dataset.story = "";
  window.BiaCungStory?.mount(shelfNode);
}

async function renderSeriesIndexPage() {
  document.title = "Series | Bìa Cứng";
  updateCopy({
    title: "Danh sách series",
    summary: "Đang tải toàn bộ series hiện có.",
    empty: "Hiện chưa có dữ liệu để hiển thị."
  });

  const seriesCards = await loadAllSeriesCards();

  if (!seriesCards.length) {
    resultsNode?.replaceChildren();
    setPageState("empty");
    updateCopy({
      title: "Danh sách series",
      summary: "Hiện chưa có dữ liệu series để hiển thị.",
      empty: "Kho dữ liệu hiện chưa có series nào."
    });
    return;
  }

  setResults(seriesCards);
  setPageState("results");
  updateCopy({
    title: "Danh sách series",
    summary: `Hiển thị tất cả ${seriesCards.length} series`,
    empty: ""
  });
  updateSeriesIndexSeo(seriesCards);
}

async function renderSeriesDetailPage() {
  updateCopy({
    title: "Series",
    summary: "Đang tải danh sách tác phẩm thuộc series.",
    empty: "Không thể tải series này."
  });

  const [{ series, works, books }, pictureShapes] = await Promise.all([
    loadSeriesBooks(seriesId),
    fetchOptionalJson(PICTURE_SHAPES_URL)
  ]);
  const workCount = Array.isArray(series.work_ids) ? series.work_ids.length : 0;

  document.title = `${normalizeText(series.name || series.id)} | Bìa Cứng`;
  setIntro(series.description);

  if (!books.length) {
    resultsNode?.replaceChildren();
    setPageState("empty");
    updateCopy({
      title: normalizeText(series.name || series.id),
      summary: workCount
        ? `Series này có ${workCount} tác phẩm trong dữ liệu gốc, nhưng hiện chưa tải được danh sách hiển thị.`
        : "Series này hiện chưa có tác phẩm nào.",
      // No works yet: the line above says so, no box under it.
      empty: workCount ? "Có lỗi khi tải danh sách sách thuộc series này." : ""
    });
    return;
  }

  // Known before the grid is drawn, so its places never change shape on screen.
  const wideSeries = Array.isArray(pictureShapes?.wide_series) ? pictureShapes.wide_series : [];
  resultsNode.dataset.shape = wideSeries.includes(seriesId) ? "wide" : "auto";
  setResults(books);
  setPageState("results");
  renderSeriesShelf(works);
  updateCopy({
    title: normalizeText(series.name || series.id),
    summary: `Hiển thị ${books.length} phiên bản sách thuộc series “${normalizeText(series.name || series.id)}”`,
    empty: ""
  });
  updateSeriesDetailSeo(series, books);
}

function updateSeriesIndexSeo(seriesCards) {
  const seo = window.BiaCungSEO;
  if (!seo) {
    return;
  }

  const description = truncateText(
    `Khám phá ${seriesCards.length} series sách, sách bộ và danh sách tác phẩm thuộc từng bộ sách trên Bìa Cứng.`,
    220
  );

  seo.setCanonical("series");
  seo.setMetaByName("description", description);
  seo.setMetaByProperty("og:url", `${seo.SITE_URL}series`);
  seo.setMetaByProperty("og:title", "Series sách bộ | Bìa Cứng");
  seo.setMetaByProperty("og:description", description);
  seo.setMetaByProperty("og:image", seo.FALLBACK_IMAGE);
  seo.setMetaByName("twitter:title", "Series sách bộ | Bìa Cứng");
  seo.setMetaByName("twitter:description", description);
  seo.setMetaByName("twitter:image", seo.FALLBACK_IMAGE);

  seo.setStructuredData("series-structured-data", {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Trang chủ",
            item: seo.SITE_URL
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "Series",
            item: `${seo.SITE_URL}series`
          }
        ]
      },
      {
        "@type": "CollectionPage",
        name: "Series sách bộ | Bìa Cứng",
        url: `${seo.SITE_URL}series`,
        description,
        inLanguage: "vi-VN",
        keywords: "series sách, sách bộ, bộ sách",
        mainEntity: {
          "@type": "ItemList",
          numberOfItems: seriesCards.length,
          itemListElement: seriesCards.map((series, index) => ({
            "@type": "ListItem",
            position: index + 1,
            name: series.title,
            url: seo.toAbsoluteUrl(series.href)
          }))
        }
      }
    ]
  });
}

function updateSeriesDetailSeo(series, books) {
  const seo = window.BiaCungSEO;
  if (!seo || !series) {
    return;
  }

  const pagePath = `/series?id=${encodeURIComponent(series.id)}`;
  const pageUrl = seo.toAbsoluteUrl(pagePath);
  const imageUrl = seo.toAbsoluteUrl(normalizeUrl(series.thumbnail)) || seo.FALLBACK_IMAGE;
  const description = truncateText(
    [
      normalizeText(series.description),
      books.length ? `Hiện có ${books.length} phiên bản sách thuộc series này trên Bìa Cứng.` : ""
    ].filter(Boolean).join(" "),
    220
  );

  seo.setCanonical(pagePath);
  seo.setMetaByName("description", description);
  seo.setMetaByProperty("og:url", pageUrl);
  seo.setMetaByProperty("og:title", `${normalizeText(series.name || series.id)} | Bìa Cứng`);
  seo.setMetaByProperty("og:description", description);
  seo.setMetaByProperty("og:image", imageUrl);
  seo.setMetaByName("twitter:title", `${normalizeText(series.name || series.id)} | Bìa Cứng`);
  seo.setMetaByName("twitter:description", description);
  seo.setMetaByName("twitter:image", imageUrl);

  seo.setStructuredData("series-structured-data", {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Trang chủ",
            item: seo.SITE_URL
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "Series",
            item: `${seo.SITE_URL}series`
          },
          {
            "@type": "ListItem",
            position: 3,
            name: normalizeText(series.name || series.id),
            item: pageUrl
          }
        ]
      },
      {
        "@type": "CollectionPage",
        name: normalizeText(series.name || series.id),
        url: pageUrl,
        image: imageUrl,
        description,
        inLanguage: "vi-VN",
        mainEntity: {
          "@type": "ItemList",
          numberOfItems: books.length,
          itemListElement: books.map((book, index) => ({
            "@type": "ListItem",
            position: index + 1,
            name: book.title,
            url: seo.toAbsoluteUrl(book.href)
          }))
        }
      }
    ]
  });
}

async function main() {
  if (seriesId === "chauchaubook") {
    window.location.replace("/chauchaubook/works/");
    return;
  }

  if (!resultsNode || !summaryNode || !emptyNode || !titleNode) {
    window.BiaCungPageLoader?.hide();
    return;
  }

  // On one series, "Series" leads back to the list of series.
  const kickerNode = document.querySelector("[data-series-kicker]");
  if (seriesId && kickerNode) {
    const link = document.createElement("a");
    link.className = kickerNode.className;
    link.href = "/series";
    link.textContent = kickerNode.textContent;
    kickerNode.replaceWith(link);
  }

  if (seriesId) {
    setIntro("");
  }

  syncSearchInput();
  resetRenderedResults();
  setPageState("loading");
  // The list of series is a grid of cover stacks, not of single books (see series.css).
  if (!seriesId) {
    resultsNode.classList.replace("book-grid", "series-grid");
  }
  renderLoadingSkeletons();
  // One series: nothing waits under the title while the data loads. The description and the shelf
  // come above the list, so a skeleton list shown now would be pushed down (layout shift).
  const waitingNodes = seriesId ? [summaryNode, emptyNode, resultsNode].filter(Boolean) : [];
  waitingNodes.forEach((node) => node.classList.add("is-waiting"));
  // The page keeps a screen of height (also after, for a short series), so the footer is never seen
  // first and then pushed away.
  if (seriesId) document.querySelector(".search-main")?.classList.add("is-series-loading");
  updateCopy({
    title: seriesId ? "Đang tải series" : "Danh sách series",
    summary: seriesId
      ? "Đang tải thông tin series và danh sách tác phẩm liên quan."
      : "Đang tải danh sách series hiện có trên Bìa Cứng.",
    empty: "Vui lòng chờ trong giây lát."
  });
  window.BiaCungPageLoader?.handoff("Đang tải dữ liệu series...");

  try {
    if (!seriesId) {
      await renderSeriesIndexPage();
      return;
    }

    await renderSeriesDetailPage();
  } catch (error) {
    resultsNode?.replaceChildren();
    setPageState("empty");
    updateCopy({
      title: seriesId ? "Series không tồn tại" : "Danh sách series",
      summary: seriesId
        ? `Không tìm thấy series với id “${seriesId}”.`
        : "Không thể tải danh sách series lúc này.",
      empty: "Vui lòng thử lại sau."
    });
  } finally {
    waitingNodes.forEach((node) => node.classList.remove("is-waiting"));
    window.BiaCungPageLoader?.hide();
  }
}

loadMoreButton?.addEventListener("click", () => {
  appendVisibleResults();
});

main();
