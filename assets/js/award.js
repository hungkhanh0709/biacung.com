const AWARD_DATASETS = [
  {
    id: "nobel-literature",
    url: "/data/awards/nobel_literature.json",
    shortName: "Nobel",
    kind: "person"
  },
  {
    id: "pulitzer-fiction",
    url: "/data/awards/pulitzer_fiction.json",
    shortName: "Pulitzer",
    kind: "book"
  },
  {
    id: "booker-prize",
    url: "/data/awards/booker_prize.json",
    shortName: "Booker",
    kind: "book"
  },
  {
    id: "prix-goncourt",
    url: "/data/awards/goncourt.json",
    shortName: "Goncourt",
    kind: "book"
  },
  {
    id: "goodreads-choice",
    url: "/data/awards/goodreads_choice.json",
    shortName: "Goodreads Choice Awards",
    kind: "reader-choice"
  }
];

// Nobel, Pulitzer, Booker, Goncourt, Goodreads Choice Awards (wireframes 06, 07).
const AWARD_DISPLAY_ORDER = [0, 1, 2, 3, 4];

const statusNode = document.querySelector("[data-award-status]");
const yearsNode = document.querySelector("[data-award-years]");
// /award/2025/ is one year, told prize by prize; /award/ lists every year, decade by decade.
const pageYear = window.location.pathname.match(/^\/award\/(\d{4})\/?$/)?.[1] || "";
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

function normalizeText(value) {
  return value == null ? "" : String(value).trim();
}

function createElement(tagName, className, textContent) {
  const node = document.createElement(tagName);
  if (className) node.className = className;
  if (textContent) node.textContent = textContent;
  return node;
}

function getSafeAssetUrl(value) {
  const normalized = normalizeText(value).replace(/^\/+/, "");
  return /^assets\/img\/[a-z0-9_./-]+$/i.test(normalized) ? `/${normalized}` : "";
}

function formatAnnouncementDate(value) {
  const match = normalizeText(value).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return "";

  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "UTC"
  }).format(date);
}

function isCollectedAwardYear(entry) {
  if (!entry || typeof entry !== "object" || !Array.isArray(entry.laureates)) return false;
  if (entry.status === "pending") {
    const hasAnnouncementDate = /^\d{4}-\d{2}-\d{2}$/.test(normalizeText(entry.announcement_date));
    const hasEligibilityWindow = /^\d{4}-\d{2}-\d{2}$/.test(normalizeText(entry.eligibility_start))
      && /^\d{4}-\d{2}-\d{2}$/.test(normalizeText(entry.eligibility_end));
    return (hasAnnouncementDate || hasEligibilityWindow)
      && /^https:\/\//.test(normalizeText(entry.schedule_source_url))
      && entry.laureates.length === 0;
  }
  if (entry.status === "not_awarded") {
    return /^\d{4}-\d{2}-\d{2}$/.test(normalizeText(entry.announced_on))
      && /^https:\/\//.test(normalizeText(entry.source_url))
      && Boolean(normalizeText(entry.status_note))
      && entry.laureates.length === 0;
  }
  return /^\d{4}-\d{2}-\d{2}$/.test(normalizeText(entry.announced_on))
    && /^https:\/\//.test(normalizeText(entry.source_url))
    && entry.laureates.length > 0;
}

function addMetaItem(list, label, value) {
  if (!normalizeText(value)) return;
  const wrapper = document.createElement("div");
  wrapper.append(createElement("dt", "", label), createElement("dd", "", normalizeText(value)));
  list.append(wrapper);
}

function renderPortrait(laureate) {
  const figure = createElement("figure", "laureate-portrait");
  const photo = laureate?.photo || {};
  const src = getSafeAssetUrl(photo.src);

  if (src) {
    const image = document.createElement("img");
    // On biacung.com the 480px copy (nav.js); elsewhere, or if that fails, the original file.
    const url = typeof window.BiaCungImageUrl === "function" ? window.BiaCungImageUrl(src) : src;
    if (url !== src) image.addEventListener("error", () => { image.src = src; }, { once: true });
    image.src = url;
    image.alt = normalizeText(photo.alt) || `Chân dung ${normalizeText(laureate.name)}`;
    image.width = 496;
    image.height = 744;
    // The portrait opens the year page: load it at once, first.
    image.fetchPriority = "high";
    image.decoding = "async";
    figure.append(image);
  }

  figure.append(createElement("figcaption", "laureate-credit", photoCredit(photo)));
  return figure;
}

function photoCredit(photo) {
  const credit = `Ảnh: ${normalizeText(photo?.creator) || "không rõ"}`;
  return photo?.license ? `${credit} · ${normalizeText(photo.license)}` : credit;
}

function renderPersonWinner(laureate) {
  const article = createElement("article", "laureate-card");
  article.append(renderPortrait(laureate));

  const content = createElement("div", "laureate-content");
  content.append(createElement("p", "laureate-label", "Người đoạt giải"));

  const heading = createElement("h3", "laureate-title");
  const name = normalizeText(laureate.name);
  const vietnameseName = normalizeText(laureate.name_vi);
  heading.append(name);
  if (vietnameseName && vietnameseName !== name) {
    const localizedName = createElement("span", "laureate-title-local", vietnameseName);
    localizedName.lang = "vi";
    heading.append(localizedName);
  }
  content.append(heading);

  const meta = createElement("dl", "laureate-meta");
  addMetaItem(meta, "Quốc tịch", laureate.country_vi || laureate.country);
  addMetaItem(meta, "Sinh", [laureate.born_year, laureate.born_place].filter(Boolean).join(" · "));
  content.append(meta);

  const quote = createElement("blockquote", "laureate-motivation");
  quote.append(createElement("cite", "", "— Lý do trao giải"));
  quote.append(createElement("p", "", `“${normalizeText(laureate.motivation_vi || laureate.motivation)}”`));
  content.append(quote);


  if (laureate.motivation_vi && laureate.motivation) {
    const original = createElement("div", "laureate-original");
    const originalText = createElement("p", "", `“${normalizeText(laureate.motivation)}”`);
    originalText.lang = "en";
    original.append(originalText);
    content.append(original);
  }

  article.append(content);
  return article;
}

function getInternalBookIds(bookIndex) {
  const entries = Array.isArray(bookIndex) ? bookIndex : [];
  return new Set(entries.flatMap((entry) => {
    const match = normalizeText(entry?.detail).match(/^data\/book\/([a-z0-9-]+)\.json$/);
    return match ? [match[1]] : [];
  }));
}

function getInternalWorkUrl(work, internalBookIds) {
  const workId = normalizeText(work?.id);
  if (/^[a-z0-9-]+$/.test(workId) && internalBookIds.has(workId)) {
    return `/detail?id=${encodeURIComponent(workId)}`;
  }
  return "";
}

// A work the site has: its title links to the book page, with the site's own small cover
// (wireframe 06: no extra label).
const siteCovers = new Map();

function renderWorkTitle(node, work, internalBookIds) {
  const workUrl = getInternalWorkUrl(work, internalBookIds);
  if (!workUrl) {
    node.textContent = normalizeText(work.title);
    return node;
  }

  const link = createElement("a", "award-work-link");
  link.href = workUrl;
  const cover = siteCovers.get(normalizeText(work.id));
  if (cover) {
    const image = document.createElement("img");
    image.className = "award-site-cover";
    image.src = cover;
    image.alt = "";
    image.loading = "lazy";
    image.decoding = "async";
    link.append(image);
  }
  link.append(normalizeText(work.title));
  node.append(link);
  return node;
}

async function loadSiteCovers(works, internalBookIds) {
  const ids = [...new Set(works.map((work) => normalizeText(work?.id)))]
    .filter((id) => /^[a-z0-9-]+$/.test(id) && internalBookIds.has(id) && !siteCovers.has(id));
  await Promise.all(ids.map(async (id) => {
    try {
      const book = await fetchJson(`/data/book/${id}.json`);
      const editions = Array.isArray(book?.editions) ? book.editions : [];
      const src = getSafeAssetUrl(editions.find((edition) => edition?.thumbnail)?.thumbnail || book?.thumbnail);
      if (src) siteCovers.set(id, src);
    } catch (error) {
      // No small cover: the title link stays.
    }
  }));
}

function renderBookCover(work) {
  const figure = createElement("figure", "prize-book-cover");
  const cover = work?.cover || {};
  const src = getSafeAssetUrl(cover.src);

  if (src) {
    const image = document.createElement("img");
    image.src = src;
    image.alt = normalizeText(cover.alt) || `Bìa sách ${normalizeText(work.title)}`;
    image.width = 400;
    image.height = 600;
    image.loading = "lazy";
    figure.append(image);
  }

  return figure;
}

function renderBookWinner(laureate, internalBookIds) {
  const work = laureate?.work || {};
  const article = createElement("article", "prize-book-card");
  const cover = renderBookCover(work);
  // Many older works have no cover in the data: the words then take the whole width.
  if (!cover.querySelector("img")) article.classList.add("has-no-cover");
  article.append(cover);

  const content = createElement("div", "prize-book-content");
  content.append(createElement("p", "laureate-label", "Tác phẩm đoạt giải"));

  content.append(renderWorkTitle(createElement("h3", "prize-book-title"), work, internalBookIds));
  content.append(createElement("p", "prize-book-author", normalizeText(laureate.name)));

  const meta = createElement("dl", "laureate-meta prize-book-meta");
  addMetaItem(meta, "Nhà xuất bản", work.publisher);
  addMetaItem(meta, "Xuất bản", work.published_year);
  addMetaItem(meta, "Giá trị giải", laureate.prize_amount);
  content.append(meta);

  const citation = normalizeText(laureate.citation_vi || laureate.citation);
  if (citation) {
    const quote = createElement("blockquote", "laureate-motivation prize-book-citation");
    if (laureate.citation_vi && laureate.citation) {
      quote.append(createElement("cite", "", "— Nhận định của hội đồng"));
    }
    quote.append(createElement("p", "", citation));
    content.append(quote);
  }

  article.append(content);
  return article;
}

function renderReaderChoiceWinner(laureate, internalBookIds) {
  const work = laureate?.work || {};
  const article = createElement("article", "reader-choice-card");
  const figure = createElement("figure", "reader-choice-cover");
  const cover = work?.cover || {};
  const src = getSafeAssetUrl(cover.src);

  if (src) {
    const image = document.createElement("img");
    image.src = src;
    image.alt = normalizeText(cover.alt) || `Bìa sách ${normalizeText(work.title)}`;
    image.width = 320;
    image.height = 480;
    image.loading = "lazy";
    figure.append(image);
  }

  const content = createElement("div", "reader-choice-content");
  content.append(createElement(
    "p",
    "reader-choice-category",
    normalizeText(laureate.category_name_vi || laureate.category_name)
  ));

  content.append(
    renderWorkTitle(createElement("h4", "reader-choice-title"), work, internalBookIds),
    createElement("p", "reader-choice-author", normalizeText(laureate.name))
  );

  if (Number.isInteger(laureate.vote_count) && laureate.vote_count > 0) {
    const votes = new Intl.NumberFormat("vi-VN").format(laureate.vote_count);
    content.append(createElement("p", "reader-choice-votes", `${votes} lượt bình chọn`));
  }

  article.append(figure, content);
  return article;
}

function renderPendingAward(year) {
  const announced = formatAnnouncementDate(year.announcement_date);
  const showsEligibilityWindow = !announced && normalizeText(year.eligibility_start) && normalizeText(year.eligibility_end);
  const article = createElement("article", "award-pending");
  if (showsEligibilityWindow) article.classList.add("award-pending--eligibility");
  article.append(createElement(
    "p",
    "award-pending-label",
    showsEligibilityWindow ? "Đang chờ lịch bình chọn" : "Chưa công bố"
  ));

  const heading = createElement("h3", "award-pending-title");
  if (showsEligibilityWindow) {
    const eligibilityStart = formatAnnouncementDate(year.eligibility_start);
    const eligibilityEnd = formatAnnouncementDate(year.eligibility_end);
    heading.append("Sách đủ điều kiện từ ");
    const startTime = createElement("time", "", eligibilityStart || "đang cập nhật");
    if (normalizeText(year.eligibility_start)) startTime.dateTime = year.eligibility_start;
    const endTime = createElement("time", "", eligibilityEnd || "đang cập nhật");
    if (normalizeText(year.eligibility_end)) endTime.dateTime = year.eligibility_end;
    heading.append(startTime, " đến ", endTime);
  } else {
    heading.append("Chờ công bố vào ngày ");
    const time = createElement("time", "", announced || "đang cập nhật");
    if (normalizeText(year.announcement_date)) time.dateTime = year.announcement_date;
    heading.append(time);
  }
  article.append(heading);

  const note = createElement(
    "p",
    "award-pending-note",
    normalizeText(year.status_note) || "Bìa Cứng sẽ cập nhật kết quả ngay sau thông báo chính thức."
  );
  article.append(note);

  return article;
}

function renderNotAwarded(year) {
  const article = createElement("article", "award-pending award-not-awarded");
  article.append(
    createElement("p", "award-pending-label", "Kết quả chính thức"),
    createElement("h3", "award-pending-title", "Không trao giải"),
    createElement("p", "award-pending-note", normalizeText(year.status_note))
  );
  return article;
}

function renderAwardGroup(dataset, payload, yearKey, internalBookIds) {
  const year = payload?.laureates_by_year?.[yearKey] || {};
  const laureates = Array.isArray(year.laureates) ? year.laureates : [];
  const isPending = year.status === "pending";
  const isNotAwarded = year.status === "not_awarded";
  const hasEligibilityWindow = normalizeText(year.eligibility_start) && normalizeText(year.eligibility_end);
  if (!isPending && !isNotAwarded && !laureates.length) throw new Error(`${dataset.shortName} không có dữ liệu năm ${yearKey}`);

  const section = createElement("section", "award-group");
  if (dataset.kind === "reader-choice") section.classList.add("award-group--reader-choice");
  section.id = `${dataset.id}-${yearKey}`;
  section.setAttribute("aria-labelledby", `${dataset.id}-${yearKey}-title`);

  const header = createElement("header", "award-group-header");
  const name = createElement("h2", "award-name");
  name.id = `${dataset.id}-${yearKey}-title`;
  name.textContent = dataset.shortName;
  header.append(name);

  const announced = formatAnnouncementDate(isPending ? year.announcement_date : year.announced_on);
  const detailText = isPending && !announced && hasEligibilityWindow
    ? "Lịch bình chọn đang cập nhật"
    : isPending
    ? (announced ? `Dự kiến ${announced}` : "Đang chờ lịch công bố")
    : (announced ? `Công bố ${announced}` : "Đã công bố");
  const detail = createElement("p", "award-group-date", detailText);
  header.append(detail);

  const entries = createElement(
    "div",
    dataset.kind === "reader-choice" ? "award-entries reader-choice-grid" : "award-entries"
  );
  if (isPending) {
    entries.append(renderPendingAward(year));
  } else if (isNotAwarded) {
    entries.append(renderNotAwarded(year));
  } else {
    entries.append(...laureates.map((laureate) => (
      dataset.kind === "person"
        ? renderPersonWinner(laureate)
        : dataset.kind === "reader-choice"
          ? renderReaderChoiceWinner(laureate, internalBookIds)
          : renderBookWinner(laureate, internalBookIds)
    )));
  }
  section.append(header, entries);
  return section;
}

// Wireframe 07: Nobel as one large block; the prizes for one book (Pulitzer, Booker, Goncourt) side by
// side as tiles; Goodreads Choice Awards after them with every category. Phones stack them all.
function renderAwardYearContent(yearKey, payloads, internalBookIds) {
  const groups = createElement("div", "award-groups");
  let tiles = null;
  AWARD_DISPLAY_ORDER.forEach((index) => {
    if (!isCollectedAwardYear(payloads[index]?.laureates_by_year?.[yearKey])) return;
    const dataset = AWARD_DATASETS[index];
    const section = renderAwardGroup(dataset, payloads[index], yearKey, internalBookIds);
    if (dataset.kind !== "book") {
      tiles = null;
      groups.append(section);
      return;
    }
    if (!tiles) {
      tiles = createElement("div", "award-tiles");
      groups.append(tiles);
    }
    section.classList.add("award-group--tile");
    tiles.append(section);
  });
  return groups;
}

function getPublishedYears(payloads) {
  const years = new Set();
  payloads.forEach((payload) => {
    Object.entries(payload?.laureates_by_year || {}).forEach(([yearKey, entry]) => {
      if (isCollectedAwardYear(entry)) years.add(yearKey);
    });
  });
  return [...years].sort((a, b) => Number(b) - Number(a));
}

function groupYearsByDecade(yearKeys) {
  const groups = new Map();
  yearKeys.forEach((yearKey) => {
    const decade = Math.floor(Number(yearKey) / 10) * 10;
    if (!groups.has(decade)) groups.set(decade, []);
    groups.get(decade).push(yearKey);
  });
  return groups;
}

function getYearEntry(payload, yearKey) {
  const entry = payload?.laureates_by_year?.[yearKey];
  return isCollectedAwardYear(entry) ? entry : null;
}

// ---------- /award/: every year as a row of small cards (wireframe 06) ----------

function renderCardPicture(dataset, entry, yearKey) {
  const laureate = entry.laureates[0];
  const asset = dataset.kind === "person" ? laureate?.photo : laureate?.work?.cover;
  const src = getSafeAssetUrl(asset?.src);
  // The picture opens the prize on the year page; the year heading is the link for keyboards.
  const link = createElement("a", "award-card-picture pic-box");
  link.href = `/award/${yearKey}/#${dataset.id}-${yearKey}`;
  link.tabIndex = -1;
  link.setAttribute("aria-hidden", "true");
  if (src) {
    const image = document.createElement("img");
    image.src = src;
    image.alt = "";
    image.width = dataset.kind === "person" ? 496 : 400;
    image.height = dataset.kind === "person" ? 744 : 600;
    image.loading = "lazy";
    image.decoding = "async";
    link.append(image);
  } else {
    link.classList.add("is-blank");
  }
  return link;
}

function renderAwardCard(dataset, entry, yearKey, internalBookIds) {
  const card = createElement("li", "award-card");
  const laureates = entry.laureates;
  const names = laureates.map((laureate) => normalizeText(laureate.name)).filter(Boolean).join(", ");
  const body = createElement("div", "award-card-body");
  body.append(createElement("p", "award-card-prize", dataset.shortName));

  if (entry.status === "pending") {
    const waitsForSchedule = !normalizeText(entry.announcement_date)
      && normalizeText(entry.eligibility_start) && normalizeText(entry.eligibility_end);
    body.append(createElement("p", "award-card-label", waitsForSchedule ? "Đang chờ lịch bình chọn" : "Chưa công bố"));
  } else if (entry.status === "not_awarded") {
    body.append(createElement("p", "award-card-label", "Không trao giải"));
  } else if (dataset.kind === "person") {
    body.append(
      createElement("p", "award-card-label award-card-label--kind", "Người đoạt giải"),
      createElement("p", "award-card-name", names)
    );
  } else {
    // Goodreads names one winner a category: the card shows the first; the year page shows all.
    const shown = dataset.kind === "reader-choice" ? laureates.slice(0, 1) : laureates;
    const title = createElement("p", "award-card-name");
    shown.forEach((laureate, index) => {
      if (index) title.append(", ");
      renderWorkTitle(title, laureate.work || {}, internalBookIds);
    });
    body.append(
      createElement("p", "award-card-label award-card-label--kind", "Tác phẩm đoạt giải"),
      title,
      createElement("p", "award-card-author", shown.map((laureate) => normalizeText(laureate.name)).filter(Boolean).join(", "))
    );
  }

  const photo = dataset.kind === "person" ? laureates[0]?.photo : null;
  if (photo && getSafeAssetUrl(photo.src)) {
    body.append(createElement("p", "award-card-credit", photoCredit(photo)));
  }

  card.append(laureates.length ? renderCardPicture(dataset, entry, yearKey) : renderCardBlank(), body);
  return card;
}

// A prize still to be announced, or not given: an empty place with a dashed edge.
function renderCardBlank() {
  const blank = createElement("span", "award-card-picture pic-box is-waiting");
  blank.setAttribute("aria-hidden", "true");
  return blank;
}

function renderAwardRow(yearKey, payloads, internalBookIds) {
  const row = createElement("article", "award-row");
  row.id = `year-${yearKey}`;
  row.setAttribute("aria-labelledby", `year-${yearKey}-title`);
  const heading = createElement("h3", "award-row-title");
  heading.id = `year-${yearKey}-title`;
  const link = createElement("a", "", yearKey);
  link.href = `/award/${yearKey}/`;
  heading.append(link);

  const cards = createElement("ol", "award-cards");
  AWARD_DISPLAY_ORDER.forEach((index) => {
    const entry = getYearEntry(payloads[index], yearKey);
    if (entry) cards.append(renderAwardCard(AWARD_DATASETS[index], entry, yearKey, internalBookIds));
  });
  // A year takes as many columns as it has prizes, so years with one prize sit side by side.
  const count = Math.max(1, cards.children.length);
  row.style.setProperty("--cards", String(count));
  row.style.setProperty("--cards-narrow", String(Math.min(count, 3)));
  row.append(heading, cards);
  return row;
}

function renderDecade(decade, yearKeys, payloads, internalBookIds) {
  const section = createElement("section", "award-decade");
  section.id = `decade-${decade}`;
  section.dataset.axisLabel = `${decade}s`;
  section.setAttribute("aria-labelledby", `decade-${decade}-title`);
  const title = createElement("h2", "award-decade-title", `${decade}s`);
  title.id = `decade-${decade}-title`;
  section.append(title, ...yearKeys.map((yearKey) => renderAwardRow(yearKey, payloads, internalBookIds)));
  return section;
}

// ---------- The sticky axis: decades on /award/, prizes on a year page ----------
// Left column on a computer, a strip under the header on a phone. It lights the part being read.
function renderAxis(sections) {
  if (!sections.length || !yearsNode.parentElement) return;
  const axis = createElement("ol", "award-axis");
  // Tiles share a row: the one clicked stays lit while its row is the one being read.
  let chosen = -1;
  const links = sections.map((section, index) => {
    const item = createElement("li");
    const link = createElement("a", "award-axis-link", section.dataset.axisLabel);
    link.href = `#${section.id}`;
    link.addEventListener("click", (event) => {
      event.preventDefault();
      chosen = index;
      section.scrollIntoView({ block: "start", behavior: reduceMotion.matches ? "auto" : "smooth" });
      history.replaceState(null, "", `#${section.id}`);
      request();
    });
    item.append(link);
    axis.append(item);
    return link;
  });
  yearsNode.parentElement.classList.add("has-axis");
  yearsNode.before(axis);

  let ticking = false;
  let lit = -1;
  const update = () => {
    ticking = false;
    const line = window.innerHeight * 0.3;
    const tops = sections.map((section) => section.getBoundingClientRect().top);
    // The last row that has reached the reading line; in a row, its first part.
    let current = 0;
    tops.forEach((top, index) => {
      if (top <= line && (index === 0 || Math.abs(top - tops[current]) > 2)) current = index;
    });
    if (chosen >= 0 && Math.abs(tops[chosen] - tops[current]) <= 2) current = chosen;
    if (current === lit) return;
    lit = current;
    links.forEach((link, index) => {
      const on = index === current;
      if (on) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
      // Phones: keep the lit item in view inside the sideways strip.
      if (on && axis.scrollWidth > axis.clientWidth) {
        axis.scrollTo({ left: link.offsetLeft - (axis.clientWidth - link.offsetWidth) / 2 });
      }
    });
  };
  const request = () => {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(update);
  };
  window.addEventListener("scroll", request, { passive: true });
  window.addEventListener("resize", request);
  update();
}

// The page was drawn after load: go to the part the address names (#decade-1990, #booker-prize-2025).
function scrollToHash() {
  const target = window.location.hash ? document.getElementById(decodeURIComponent(window.location.hash.slice(1))) : null;
  target?.scrollIntoView({ block: "start" });
}

async function fetchJson(url) {
  const response = await fetch(url, { cache: "no-cache" });
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
  return response.json();
}

async function loadAwards() {
  // Old links to one year on the overview (/award/#year-2025) open that year's page.
  const hashYear = window.location.hash.match(/^#year-(\d{4})$/)?.[1];
  if (!pageYear && hashYear) {
    window.location.replace(`/award/${hashYear}/`);
    return;
  }

  try {
    const [payloads, bookIndex] = await Promise.all([
      Promise.all(AWARD_DATASETS.map((dataset) => fetchJson(dataset.url))),
      fetchJson("/data/book.json")
    ]);
    const internalBookIds = getInternalBookIds(bookIndex);
    const publishedYears = getPublishedYears(payloads);
    if (!publishedYears.length) throw new Error("Không có năm nào đủ dữ liệu giải thưởng");
    const shownYears = pageYear ? [pageYear] : publishedYears;
    if (pageYear && !publishedYears.includes(pageYear)) throw new Error(`Không có dữ liệu năm ${pageYear}`);

    const works = shownYears.flatMap((yearKey) => payloads.flatMap((payload) => (
      getYearEntry(payload, yearKey)?.laureates || []
    ).map((laureate) => laureate.work).filter(Boolean)));
    await loadSiteCovers(works, internalBookIds);

    let sections;
    if (pageYear) {
      const groups = renderAwardYearContent(pageYear, payloads, internalBookIds);
      sections = [...groups.querySelectorAll(".award-group")];
      sections.forEach((section) => {
        section.dataset.axisLabel = section.querySelector(".award-name")?.textContent || "";
      });
      yearsNode.replaceChildren(groups);
    } else {
      sections = [...groupYearsByDecade(publishedYears)].map(([decade, yearKeys]) => (
        renderDecade(decade, yearKeys, payloads, internalBookIds)
      ));
      yearsNode.replaceChildren(...sections);
    }

    yearsNode.hidden = false;
    statusNode.hidden = true;
    renderAxis(sections);
    scrollToHash();
  } catch (error) {
    statusNode.className = "award-data-error";
    statusNode.textContent = "Chưa thể tải đầy đủ hồ sơ giải thưởng. Vui lòng thử tải lại trang.";
    console.error("Award data error:", error);
  }
}

if (statusNode && yearsNode) {
  loadAwards();
}
