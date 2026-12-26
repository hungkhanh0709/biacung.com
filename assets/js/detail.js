const publication = window.BiaCungPublication;
const bookFormat = window.BiaCungBookFormat;
const BOOK_FALLBACK_COVER = "assets/img/core/book-cover.png.avif";
const MAX_BOOK_ID_LENGTH = 120;
const SAFE_BOOK_ID = /^[a-z0-9-]+$/;
const LEGACY_EDITION_IDS = new Map([
  ["gustave-flaubert-madame-bovary-2026-dong-a-bia-mem", "gustave-flaubert-madame-bovary-dong-a-bia-mem-180k"]
]);

const params = new URLSearchParams(window.location.search);
const bookId = sanitizeSlugParam(params.get("id"));
const requestedEditionId = sanitizeEditionId(params.get("edition"));

const loadingNode = document.querySelector("[data-detail-loading]");
const contentNode = document.querySelector("[data-detail-content]");
const emptyNode = document.querySelector("[data-detail-empty]");
const titleNode = document.querySelector("[data-book-title]");
const originalNode = document.querySelector("[data-book-original]");
const pillsNode = document.querySelector("[data-book-pills]");
const heroCoverNode = document.querySelector("[data-book-cover]");
const editionsHeadingNode = document.querySelector("[data-editions-heading]");
const editionsGridNode = document.querySelector("[data-editions-grid]");
const focusCardNode = document.querySelector("[data-detail-focus-card]");
const editionKickerNode = document.querySelector("[data-edition-kicker]");
const editionTitleNode = document.querySelector("[data-edition-title]");
const editionStatusNode = document.querySelector("[data-edition-status]");
const editionCoverNode = document.querySelector("[data-edition-cover]");
const editionGalleryNode = document.querySelector("[data-edition-gallery]");
const focusCopyNode = document.querySelector("[data-detail-focus-copy]");
// The chosen edition's picture and its other pictures. On a computer they move into the showcase
// beside the list; on a phone (or with one edition) they stay in the "Phiên bản đang xem" block.
const focusBodyNode = focusCardNode?.querySelector(".detail-focus-body") || null;
const focusMediaNode = focusCardNode?.querySelector(".detail-focus-media") || null;
let showcaseCaptionNode = null;

// The chosen edition's name under the showcase picture, made the first time it is needed.
function getShowcaseCaption() {
  if (!showcaseCaptionNode) {
    showcaseCaptionNode = document.createElement("p");
    showcaseCaptionNode.className = "detail-showcase-caption";
  }
  return showcaseCaptionNode;
}
const editionDistributionNode = document.querySelector("[data-edition-distribution]");
const editionContributorsNode = document.querySelector("[data-edition-contributors]");
const editionSummaryNode = document.querySelector("[data-edition-summary]");
const editionDescriptionNode = document.querySelector("[data-edition-description]");
const headerInput = document.querySelector("#site-search");
const mobileDetailLayoutQuery = window.matchMedia("(max-width: 44rem)");
const managedImageLoader = window.BiaCungImageLoader;

let currentBook = null;
let activeEditionIndex = 0;
let activeImageIndex = 0;
let focusCardPulseTimer = 0;

const FOCUS_CARD_TOP_OFFSET = 20;
const FOCUS_CARD_EXTRA_SCROLL = -10;
const FOCUS_CARD_VISIBLE_RATIO = 0.72;

function normalizeText(value) {
  return value == null ? "" : String(value).trim();
}

function sanitizeSlugParam(value) {
  const normalized = normalizeText(value)
    .toLowerCase()
    .replace(/[\u0000-\u001F\u007F]+/g, "")
    .slice(0, MAX_BOOK_ID_LENGTH);

  return SAFE_BOOK_ID.test(normalized) ? normalized : "";
}

function sanitizeEditionId(value) {
  const normalized = normalizeText(value)
    .toLowerCase()
    .replace(/[\u0000-\u001F\u007F]+/g, "")
    .slice(0, 240);

  return SAFE_BOOK_ID.test(normalized) ? normalized : "";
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

function getBookDataUrl(slug) {
  return slug ? `data/book/${encodeURIComponent(slug)}.json` : "";
}

function getEditionPagePath(book, edition) {
  const normalizedBookId = sanitizeSlugParam(book?.id);
  const normalizedEditionId = sanitizeEditionId(edition?.id);
  if (!normalizedBookId) {
    return "/detail";
  }

  const query = new URLSearchParams({ id: normalizedBookId });
  if (normalizedEditionId) {
    query.set("edition", normalizedEditionId);
  }
  return `/detail?${query.toString()}`;
}

function setVisibility(node, visible) {
  if (!node) {
    return;
  }

  node.hidden = !visible;
}

function setPageState(state) {
  setVisibility(loadingNode, state === "loading");
  setVisibility(contentNode, state === "ready");
  setVisibility(emptyNode, state === "empty");
}

function getDisplayTitle(book) {
  const title = normalizeText(book?.title);
  if (title && title.toLowerCase() !== "ma hang" && title.toLowerCase() !== "mã hàng") {
    return title;
  }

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

function fetchJson(url) {
  return fetch(url, { cache: "no-cache" }).then((response) => {
    if (!response.ok) {
      const error = new Error(`Failed to fetch ${url}`);
      error.status = response.status;
      throw error;
    }

    return response.json();
  });
}

function syncSearchInput(book, edition = null) {
  if (!headerInput) {
    return;
  }

  headerInput.value = getEditionTitle(book, edition);
}

function buildSearchUrl(query) {
  const keyword = normalizeText(query);
  return keyword ? `/search?q=${encodeURIComponent(keyword)}` : "/search";
}

function createPill(text) {
  const pillText = normalizeText(text);
  const pill = document.createElement("a");
  pill.className = "detail-pill";
  pill.href = buildSearchUrl(pillText);
  pill.textContent = pillText;
  return pill;
}

function createContributorLink(text) {
  const linkText = normalizeText(text);
  const link = document.createElement("a");
  link.className = "detail-meta-contributor-link";
  link.href = buildSearchUrl(linkText);
  link.textContent = linkText;
  return link;
}

function dedupeStrings(values) {
  return Array.from(
    new Set(
      (Array.isArray(values) ? values : [])
        .map((value) => normalizeText(value))
        .filter(Boolean)
    )
  );
}

function dedupeStringsLoose(values) {
  const entries = Array.isArray(values) ? values : [];
  const seen = new Set();
  const result = [];

  entries.forEach((value) => {
    const normalized = normalizeText(value);
    if (!normalized) {
      return;
    }

    const key = normalized.toLocaleLowerCase("vi");
    if (seen.has(key)) {
      return;
    }

    seen.add(key);
    result.push(normalized);
  });

  return result;
}

function collectBookTags(book) {
  const editions = Array.isArray(book?.editions) ? book.editions : [];
  const tags = [];

  tags.push(...dedupeStringsLoose(book?.authors));
  tags.push(...dedupeStringsLoose(book?.awards));
  tags.push(...dedupeStringsLoose(book?.series));

  editions.forEach((edition) => {
    tags.push(normalizeText(edition?.title));
    tags.push(normalizeText(edition?.caption));
    tags.push(normalizeText(edition?.publisher));
    tags.push(...dedupeStringsLoose(edition?.issuers));
    tags.push(...dedupeStringsLoose(edition?.translators));
    tags.push(...dedupeStringsLoose(edition?.illustrators));
    tags.push(...dedupeStringsLoose(edition?.proofreaders));
  });

  return dedupeStringsLoose(tags);
}

function getEditionCardNode(index) {
  if (!editionsGridNode) {
    return null;
  }

  return editionsGridNode.querySelector(`[data-edition-index="${index}"]`);
}

function preserveEditionViewport(index, renderFn) {
  const previousNode = getEditionCardNode(index);
  const previousTop = previousNode?.getBoundingClientRect().top ?? null;

  renderFn();

  const nextNode = getEditionCardNode(index);
  if (previousTop == null || !nextNode) {
    return;
  }

  const nextTop = nextNode.getBoundingClientRect().top;
  const delta = nextTop - previousTop;

  if (Math.abs(delta) > 1) {
    window.scrollBy({ top: delta });
  }

  const nextButton = nextNode.querySelector(".detail-edition-button");
  nextButton?.focus({ preventScroll: true });
}

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function usesMobileDetailLayout() {
  return mobileDetailLayoutQuery.matches;
}

function pulseFocusCard() {
  if (!focusCardNode) {
    return;
  }

  window.clearTimeout(focusCardPulseTimer);
  focusCardNode.classList.remove("is-updating");
  void focusCardNode.offsetWidth;
  focusCardNode.classList.add("is-updating");

  focusCardPulseTimer = window.setTimeout(() => {
    focusCardNode.classList.remove("is-updating");
  }, 900);
}

function isFocusCardProminentlyVisible() {
  if (!focusCardNode) {
    return true;
  }

  const rect = focusCardNode.getBoundingClientRect();
  const viewportHeight = window.innerHeight || document.documentElement.clientHeight || 0;
  if (!viewportHeight) {
    return true;
  }

  const visibleTop = Math.max(rect.top, 0);
  const visibleBottom = Math.min(rect.bottom, viewportHeight);
  const visibleHeight = Math.max(0, visibleBottom - visibleTop);
  const visibleRatio = visibleHeight / Math.min(rect.height || viewportHeight, viewportHeight);

  return visibleRatio >= FOCUS_CARD_VISIBLE_RATIO && rect.top <= viewportHeight * 0.2;
}

function revealFocusCard() {
  if (!focusCardNode) {
    return;
  }

  pulseFocusCard();

  if (isFocusCardProminentlyVisible()) {
    return;
  }

  const rect = focusCardNode.getBoundingClientRect();
  // The site header stays on top of the page: keep the block's first line below it.
  const headerHeight = document.querySelector("[data-site-header]")?.offsetHeight || 0;
  const topTarget =
    window.scrollY +
    rect.top -
    headerHeight -
    Math.max(FOCUS_CARD_TOP_OFFSET, window.innerHeight * 0.03) +
    FOCUS_CARD_EXTRA_SCROLL;
  window.scrollTo({
    top: Math.max(0, topTarget),
    behavior: prefersReducedMotion() ? "auto" : "smooth"
  });
}

function setImageSource(imageNode, src, alt) {
  if (!imageNode) {
    return;
  }

  managedImageLoader?.mount({
    imageNode,
    frameNode: imageNode.parentElement,
    src: src || BOOK_FALLBACK_COVER,
    size: "cover",
    alt,
    fallbackSrc: BOOK_FALLBACK_COVER
  });
}

function getEditionImageUrls(edition) {
  const images = [
    normalizeUrl(edition?.thumbnail),
    ...dedupeStrings(edition?.gellery_imgs).map((value) => normalizeUrl(value))
  ].filter(Boolean);

  return images.length ? Array.from(new Set(images)) : [BOOK_FALLBACK_COVER];
}

function getHeroImageUrl(book) {
  const editions = Array.isArray(book?.editions) ? book.editions : [];
  const firstEdition = editions[0] || {};
  return normalizeUrl(book?.thumbnail) || normalizeUrl(firstEdition.thumbnail) || BOOK_FALLBACK_COVER;
}

function truncateText(value, maxLength) {
  const normalized = normalizeText(value);
  if (!normalized || normalized.length <= maxLength) {
    return normalized;
  }

  return `${normalized.slice(0, Math.max(0, maxLength - 1)).trimEnd()}…`;
}

function summarizeBook(book, edition) {
  const parts = [];
  const series = dedupeStrings(book?.series);

  if (series.length) {
    parts.push(`Thuộc series ${series.join(", ")}.`);
  }

  const editionCaption = getEditionCaption(book, edition);
  if (editionCaption) {
    parts.push(editionCaption);
  }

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

function formatValue(value, suffix = "") {
  const normalized = normalizeText(value);
  return normalized ? `${normalized}${suffix}` : "";
}

function isChauchaubookEdition(edition) {
  return bookFormat.has(edition?.format, "Chauchaubook");
}

function buildEditionSummaryLines(edition) {
  const lines = [];

  const publicationText = publication.formatPublicationDate(edition);
  if (publicationText) {
    lines.push(`Phát hành: ${publicationText}`);
  }

  if (bookFormat.list(edition.format).length) {
    lines.push(`Hình thức: ${bookFormat.text(edition.format)}`);
  }

  if (normalizeText(edition.cover_price)) {
    lines.push(`Giá bìa: ${normalizeText(edition.cover_price)}`);
  }

  if (normalizeText(edition.page_count)) {
    lines.push(`Số trang: ${normalizeText(edition.page_count)} trang`);
  }

  if (normalizeText(edition.print_run)) {
    lines.push(`Số lượng in: ${normalizeText(edition.print_run)} bản`);
  }

  if (normalizeText(edition.copy_numbering)) {
    lines.push(`Đánh số: ${normalizeText(edition.copy_numbering)}`);
  }

  return lines;
}

function buildMetaPanels(book, edition) {
  const issuerValues = dedupeStrings(edition.issuers);
  const publisherValue = normalizeText(edition.publisher);
  const distributionValues = publisherValue
    ? [publisherValue, ...issuerValues]
    : issuerValues;
  const contributors = [
    { role: "Tác giả", people: dedupeStrings(book.authors) },
    { role: "Dịch giả", people: dedupeStrings(edition.translators) },
    { role: "Họa sĩ", people: dedupeStrings(edition.illustrators) },
    { role: "Hiệu đính", people: dedupeStrings(edition.proofreaders) }
  ].filter((group) => group.people.length > 0);

  return {
    distributionValues: dedupeStrings(distributionValues),
    contributors
  };
}

function renderContributorGroups(valueNode, groups) {
  valueNode.classList.add("detail-meta-contributors");

  groups.forEach((group) => {
    const row = document.createElement("div");
    row.className = "detail-meta-contributor-row";

    const role = document.createElement("span");
    role.className = "detail-meta-contributor-role";
    role.textContent = group.role;

    const people = document.createElement("div");
    people.className = "detail-meta-contributor-people";

    group.people.forEach((person) => {
      people.appendChild(createContributorLink(person));
    });

    row.append(role, people);
    valueNode.appendChild(row);
  });
}

function renderPillPanel(node, title, values) {
  if (!node) {
    return;
  }

  node.replaceChildren();

  if (!Array.isArray(values) || !values.length) {
    node.hidden = true;
    return;
  }

  node.hidden = false;

  const label = document.createElement("span");
  label.className = "detail-meta-label";
  label.textContent = title;

  const value = document.createElement("div");
  value.className = "detail-meta-value is-pill-list";

  values.forEach((entry) => value.appendChild(createPill(entry)));

  node.append(label, value);
}

function renderContributorsPanel(node, title, groups) {
  if (!node) {
    return;
  }

  node.replaceChildren();

  if (!Array.isArray(groups) || !groups.length) {
    node.hidden = true;
    return;
  }

  node.hidden = false;

  const label = document.createElement("span");
  label.className = "detail-meta-label";
  label.textContent = title;

  const value = document.createElement("div");
  value.className = "detail-meta-value";
  renderContributorGroups(value, groups);

  node.append(label, value);
}

function renderInfoCard(node, title, lines, formats = []) {
  if (!node) {
    return;
  }

  node.replaceChildren();

  if (!Array.isArray(lines) || !lines.length) {
    node.hidden = true;
    return;
  }

  node.hidden = false;

  const label = document.createElement("span");
  label.className = "detail-meta-label";
  label.textContent = title;
  node.appendChild(label);

  const content = document.createElement("div");
  content.className = "detail-description is-bullet-list";

  const list = document.createElement("ul");
  lines.forEach((line) => {
    const item = document.createElement("li");
    if (line.startsWith("Hình thức:") && formats.length) {
      item.append("Hình thức: ");
      const pills = document.createElement("span");
      pills.className = "detail-meta-value is-pill-list";
      formats.forEach((format) => pills.appendChild(createPill(format)));
      item.appendChild(pills);
    } else {
      item.textContent = line;
    }
    list.appendChild(item);
  });

  content.appendChild(list);
  node.appendChild(content);
}

function renderDescription(edition) {
  if (!editionDescriptionNode) {
    return;
  }

  editionDescriptionNode.replaceChildren();
  const text = normalizeText(edition?.detail);

  if (!text) {
    editionDescriptionNode.hidden = true;
    return;
  }

  editionDescriptionNode.hidden = false;

  const label = document.createElement("span");
  label.className = "detail-meta-label";
  label.textContent = "Quy cách ấn phẩm";
  editionDescriptionNode.appendChild(label);

  const content = document.createElement("div");
  content.className = "detail-description";

  const lines = text.split(/\n+/).map((line) => normalizeText(line)).filter(Boolean);
  const bulletLines = lines.filter((line) => /^[-*]/.test(line));

  if (bulletLines.length === lines.length && bulletLines.length > 1) {
    const list = document.createElement("ul");
    bulletLines.forEach((line) => {
      const item = document.createElement("li");
      item.textContent = line.replace(/^[-*]\s*/, "");
      list.appendChild(item);
    });
    content.appendChild(list);
    editionDescriptionNode.appendChild(content);
    return;
  }

  lines.forEach((line) => {
    const paragraph = document.createElement("p");
    paragraph.textContent = line.replace(/^[-*]\s*/, "");
    content.appendChild(paragraph);
  });

  editionDescriptionNode.appendChild(content);
}

function renderHeroImage(book, edition = null) {
  if (!heroCoverNode) {
    return;
  }

  managedImageLoader?.mount({
    imageNode: heroCoverNode,
    frameNode: heroCoverNode.closest(".detail-cover-stage"),
    src: normalizeUrl(edition?.thumbnail) || getHeroImageUrl(book),
    size: "cover",
    loading: "eager",
    fetchPriority: "high",
    alt: `Bìa sách ${getEditionTitle(book, edition)}`,
    fallbackSrc: BOOK_FALLBACK_COVER
  });
}

function selectEditionImage(edition, index) {
  const images = getEditionImageUrls(edition);
  const boundedIndex = Math.min(index, images.length - 1);
  activeImageIndex = boundedIndex < 0 ? 0 : boundedIndex;

  setImageSource(
    editionCoverNode,
    images[activeImageIndex],
    `Bìa phiên bản ${getEditionTitle(currentBook, edition)}`
  );

  editionGalleryNode?.querySelectorAll(".detail-thumb").forEach((button, buttonIndex) => {
    const isActive = buttonIndex === activeImageIndex;
    button.classList.toggle("is-active", isActive);
    button.setAttribute("aria-pressed", isActive ? "true" : "false");
  });
}

function renderEditionGallery(edition) {
  if (!editionCoverNode || !editionGalleryNode) {
    return;
  }

  const images = getEditionImageUrls(edition);
  selectEditionImage(edition, activeImageIndex);

  editionGalleryNode.replaceChildren();

  images.forEach((image, index) => {
    const button = document.createElement("button");
    button.className = `detail-thumb${index === activeImageIndex ? " is-active" : ""}`;
    button.type = "button";
    button.setAttribute("aria-label", `Xem ảnh ${index + 1}`);
    button.setAttribute("aria-pressed", index === activeImageIndex ? "true" : "false");
    button.addEventListener("click", () => {
      selectEditionImage(edition, index);
    });

    const imageNode = document.createElement("img");
    managedImageLoader?.mount({
      imageNode,
      frameNode: button,
      src: image,
      size: "card",
      alt: "",
      fallbackSrc: BOOK_FALLBACK_COVER
    });

    button.appendChild(imageNode);
    editionGalleryNode.appendChild(button);
  });
}

function renderEditionMeta(book, edition) {
  if (!editionDistributionNode && !editionContributorsNode) {
    return;
  }

  const panels = buildMetaPanels(book, edition);
  renderPillPanel(editionDistributionNode, "Đơn vị phát hành", panels.distributionValues);
  renderContributorsPanel(editionContributorsNode, "Những người thực hiện", panels.contributors);
}

function syncFocusCopyLayout() {
  if (!focusCopyNode) {
    return;
  }

  const topPanels = [editionDistributionNode, editionContributorsNode].filter(Boolean);
  const bottomPanels = [editionSummaryNode, editionDescriptionNode].filter(Boolean);
  const visibleTopPanels = topPanels.filter((node) => !node.hidden);
  const visibleBottomPanels = bottomPanels.filter((node) => !node.hidden);

  topPanels.forEach((node) => {
    node.classList.toggle("detail-panel--span-2", visibleTopPanels.length === 1 && !node.hidden);
  });

  bottomPanels.forEach((node) => {
    node.classList.toggle("detail-panel--span-2", visibleBottomPanels.length === 1 && !node.hidden);
  });
}

// Editions are listed newest first (publication.sortEditions); runs of the same year share one heading.
function editionGroupKey(edition) {
  if (publication.isUpcoming(edition)) {
    return "upcoming";
  }

  return formatValue(publication.getEditionYear(edition)) || "";
}

function groupEditions(editions) {
  const groups = [];
  editions.forEach((edition, index) => {
    const key = editionGroupKey(edition);
    const last = groups[groups.length - 1];
    if (last && last.key === key) {
      last.items.push({ edition, index });
      return;
    }
    groups.push({ key, items: [{ edition, index }] });
  });
  return groups;
}

function createEditionCard(book, edition, index) {
  const article = document.createElement("article");
  article.className = `detail-edition-card${index === activeEditionIndex ? " is-active" : ""}`;
  article.dataset.editionIndex = String(index);

  const button = document.createElement("button");
  button.className = "detail-edition-button";
  button.type = "button";
  button.setAttribute("aria-pressed", index === activeEditionIndex ? "true" : "false");
  button.addEventListener("click", () => {
    preserveEditionViewport(index, () => {
      activeEditionIndex = index;
      activeImageIndex = 0;
      renderActiveEdition();
      renderEditions(book);
    });

    window.requestAnimationFrame(() => {
      revealFocusCard();
    });
  });

  const inner = document.createElement("div");
  inner.className = "detail-edition-card-inner";

  const media = document.createElement("div");
  media.className = "detail-edition-media";

  const image = document.createElement("img");
  image.width = 240;
  image.height = 340;
  managedImageLoader?.mount({
    imageNode: image,
    frameNode: media,
    src: normalizeUrl(edition.thumbnail),
    size: "card",
    alt: "",
    fallbackSrc: BOOK_FALLBACK_COVER
  });

  const content = document.createElement("div");
  content.className = "detail-edition-content";

  const title = document.createElement("h4");
  title.className = "detail-edition-title";
  title.textContent = getEditionTitle(book, edition);

  const subtitle = document.createElement("p");
  subtitle.className = "detail-edition-subtitle";
  subtitle.textContent = [
    getEditionCaption(book, edition),
    dedupeStrings(edition.issuers).join(", ") || normalizeText(edition.publisher) || "Bìa Cứng"
  ].filter(Boolean).join(" • ");

  // Only the format value here ("Bìa mềm"); the "Thông tin phát hành" panel keeps "Hình thức: Bìa mềm".
  const format = document.createElement("p");
  format.className = "detail-edition-format";
  format.textContent = bookFormat.text(edition.format);

  const meta = document.createElement("p");
  meta.className = "detail-edition-meta";
  meta.textContent = [
    formatValue(publication.getEditionYear(edition)),
    normalizeText(edition.cover_price)
  ].filter(Boolean).join(" • ");

  media.appendChild(image);
  content.append(title, subtitle);
  if (publication.isUpcoming(edition)) {
    const badge = document.createElement("span");
    badge.className = "publication-badge";
    badge.textContent = "Sắp phát hành";
    content.appendChild(badge);
  }
  if (format.textContent) {
    content.appendChild(format);
  }
  if (meta.textContent) {
    content.appendChild(meta);
  }
  inner.append(media, content);
  button.appendChild(inner);
  article.appendChild(button);
  return article;
}

// Desktop rows sit two by two (wireframe 02): the "Phiên bản đang xem" block opens under the pair
// of the chosen row, so the pair is never split.
const DESKTOP_ROW_COLUMNS = 2;

function syncShowcaseCaption() {
  const editions = Array.isArray(currentBook?.editions) ? currentBook.editions : [];
  const edition = editions[activeEditionIndex] || editions[0];
  if (!showcaseCaptionNode || !edition) {
    return;
  }

  showcaseCaptionNode.textContent = [getEditionTitle(currentBook, edition), getEditionCaption(currentBook, edition)]
    .filter(Boolean)
    .join(" · ");
}

// The picture goes back into the block (before the facts), or into the given showcase.
function placeFocusMedia(showcase) {
  if (!focusMediaNode) {
    return;
  }

  if (showcase) {
    showcase.append(focusMediaNode, getShowcaseCaption());
    return;
  }

  focusBodyNode?.prepend(focusMediaNode);
}

function renderEditions(book) {
  if (!editionsGridNode || !editionsHeadingNode || !focusCardNode) {
    return;
  }

  const editions = Array.isArray(book.editions) ? book.editions : [];
  const isMobile = usesMobileDetailLayout();
  editionsGridNode.replaceChildren();
  editionsGridNode.dataset.layout = isMobile ? "mobile" : "desktop";
  const hasEditionChoices = editions.length > 1;
  const hasShowcase = hasEditionChoices && !isMobile;

  editionsHeadingNode.textContent = hasEditionChoices ? `${editions.length} Phiên Bản Bìa` : "";
  editionsHeadingNode.hidden = !hasEditionChoices;
  editionsGridNode.classList.toggle("has-choices", hasEditionChoices);
  editionsGridNode.classList.toggle("has-showcase", hasShowcase);
  placeFocusMedia(null);

  if (!hasEditionChoices) {
    editionsGridNode.appendChild(focusCardNode);
    return;
  }

  const list = document.createElement("div");
  list.className = "detail-edition-list";

  groupEditions(editions).forEach((group) => {
    const section = document.createElement("section");
    section.className = `detail-edition-year${group.key === "upcoming" ? " detail-edition-year--upcoming" : ""}`;

    if (group.key) {
      const heading = document.createElement("h3");
      heading.className = "detail-edition-year-title";
      heading.textContent = group.key === "upcoming" ? "Sắp phát hành" : group.key;
      section.appendChild(heading);
    }

    const activePosition = group.items.findIndex(({ index }) => index === activeEditionIndex);
    const focusAfter = activePosition < 0
      ? -1
      : Math.min(group.items.length - 1, activePosition - (activePosition % DESKTOP_ROW_COLUMNS) + DESKTOP_ROW_COLUMNS - 1);
    group.items.forEach(({ edition, index }, position) => {
      section.appendChild(createEditionCard(book, edition, index));
      // Desktop: the block opens right under the pair of the chosen row, inside the list.
      if (!isMobile && position === focusAfter) {
        section.appendChild(focusCardNode);
      }
    });

    list.appendChild(section);
  });

  // Phones: the block, with its picture, stays at the top of the list.
  if (isMobile) {
    editionsGridNode.append(focusCardNode, list);
    return;
  }

  // Computers: the showcase beside the list always shows the chosen edition (the first one until
  // the reader picks another), so the big picture and the block never speak of two editions.
  const showcase = document.createElement("div");
  showcase.className = "detail-edition-showcase";
  placeFocusMedia(showcase);
  syncShowcaseCaption();
  editionsGridNode.append(showcase, list);
}

function renderActiveEdition() {
  const editions = Array.isArray(currentBook?.editions) ? currentBook.editions : [];
  const edition = editions[activeEditionIndex] || editions[0];

  if (!edition || !editionTitleNode || !editionCoverNode) {
    return;
  }

  const editionTitle = getEditionTitle(currentBook, edition);
  const editionCaption = getEditionCaption(currentBook, edition);
  editionTitleNode.textContent = editionTitle;
  syncShowcaseCaption();
  if (editionStatusNode) editionStatusNode.hidden = !publication.isUpcoming(edition);
  if (editionKickerNode) {
    editionKickerNode.textContent = editionCaption
      ? `Phiên bản đang xem · ${editionCaption}`
      : "Phiên bản đang xem";
  }
  const authors = dedupeStrings(currentBook.authors);
  if (titleNode) {
    titleNode.textContent = [editionTitle, authors.join(", ")].filter(Boolean).join(" - ");
  }
  if (originalNode) {
    const titleOriginal = normalizeText(currentBook.title_original);
    originalNode.textContent = titleOriginal && titleOriginal !== editionTitle ? titleOriginal : "";
    setVisibility(originalNode, Boolean(originalNode.textContent));
  }
  document.title = `${editionTitle} | Bìa Cứng`;
  syncSearchInput(currentBook, edition);
  renderHeroImage(currentBook, edition);

  const editionPagePath = getEditionPagePath(currentBook, edition);
  const currentPagePath = `${window.location.pathname}${window.location.search}`;
  if (window.history?.replaceState && currentPagePath !== editionPagePath) {
    window.history.replaceState(null, "", editionPagePath);
  }

  renderEditionGallery(edition);
  renderEditionMeta(currentBook, edition);
  const summaryTitle = isChauchaubookEdition(edition) ? "Thông tin tác phẩm" : "Thông tin phát hành";
  renderInfoCard(editionSummaryNode, summaryTitle, buildEditionSummaryLines(edition), bookFormat.list(edition.format));
  renderDescription(edition);
  syncFocusCopyLayout();
  updateSeoMetadata(currentBook, edition);
}

function getSchemaBookFormat(edition) {
  const value = `${bookFormat.text(edition?.format)} ${normalizeText(edition?.caption)}`;
  if (/bìa cứng|hardcover/i.test(value)) {
    return "https://schema.org/Hardcover";
  }
  if (/bìa mềm|paperback/i.test(value)) {
    return "https://schema.org/Paperback";
  }
  return undefined;
}

function getValidIsbn13(value) {
  const isbn = normalizeText(value).replace(/[-\s]/g, "");
  if (!/^\d{13}$/.test(isbn)) {
    return undefined;
  }

  const weightedSum = isbn
    .slice(0, 12)
    .split("")
    .reduce((sum, digit, index) => sum + Number(digit) * (index % 2 === 0 ? 1 : 3), 0);
  const checkDigit = (10 - (weightedSum % 10)) % 10;
  return checkDigit === Number(isbn[12]) ? isbn : undefined;
}

function updateSeoMetadata(book, edition) {
  const seo = window.BiaCungSEO;
  if (!seo || !book || !edition) {
    return;
  }

  const displayTitle = getEditionTitle(book, edition);
  const authors = dedupeStrings(book.authors);
  const imageUrl = seo.toAbsoluteUrl(normalizeUrl(edition.thumbnail) || getHeroImageUrl(book)) || seo.FALLBACK_IMAGE;
  const pagePath = getEditionPagePath(book, edition);
  const pageUrl = seo.toAbsoluteUrl(pagePath);
  const description = truncateText(
    [
      authors.length ? `${displayTitle} - ${authors.join(", ")}.` : displayTitle,
      summarizeBook(book, edition)
    ].filter(Boolean).join(" "),
    220
  );
  const editionName =
    getEditionCaption(book, edition) || bookFormat.text(edition.format) || "Phiên bản sưu tầm";
  const translators = dedupeStrings(edition.translators);
  const illustrators = dedupeStrings(edition.illustrators);
  const proofreaders = dedupeStrings(edition.proofreaders);
  const seriesNames = dedupeStrings(book.series);
  const publisherName = normalizeText(edition.publisher);
  const keywords = collectBookTags(book).slice(0, 24).join(", ");
  const editions = Array.isArray(book.editions) ? book.editions : [];

  // The static HTML cannot identify the book from the query string. Add these
  // only once the requested edition is known, so crawlers do not see /detail.
  if (!document.querySelector('link[rel="canonical"]')) {
    const canonical = document.createElement("link");
    canonical.rel = "canonical";
    document.head.appendChild(canonical);
  }
  if (!document.querySelector('meta[property="og:url"]')) {
    const ogUrl = document.createElement("meta");
    ogUrl.setAttribute("property", "og:url");
    document.head.appendChild(ogUrl);
  }
  seo.setCanonical(pagePath);
  seo.setMetaByName("description", description);
  seo.setMetaByProperty("og:url", pageUrl);
  seo.setMetaByProperty("og:title", `${displayTitle} | Bìa Cứng`);
  seo.setMetaByProperty("og:description", description);
  seo.setMetaByProperty("og:image", imageUrl);
  seo.setMetaByName("twitter:title", `${displayTitle} | Bìa Cứng`);
  seo.setMetaByName("twitter:description", description);
  seo.setMetaByName("twitter:image", imageUrl);

  seo.setStructuredData("book-structured-data", {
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
            name: displayTitle,
            item: pageUrl
          }
        ]
      },
      {
        "@type": "Book",
        name: displayTitle,
        alternateName: normalizeText(book.title_original) || undefined,
        url: pageUrl,
        mainEntityOfPage: pageUrl,
        image: imageUrl,
        inLanguage: "vi-VN",
        description,
        keywords: keywords || undefined,
        author: authors.map((author) => ({
          "@type": "Person",
          name: author
        })),
        translator: translators.map((name) => ({
          "@type": "Person",
          name
        })),
        illustrator: illustrators.map((name) => ({
          "@type": "Person",
          name
        })),
        editor: proofreaders.map((name) => ({
          "@type": "Person",
          name
        })),
        isPartOf: seriesNames.map((name) => ({
          "@type": "CreativeWorkSeries",
          name
        })),
        bookEdition: editionName,
        bookFormat: getSchemaBookFormat(edition),
        datePublished: publication.publicationDateForSchema(edition) || undefined,
        publisher: publisherName
          ? {
            "@type": "Organization",
            name: publisherName
          }
          : undefined,
        workExample: editions.map((bookEdition, index) => ({
          "@type": "Book",
          "@id": `${seo.toAbsoluteUrl(`/detail?id=${encodeURIComponent(book.id)}`)}#edition-${encodeURIComponent(normalizeText(bookEdition.id) || index + 1)}`,
          name: getEditionTitle(book, bookEdition),
          url: seo.toAbsoluteUrl(getEditionPagePath(book, bookEdition)),
          image: seo.toAbsoluteUrl(normalizeUrl(bookEdition.thumbnail)) || undefined,
          isbn: getValidIsbn13(bookEdition.isbn),
          bookEdition: getEditionCaption(book, bookEdition) || bookFormat.text(bookEdition.format) || undefined,
          bookFormat: getSchemaBookFormat(bookEdition),
          datePublished: publication.publicationDateForSchema(bookEdition) || undefined,
          inLanguage: "vi",
          publisher: normalizeText(bookEdition.publisher)
            ? {
              "@type": "Organization",
              name: normalizeText(bookEdition.publisher)
            }
            : undefined
        }))
      }
    ]
  });
}

function renderBook(book) {
  book = { ...book, editions: publication.sortEditions(book.editions) };
  currentBook = book;
  const editions = Array.isArray(book?.editions) ? book.editions : [];
  let requestedIndex = requestedEditionId
    ? editions.findIndex((edition) => sanitizeEditionId(edition?.id) === requestedEditionId)
    : -1;
  if (requestedIndex < 0 && LEGACY_EDITION_IDS.has(requestedEditionId)) {
    const currentEditionId = LEGACY_EDITION_IDS.get(requestedEditionId);
    requestedIndex = editions.findIndex((edition) => edition?.id === currentEditionId);
  }
  activeEditionIndex = requestedIndex >= 0 ? requestedIndex : 0;
  activeImageIndex = 0;

  const activeEdition = editions[activeEditionIndex] || editions[0];
  const displayTitle = getEditionTitle(book, activeEdition);
  const titleOriginal = normalizeText(book.title_original);
  const authors = dedupeStrings(book.authors);
  const pills = collectBookTags(book);

  document.title = `${displayTitle} | Bìa Cứng`;
  syncSearchInput(book, activeEdition);

  if (titleNode) {
    titleNode.textContent = [displayTitle, authors.join(", ")].filter(Boolean).join(" - ");
  }

  if (originalNode) {
    originalNode.textContent = titleOriginal && titleOriginal !== displayTitle ? titleOriginal : "";
    setVisibility(originalNode, Boolean(originalNode.textContent));
  }

  if (pillsNode) {
    pillsNode.replaceChildren();
    pills.forEach((entry) => {
      pillsNode.appendChild(createPill(entry));
    });
  }

  setPageState("ready");
  renderEditions(book);
  renderActiveEdition();
}

async function main() {
  syncSearchInput({ title: "" });
  setPageState("loading");
  window.BiaCungPageLoader?.handoff("Đang tải chi tiết sách...");

  if (!bookId) {
    window.BiaCungSEO?.setMetaByName("robots", "noindex,follow");
    setPageState("empty");
    window.BiaCungPageLoader?.hide();
    return;
  }

  try {
    const book = await fetchJson(getBookDataUrl(bookId));
    const editions = Array.isArray(book?.editions) ? book.editions : [];

    if (!book || !editions.length) {
      throw new Error("Book data missing editions");
    }

    renderBook(book);
  } catch (error) {
    if (error?.status === 404) {
      window.BiaCungSEO?.setMetaByName("robots", "noindex,follow");
    }
    setPageState("empty");
  } finally {
    window.BiaCungPageLoader?.hide();
  }
}

// Redraw the list only when the layout changes (phone ↔ desktop), not on every resize: phones fire
// resize while the address bar hides, and a redraw there would reload every picture mid-scroll.
function onDetailLayoutChange() {
  if (!currentBook) {
    return;
  }

  preserveEditionViewport(activeEditionIndex, () => {
    renderEditions(currentBook);
  });
}

// Safari before 14 only has addListener.
if (typeof mobileDetailLayoutQuery.addEventListener === "function") {
  mobileDetailLayoutQuery.addEventListener("change", onDetailLayoutChange);
} else if (typeof mobileDetailLayoutQuery.addListener === "function") {
  mobileDetailLayoutQuery.addListener(onDetailLayoutChange);
}

main();
