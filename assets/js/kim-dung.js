/* Kim Dung scroll story.
   One painted stage stays fixed while the chapters' words scroll over it like any page.
   The scroll picks the chapter; the change of painting, portrait and timeline then plays
   in time, so the stage is always at rest in one clear state (see "how the live story moves"). */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
  const lerp = (a, b, k) => a + (b - a) * k;
  const root = document.documentElement;
  const live = root.classList.contains("live");
  // Reduced motion: states still change (painting, year, order), but nothing travels or glides.
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const IMG = "/assets/img/kim-dung/";

  /* ---------- data */
  // Story year, written year, first character of the title. "vague" = the book gives no clear year.
  const NOVELS = [
    { id: "viet-nu", name: "Việt nữ kiếm", y: -480, w: 1970, han: "越" },
    { id: "thien-long", name: "Thiên long bát bộ", y: 1092, w: 1963, han: "天" },
    { id: "xa-dieu", name: "Anh hùng xạ điêu", y: 1199, w: 1957, han: "射" },
    { id: "than-dieu", name: "Thần điêu hiệp lữ", y: 1236, w: 1959, han: "神" },
    { id: "y-thien", name: "Ỷ thiên đồ long ký", y: 1336, w: 1961, han: "倚" },
    { id: "hiep-khach", name: "Hiệp khách hành", y: 1480, w: 1965, han: "俠", vague: true },
    { id: "tieu-ngao", name: "Tiếu ngạo giang hồ", y: 1590, w: 1967, han: "笑", vague: true },
    { id: "bich-huyet", name: "Bích huyết kiếm", y: 1628, w: 1956, han: "碧" },
    { id: "loc-dinh", name: "Lộc đỉnh ký", y: 1668, w: 1969, han: "鹿" },
    { id: "uyen-uong", name: "Uyên ương đao", y: 1700, w: 1961, han: "鴛", vague: true },
    { id: "lien-thanh", name: "Liên thành quyết", y: 1710, w: 1963, han: "連", vague: true },
    { id: "bach-ma", name: "Bạch mã khiếu tây phong", y: 1720, w: 1961, han: "白", vague: true },
    { id: "thu-kiem", name: "Thư kiếm ân cừu lục", y: 1757, w: 1955, han: "書" },
    { id: "phi-ho", name: "Phi hồ ngoại truyện", y: 1765, w: 1960, han: "飛" },
    { id: "tuyet-son", name: "Tuyết sơn phi hồ", y: 1780, w: 1959, han: "雪" },
  ];
  // Links between books. dash = only in one edition, or a reader's inference.
  const THREADS = {
    "viet-nu": { path: ["viet-nu", "xa-dieu"] },
    "tam-bo": { path: ["xa-dieu", "than-dieu", "y-thien"] },
    "doan-thi": { path: ["thien-long", "xa-dieu"] },
    "cai-bang": { path: ["thien-long", "xa-dieu", "than-dieu", "y-thien", "loc-dinh"] },
    "doc-co": { path: ["than-dieu", "tieu-ngao", "loc-dinh"] },
    "minh-mat": { path: ["bich-huyet", "loc-dinh"] },
    "ho-phi": { path: ["thu-kiem", "phi-ho", "tuyet-son"] },
    "lien-thanh": { path: ["lien-thanh", "loc-dinh"], dash: true },
    "tieu-dao": { path: ["thien-long", "tieu-ngao"], dash: true },
    "minh-giao": { path: ["y-thien", "tieu-ngao"], dash: true },
  };
  // Where the subject sits across the wide painting (0 left, 1 right).
  const FOCUS = { "viet-nu": 0.6, "thien-long": 0.62, "hoa-son": 0.58, "xa-dieu": 0.62, "than-dieu": 0.68, "y-thien": 0.66, "hiep-khach": 0.62, "tieu-ngao": 0.72, "bich-huyet": 0.66, "loc-dinh": 0.6, "bach-ma": 0.68, "tuyet-son": 0.62 };
  // The five masters of Hoa Son, named by the five directions. [grid area, Han, Vietnamese]
  const FIVE = [["e", "東邪", "Đông Tà"], ["w", "西毒", "Tây Độc"], ["s", "南帝", "Nam Đế"], ["n", "北丐", "Bắc Cái"], ["c", "中神通", "Trung Thần Thông"]];

  const chaps = $$("main [data-stop]");
  const after = $(".after");

  /* ---------- character decks: swipe sideways like a handscroll, or use the arrows. The red mark
     on the track is the part of the row in view; a hidden line tells screen readers who is shown. */
  $$(".deck").forEach((deck) => {
    const list = $(".roster", deck), nav = $(".deck-nav", deck), count = $(".count", deck);
    const prev = $(".prev", nav), next = $(".next", nav), mark = $(".track i", nav);
    const cards = $$(".card", list);
    nav.hidden = false;
    // Sizes change only with the window: s is one figure plus its gap, vis how many whole figures
    // fit between the faded ends of the row.
    let s = 1, vis = 1, said = "", endPad = "";
    const measure = () => {
      const pad = parseFloat(getComputedStyle(list).paddingLeft) || 0;
      s = cards[1] ? cards[1].offsetLeft - cards[0].offsetLeft : list.clientWidth;
      const gap = s - cards[0].offsetWidth;
      vis = Math.max(1, Math.floor((list.clientWidth - 2 * pad + gap) / s));
      // End padding wide enough for the last view to stop flush at the start, like every other view.
      const end = `${Math.max(pad, list.clientWidth - pad - vis * s + gap).toFixed(0)}px`;
      if (end !== endPad) list.style.setProperty("--end", endPad = end);
      mark.style.setProperty("--w", (list.clientWidth / list.scrollWidth).toFixed(4));
    };
    // On each scroll frame: read the position, then write only a transform and the buttons.
    const sync = () => {
      const left = list.scrollLeft, full = list.scrollWidth, width = list.clientWidth;
      mark.style.setProperty("--x", (left / full).toFixed(4));
      const atStart = left <= 2, atEnd = left >= full - width - 2;
      // A focused arrow that runs out of figures hands the keyboard focus to the other one first.
      if (atStart && !atEnd && document.activeElement === prev) next.focus();
      if (atEnd && !atStart && document.activeElement === next) prev.focus();
      prev.disabled = atStart;
      next.disabled = atEnd;
      const n = cards.length, k = Math.min(n - 1, Math.max(0, Math.round(left / s)));
      const j = Math.min(n - 1, k + vis - 1);
      const text = j > k ? `Người ${k + 1} đến ${j + 1}, trong số ${n}` : `Người ${k + 1}, trong số ${n}`;
      if (text !== said) count.textContent = said = text;
    };
    // An arrow turns a whole view: four new faces on a wide screen, one on a phone.
    const move = (d) => list.scrollBy({ left: d * vis * s, behavior: reduce.matches ? "auto" : "smooth" });
    prev.addEventListener("click", () => move(-1));
    next.addEventListener("click", () => move(1));
    let queued = false, resized = false;
    const later = () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => { queued = false; if (resized) { resized = false; measure(); } sync(); });
    };
    list.addEventListener("scroll", later, { passive: true });
    if ("ResizeObserver" in window) new ResizeObserver(() => { resized = true; later(); }).observe(list);
    else addEventListener("resize", () => { resized = true; later(); });
    measure();
    sync();
  });

  /* ---------- table of contents (works with or without the live story) */
  const toc = $(".toc"), tocList = $("ol", toc);
  chaps.forEach((c) => {
    const li = document.createElement("li"), a = document.createElement("a");
    a.href = `#${c.id}`;
    const yr = c.dataset.yearText || (c.dataset.year === "sheath" ? "" : yearText(+c.dataset.year));
    a.innerHTML = `<span></span><b></b>`;
    a.firstChild.textContent = c.dataset.hero ? "" : yr; a.lastChild.textContent = c.dataset.toc;
    if (c.dataset.hero || c.dataset.sub) li.className = "sub";
    li.append(a); tocList.append(li);
  });
  [["bat-dau", "Nhập môn từ bộ nào"], ["cau-doi", "Câu đối mười bốn chữ"]].forEach(([id, label]) => {
    const li = document.createElement("li"), a = document.createElement("a");
    a.href = `#${id}`; a.innerHTML = "<span></span><b></b>"; a.lastChild.textContent = label;
    li.append(a); tocList.append(li);
  });
  $(".toc-open").addEventListener("click", () => toc.showModal());
  $(".toc-close").addEventListener("click", () => toc.close());
  toc.addEventListener("click", (e) => {
    if (e.target === toc) { toc.close(); return; }
    const a = e.target.closest("a"); if (!a) return;
    e.preventDefault(); toc.close(); go(a.hash.slice(1));
  });

  // Jump to a chapter and hand focus to its heading.
  function go(id, smoothScroll = true) {
    const el = document.getElementById(id); if (!el) return;
    // In the live story a chapter is read from its first words, just under the menu bar.
    const top = live && el.matches("[data-stop]") ? readingTop(el) : el.getBoundingClientRect().top + scrollY;
    scrollTo({ top, behavior: smoothScroll && live && !reduce.matches ? "smooth" : "auto" });
    history.replaceState(null, "", `#${id}`);
    const h = $("h1, h2", el); if (h) h.focus({ preventScroll: true });
  }
  document.addEventListener("click", (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (e.defaultPrevented || !a || a.closest(".toc") || a.classList.contains("skip")) return;
    if (!document.getElementById(a.hash.slice(1))) return;
    e.preventDefault(); go(a.hash.slice(1));
  });

  /* ---------- back to the top (works with or without the live story) */
  const toTop = $(".to-top");
  function syncTop() {
    // In the live story the timeline owns the bottom edge, so the button waits for the plain sections.
    const on = live ? root.classList.contains("done") : scrollY > innerHeight * 1.5;
    toTop.classList.toggle("on", on);
  }
  addEventListener("scroll", syncTop, { passive: true });
  syncTop();
  // Footer: current year, and keep the button clear of the footer band.
  const foot = $(".footer");
  $$("[data-current-year]").forEach((n) => { n.textContent = String(new Date().getFullYear()); });
  if (foot) {
    new IntersectionObserver(([e]) => {
      toTop.style.setProperty("--foot", `${foot.offsetHeight}px`);
      toTop.classList.toggle("lift", e.isIntersecting);
    }).observe(foot);
  }
  toTop.addEventListener("click", (e) => {
    e.preventDefault();
    scrollTo({ top: 0, behavior: reduce.matches ? "auto" : "smooth" });
    history.replaceState(null, "", location.pathname);
    $("h1").focus({ preventScroll: true });
  });

  function yearText(y) { return y < 0 ? `${-y} TCN` : `${y}`; }

  if (!live) return;

  /* ---------- how the live story moves
     The words scroll with the finger like any page; nothing is pinned. The stage behind them
     (painting, portrait, sword, rail) changes when a chapter reaches the reading line, and
     plays that change in time, so a fast fling and a slow drag end in the same calm state.
     Only the slow camera push follows the scroll itself, and it follows softly. */
  const LINE = 0.55, LINE_BACK = 0.6; // a chapter starts when its top passes 55% of the screen (60% on the way back)
  // A chapter's second beat starts when its beat words pass a line (and ends below a lower one):
  // a figure on plain paper steps back as soon as the words are well into view; the order chapter
  // re-sorts its timeline when its second paragraph reaches the middle, where it is being read.
  const BEAT_FIGURE = [0.78, 0.86], BEAT_ORDER = [0.5, 0.56];
  const ease = (x) => 1 - (1 - clamp(x)) ** 4;
  const easeInOut = (x) => { x = clamp(x); return x < 0.5 ? 8 * x ** 4 : 1 - 8 * (1 - x) ** 4; };

  /* ---------- per-chapter values */
  const C = chaps.map((c) => {
    const d = c.dataset, copy = c.firstElementChild;
    const paras = copy ? [...copy.querySelectorAll(":scope > p:not(.book)")] : [];
    return {
      el: c, id: c.id, copy,
      scene: d.scene, weapon: d.weapon,
      year: d.year === "sheath" ? null : +d.year,
      to: d.to ? +d.to : null,
      yearText: d.yearText || "",
      when: d.when || "", novel: d.novel || "",
      mode: d.mode || "",
      threads: d.threads === "all" ? Object.keys(THREADS) : (d.threads || "").split(/\s+/).filter(Boolean),
      labels: d.labels || "",
      hero: d.hero || "", han: d.han || "",
      dim: d.dim ? +d.dim : 1,
      // A second beat. On a character or a weapon it comes with the first words: the figure steps
      // back for them where they share its space (phone layout). On the order chapter, the second paragraph.
      beatEl: d.hero || d.weapon ? copy : d.mode === "order" ? paras[1] || null : null,
      beatAt: d.mode === "order" ? BEAT_ORDER : BEAT_FIGURE,
    };
  });
  // Chapters that share a painting keep one slow camera move across them.
  const runStart = C.map((c, i) => i);
  C.forEach((c, i) => { if (i && C[i - 1].scene === c.scene) runStart[i] = runStart[i - 1]; });

  /* ---------- measure, against a steady screen height */
  // innerHeight grows and shrinks while a phone's address bar slides away; 100svh does not.
  // Positions are read against it, so nothing jumps when the bar moves.
  function probe(h) {
    const d = document.createElement("div");
    d.style.cssText = `position:fixed;left:0;top:0;width:0;height:${h};visibility:hidden;pointer-events:none`;
    document.body.append(d);
    return d;
  }
  const svhProbe = probe("100svh"), lvhProbe = probe("100lvh");
  const bar = $(".bar");
  let vw = 0, vh = 0, big = 0, tall = false, marks = [], afterTop = 0, hudH = 0;
  function measure() {
    vw = root.clientWidth;
    vh = svhProbe.offsetHeight || innerHeight;
    big = Math.max(vh, lvhProbe.offsetHeight || innerHeight);
    tall = vw / vh < 0.8;
    const y0 = scrollY, top = (el) => el.getBoundingClientRect().top + y0;
    marks = C.map((c) => ({ top: top(c.el), words: top(c.copy || c.el), beat: c.beatEl ? top(c.beatEl) : null }));
    afterTop = top(after);
    hudH = document.getElementById("hud").offsetHeight;
  }
  // Where a chapter is read from: its first words just under the menu bar.
  function readingTop(el) {
    const k = chaps.indexOf(el);
    if (k <= 0 || !marks[k]) return 0;
    return Math.max(0, marks[k].words - bar.offsetHeight - 16);
  }

  /* ---------- stage: one painting per scene, three layers each */
  const stage = $("#stage"), labels = $(".labels", stage);
  // Peak names sit above the paper wash behind the words, so they live outside the stage.
  document.body.append(labels);
  // Show or hide a stage piece. It stays rendered while it fades out, then is set aside.
  function setOn(el, on, fadeOut) {
    clearTimeout(el._off);
    if (on) {
      if (!el.classList.contains("on")) getComputedStyle(el).opacity; // start the fade from where it is
      el.classList.add("vis", "on");
      return;
    }
    if (!el.classList.contains("vis")) return;
    el.classList.remove("on");
    el._off = setTimeout(() => el.classList.remove("vis"), fadeOut);
  }
  const scenes = {};
  function scene(id) {
    if (!id || id === "none") return null;
    if (scenes[id]) return scenes[id];
    const el = document.createElement("div");
    el.className = "sc";
    const art = document.createElement("div");
    art.className = "art";
    el.append(art);
    stage.append(el);
    return (scenes[id] = { id, el, art, layers: [], loaded: "", ready: Promise.resolve() });
  }
  function loadScene(s) {
    const shape = tall ? "p" : "l";
    if (!s || s.loaded === shape) return;
    s.loaded = shape;
    s.art.replaceChildren();
    s.layers = ["bg", "mid", "fg"].map((k) => {
      const img = new Image();
      img.decoding = "async"; img.alt = "";
      img.src = `${IMG}${s.id}-${k}-${shape}.webp`;
      s.art.append(img);
      return img;
    });
    // Decode before the painting is shown, so it fades in whole instead of arriving in pieces.
    s.ready = Promise.all(s.layers.map((img) => img.decode().catch(() => {})));
    layoutScene(s);
  }
  function layoutScene(s) {
    const [w, h] = tall ? [900, 1900] : [1800, 1160];
    // Cover the tallest the screen can get (address bar hidden), so the painting never rescales.
    const k = Math.max(vw / w, (big * 1.06) / h);
    s.w = w * k; s.h = h * k;
    // On wide screens the art is cropped at the sides: slide it toward the subject.
    s.shift = tall ? 0 : clamp((0.5 - (FOCUS[s.id] || 0.5)) * s.w, (vw - s.w) / 2, (s.w - vw) / 2);
    Object.assign(s.art.style, { width: `${s.w}px`, height: `${s.h}px`, marginLeft: `${s.shift - s.w / 2}px` });
  }

  // A character: a standing portrait on plain paper, with the name in large pale Han characters behind it.
  const figs = {};
  function fig(c) {
    if (!c || !c.hero) return null;
    if (figs[c.hero]) return figs[c.hero];
    const el = document.createElement("div");
    el.className = "fig";
    const hn = document.createElement("span");
    hn.className = "hn"; hn.lang = "zh-Hant"; hn.textContent = c.han;
    const img = new Image();
    img.className = "portrait"; img.alt = ""; img.decoding = "async";
    img.width = 600; img.height = 800;
    img.addEventListener("error", () => { img.hidden = true; });
    img.src = `${IMG}portrait-${c.hero}.webp`;
    el.append(hn);
    if (c.weapon) {
      // The weapon this person is known for stands beside the portrait.
      const arm = new Image();
      arm.className = "arm"; arm.alt = ""; arm.decoding = "async";
      arm.src = `${IMG}${c.weapon}.webp`;
      el.append(arm);
    }
    el.append(img);
    stage.append(el);
    return (figs[c.hero] = { el, img, ready: img.decode().catch(() => {}) });
  }

  // A weapon drawn on its own, for chapters about an object rather than a place.
  const weapons = {};
  function weapon(id) {
    if (!id) return null;
    if (!weapons[id]) {
      const img = new Image();
      img.className = "weapon"; img.alt = ""; img.decoding = "async";
      img.src = `${IMG}${id}.webp`;
      stage.append(img);
      weapons[id] = img;
    }
    return weapons[id];
  }

  // Hoa Son: a compass of the five names, in the open part of the painting (wide screens only).
  const five = document.createElement("div");
  five.className = "five";
  FIVE.forEach(([area, han, vi], k) => {
    const d = document.createElement("div");
    d.className = `pt ${area}`;
    d.style.setProperty("--k", k);
    d.innerHTML = '<span class="h" lang="zh-Hant"></span><span class="v"></span>';
    d.firstChild.textContent = han; d.lastChild.textContent = vi;
    five.append(d);
  });
  labels.append(five);

  /* ---------- the sword timeline */
  const hud = $("#hud"), rail = $(".rail", hud), svg = $(".rail-svg", hud), sword = $(".sword", hud);
  const whenEl = $(".when", hud), yrEl = $(".yr", hud), nvEl = $(".nv", hud);
  const NS = "http://www.w3.org/2000/svg";
  const BY = Object.fromEntries(NOVELS.map((n) => [n.id, n]));
  let railW = 0, railH = 0, railTop = 0, axisY = 0, pad = 0, ticks = [], threadEls = [], swordW = 0, broken = null, plain = null;
  const A0 = -500, A1 = -440, B0 = 1060, B1 = 1800; // two segments of a broken axis
  function xOfYear(y) {
    const span = railW - 2 * pad;
    if (y <= A1) return pad + span * 0.07 * clamp((y - A0) / (A1 - A0));
    if (y < B0) return pad + span * lerp(0.07, 0.13, clamp((y - A1) / (B0 - A1)));
    return pad + span * lerp(0.13, 1, clamp((y - B0) / (B1 - B0)));
  }
  function xOfWritten(n) {
    // Written order: spread evenly by year written, 1955 to 1970.
    const order = [...NOVELS].sort((a, b) => a.w - b.w || a.y - b.y);
    const i = order.indexOf(n);
    return pad + (railW - 2 * pad) * (i / (order.length - 1));
  }
  function el(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    parent?.append(e); return e;
  }
  function drawRail() {
    railW = rail.clientWidth; railH = rail.clientHeight; railTop = rail.offsetTop;
    pad = Math.max(20, Math.min(56, vw * 0.05));
    axisY = 40;
    svg.setAttribute("viewBox", `0 0 ${railW} ${railH}`);
    svg.replaceChildren();
    const gThreads = el("g", {}, svg);
    const a1 = xOfYear(A1), b0 = xOfYear(B0);
    // Story axis: two segments and two slanted strokes for the gap of a thousand years.
    broken = el("g", {}, svg);
    el("line", { class: "axis", x1: pad, x2: a1 - 4, y1: axisY, y2: axisY }, broken);
    el("line", { class: "axis", x1: b0 + 4, x2: railW - pad, y1: axisY, y2: axisY }, broken);
    [a1 + 3, b0 - 7].forEach((x) => el("path", { class: "brk", d: `M${x} ${axisY + 5}l4 -10` }, broken));
    // Written-order axis: one plain line, 1955 to 1970.
    plain = el("line", { class: "axis", x1: pad, x2: railW - pad, y1: axisY, y2: axisY }, svg);
    ticks = NOVELS.map((n) => {
      const g = el("g", {}, svg);
      const dot = el("circle", { class: `tick${n.vague ? " vague" : ""}`, r: 4.5, cx: 0, cy: 0 }, g);
      const han = el("text", { class: "han", x: 0, y: -10 }, g);
      han.textContent = n.han;
      return { n, g, dot, han, xs: xOfYear(n.y), xw: xOfWritten(n) };
    });
    threadEls = Object.entries(THREADS).map(([id, t]) => {
      const p = el("path", { class: `thr${t.dash ? " dash" : ""}` }, gThreads);
      return { id, t, p };
    });
    swordW = sword.offsetWidth;
  }
  function arc(x1, x2, lift) {
    const h = Math.min(lift, 10 + Math.abs(x2 - x1) * 0.35);
    const m = (x1 + x2) / 2;
    return `M${x1} ${axisY}Q${m} ${axisY - h * 2} ${x2} ${axisY}`;
  }
  function drawThreads(lift) {
    threadEls.forEach(({ t, p }) => {
      const xs = t.path.map((id) => xOfYear(BY[id].y));
      p.setAttribute("d", xs.slice(1).map((x, i) => arc(xs[i], x, lift)).join(""));
    });
  }

  // Small tweens for the timeline. Each runs only while it moves, and a new target starts
  // from where it is now, so a fling through many chapters just keeps it chasing.
  function tween(st, to, ms, draw, curve = ease) {
    if (st.to === to && (st.raf || st.v === to)) return;
    st.from = st.v; st.to = to; st.t0 = performance.now(); st.ms = ms;
    if (ms <= 0) { cancelAnimationFrame(st.raf); st.raf = 0; st.v = to; draw(); return; }
    if (st.raf) return;
    const step = (now) => {
      const k = curve((now - st.t0) / st.ms);
      st.v = lerp(st.from, st.to, k);
      draw();
      st.raf = k < 1 ? requestAnimationFrame(step) : 0;
    };
    st.raf = requestAnimationFrame(step);
  }
  // Written order -> story order, played once the order chapter's second paragraph comes up.
  const ord = { v: 1, to: 1, raf: 0 };
  function drawOrder() {
    const o = ord.v;
    plain.style.opacity = o.toFixed(3);
    broken.style.opacity = (1 - o).toFixed(3);
    // The names fade before the ticks bunch up, so they never sit on top of each other.
    const ho = smooth((o - 0.55) / 0.45).toFixed(3);
    ticks.forEach((tk) => {
      tk.g.setAttribute("transform", `translate(${lerp(tk.xs, tk.xw, o).toFixed(1)} ${axisY})`);
      tk.han.style.opacity = ho;
    });
    svg.classList.toggle("written", o > 0.05);
  }
  // The map chapter: the arcs rise into the band under the words.
  const map = { v: 0, to: 0, raf: 0 };
  function drawMap() {
    const lift = lerp(18, Math.min(vh * 0.13, 110), map.v);
    drawThreads(lift);
    whenEl.style.opacity = (1 - map.v).toFixed(3);
    // The paper behind the timeline grows with the arcs, so words fade out before they reach them.
    hud.style.setProperty("--rise", `${Math.max(0, lift - railTop - axisY + 8).toFixed(1)}px`);
  }
  // The sword: its tip glides to the year of the chapter. Sheathed at the very start.
  const sw = { a: null, b: null, ax: 0, x: 0, y: null, k: 1, t0: 0, ms: 0, raf: 0 };
  const sheathX = () => Math.min(64, swordW * 0.2);
  function placeSword() { sword.style.transform = `translate3d(${(sw.x - swordW).toFixed(1)}px,0,0)`; }
  function swordTo(year, ms) {
    if (sw.b === year && (sw.raf || sw.k === 1)) return;
    sw.a = sw.y; sw.ax = sw.x; sw.b = year; sw.t0 = performance.now(); sw.ms = ms; sw.k = 0;
    if (!sw.raf) sw.raf = requestAnimationFrame(stepSword);
  }
  function stepSword(now) {
    sw.k = sw.ms > 0 ? ease((now - sw.t0) / sw.ms) : 1;
    if (sw.a !== null && sw.b !== null) {
      // Year to year: move along the axis, so the readout counts the years as it goes.
      sw.y = lerp(sw.a, sw.b, sw.k);
      sw.x = xOfYear(sw.y);
    } else {
      sw.y = sw.b;
      sw.x = lerp(sw.ax, sw.b === null ? sheathX() : xOfYear(sw.b), sw.k);
    }
    placeSword();
    readout();
    sw.raf = sw.k < 1 ? requestAnimationFrame(stepSword) : 0;
  }
  function readout() {
    const c = C[at.i]; if (!c) return;
    const written = c.mode === "order" && ord.to === 1;
    let label;
    if (c.mode === "map") label = "480 TCN – 1780";
    else if (written) label = "1955 – 1970";
    else if (sw.y === null) label = "";
    else label = c.yearText && Math.abs(sw.y - (c.to ?? c.year)) < 1 ? c.yearText : yearText(Math.round(sw.y));
    if (yrEl.textContent !== label) yrEl.textContent = label;
    const nv = written ? "Năm Kim Dung viết" : [c.novel, c.when].filter(Boolean).join(" · ");
    if (nvEl.textContent !== nv) nvEl.textContent = nv;
  }
  const seenThreads = new Set();
  function hudTo(i, beat, instant) {
    const c = C[i];
    instant = instant || reduce.matches;
    const end = c.year === null ? null : (c.to ?? c.year);
    // Crossing the empty centuries takes longer than moving to the next book.
    swordTo(end, instant ? 0 : c.to !== null ? 1800 : 900);
    tween(ord, c.mode === "order" ? (beat ? 0 : 1) : (i === 0 ? 1 : 0), instant ? 0 : 1400, drawOrder, easeInOut);
    tween(map, c.mode === "map" ? 1 : 0, instant ? 0 : 900, drawMap);
    // Threads: the chapter's own in cinnabar, ones already met stay faint; the map lights them all.
    c.threads.forEach((id) => seenThreads.add(id));
    const lit = new Set(c.threads);
    threadEls.forEach(({ id, p }) => {
      p.classList.toggle("on", c.mode === "map" || lit.has(id));
      p.classList.toggle("seen", c.mode !== "map" && !lit.has(id) && seenThreads.has(id));
    });
    // Ticks of the books in this chapter glow.
    const here = new Set();
    if (c.novel && end !== null) NOVELS.forEach((nv) => { if (Math.abs(nv.y - end) < 4) here.add(nv.id); });
    if (c.mode !== "map") c.threads.forEach((id) => THREADS[id].path.forEach((p) => here.add(p)));
    ticks.forEach((tk) => tk.dot.classList.toggle("on", here.has(tk.n.id)));
    readout();
  }

  /* ---------- the stage for a chapter */
  let wantScene = null;
  function showScene(c, i) {
    const s = scene(c.scene);
    wantScene = s;
    const apply = () => {
      if (wantScene !== s) return;
      if (s) {
        if (!s.el.classList.contains("on")) { cam.s = s; cam.snap = true; }
        cam.run = runStart[i];
        s.el.style.setProperty("--o", c.dim);
      }
      Object.values(scenes).forEach((x) => setOn(x.el, x === s, 800));
      request();
    };
    if (!s || s.el.classList.contains("on")) return apply();
    loadScene(s);
    // Wait for the painting to be decoded, but not for long.
    Promise.race([s.ready, new Promise((r) => setTimeout(r, 600))]).then(apply);
  }
  // A figure on plain paper (phone layout) steps back to a pale ghost while its words are over it.
  // Two rules keep that from flashing when the reader moves fast, the same both ways:
  // - Each time the figure comes on whole (arriving from above or from below, or stepping forward
  //   again), it stays whole for a moment before it steps back, even if its words are already there.
  // - When its words leave (scrolling back up), it steps forward at once if the reader will stay
  //   in the gap long enough to see it (slow, or still). A fast fling up crosses the gap with the
  //   figure still pale, instead of brightening it just before the chapter above takes over.
  const SEEN = 1200, STAY = 900;
  const lead = { el: null, at: 0, t: 0, fwd: false };
  function whole(el) { el.classList.remove("back"); lead.at = performance.now(); }
  function stepBack(el, beat) {
    clearTimeout(lead.t); lead.fwd = false;
    if (el !== lead.el) { lead.el = el; if (el) whole(el); }
    if (!el) return;
    const back = el.classList.contains("back");
    if (!beat) { if (back) { lead.fwd = true; forward(); } return; }
    if (back) return;
    const wait = lead.at + SEEN - performance.now();
    if (wait <= 0) el.classList.add("back");
    else lead.t = setTimeout(() => el.classList.add("back"), wait);
  }
  // A step forward waits until the reader would see it: checked on every scroll frame while it
  // waits, and once more when the scroll stops.
  function forward() {
    if (!lead.fwd || !lead.el || !marks[at.i]) return;
    const up = Math.max(0, -speed); // px per ms, scrolling up
    const left = scrollY - (marks[at.i].top - vh * LINE_BACK); // px before the chapter above takes over
    if (up > 0.05 && left / up < STAY) return;
    lead.fwd = false;
    whole(lead.el);
  }
  function stageTo(i, beat) {
    const c = C[i];
    showScene(c, i);
    const F = fig(c);
    Object.values(figs).forEach((x) => setOn(x.el, x === F, 800));
    const wId = c.weapon && !c.hero ? c.weapon : null;
    const W = wId ? weapon(wId) : null;
    Object.entries(weapons).forEach(([id, img]) => img.classList.toggle("on", id === wId));
    stepBack(F ? F.el : W, beat);
    five.classList.toggle("on", c.labels === "peaks");
  }

  /* ---------- the slow camera: the one thing that follows the scroll itself */
  // Through the chapters that share a painting it pushes in a little and the layers part by depth.
  // It eases toward the scroll position, so uneven touch scrolling still looks smooth.
  const cam = { s: null, run: 0, z: 1.03, m: 0, f: 0, snap: true, last: 0 };
  function follow(y, now) {
    const s = cam.s;
    if (!s || s.layers.length < 3 || !marks[cam.run]) return;
    const k = reduce.matches ? 0 : clamp((y + vh * LINE - marks[cam.run].top) / vh, -0.5, 5) / 1.85; // chapters since it came in
    const tz = 1 + 0.03 * clamp(k + 1, 0, 2.5), tm = clamp(k, -1, 2.5) * -10, tf = clamp(k, -1, 2.5) * -24;
    const dt = cam.last ? Math.min(64, now - cam.last) : 16;
    cam.last = now;
    const a = cam.snap || reduce.matches ? 1 : 1 - Math.exp(-dt / 140);
    cam.snap = false;
    cam.z += (tz - cam.z) * a; cam.m += (tm - cam.m) * a; cam.f += (tf - cam.f) * a;
    s.art.style.transform = `scale(${cam.z.toFixed(4)})`;
    s.layers[1].style.transform = `translate3d(0,${cam.m.toFixed(1)}px,0)`;
    s.layers[2].style.transform = `translate3d(0,${cam.f.toFixed(1)}px,0)`;
    if (Math.abs(tz - cam.z) > 1e-4 || Math.abs(tf - cam.f) > 0.05) request(); // keep easing after the finger stops
    else cam.last = 0;
  }

  /* ---------- state: which chapter is on the reading line, and its beat */
  let at = { i: -1, beat: false, done: false };
  let ticking = false, stageT = 0, lastHash = "", hashTimer = 0, scrolled = false, jump = false;
  // Scroll speed in px per ms (negative going up), smoothed over a few frames; 0 once it stops.
  let speed = 0, lastY = null, lastT = 0, stillT = 0;
  function request() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
  function prefetch(i) {
    // The chapter before, this one and the next; two ahead only after the first scroll (light first load).
    for (let k = i - 1; k <= i + (scrolled ? 2 : 1); k++) { const x = C[k]; if (x) { loadScene(scene(x.scene)); fig(x); if (x.weapon && !x.hero) weapon(x.weapon); } }
  }
  function update(now = performance.now()) {
    ticking = false;
    const y = scrollY;
    if (lastY !== null && now > lastT) speed += ((y - lastY) / (now - lastT) - speed) * Math.min(1, (now - lastT) / 80);
    lastY = y; lastT = now;
    let i = Math.max(0, at.i);
    while (i < marks.length - 1 && y + vh * LINE >= marks[i + 1].top) i++;
    while (i > 0 && y + vh * LINE_BACK < marks[i].top) i--;
    const b = marks[i].beat, [on, off] = C[i].beatAt;
    const beat = b !== null && y + vh * (at.i === i && at.beat ? off : on) >= b;
    // The story is done once the plain page below reaches the timeline (a little lower on the way back).
    const done = y + vh - hudH + (at.done ? 40 : 0) > afterTop;
    if (!scrolled && y > 0) { scrolled = true; prefetch(i); }
    if (i !== at.i || beat !== at.beat || done !== at.done) setState(i, beat, done);
    forward();
    follow(y, now);
  }
  function setState(i, beat, done) {
    const first = at.i < 0 || jump, moved = i !== at.i;
    jump = false;
    at = { i, beat, done };
    root.classList.toggle("done", done);
    syncTop();
    if (moved) prefetch(i);
    // The sword and the rail answer at once: they show where the reader is.
    hudTo(i, beat, first);
    // The stage waits for the reader to slow down: a fling through five chapters fades once,
    // into the chapter where it stops.
    clearTimeout(stageT);
    // A figure's pending step waits for its own chapter: none fires while the stage is changing.
    if (moved) { clearTimeout(lead.t); lead.fwd = false; }
    if (first || !moved) stageTo(i, beat);
    else stageT = setTimeout(() => stageTo(at.i, at.beat), 90);
    if (moved) $$("a", tocList).forEach((a) => a.setAttribute("aria-current", a.hash === `#${C[i].id}` ? "true" : "false"));
    // Address bar follows the chapter, quietly.
    const hash = done || i === 0 ? "" : `#${C[i].id}`;
    if (hash !== lastHash) {
      lastHash = hash;
      clearTimeout(hashTimer);
      hashTimer = setTimeout(() => history.replaceState(null, "", hash || location.pathname), 400);
    }
  }

  /* ---------- size changes */
  let lastW = 0, lastH = 0, rT = 0, mT = 0;
  function relayout(force) {
    const wasTall = tall;
    measure();
    if (force || vw !== lastW || vh !== lastH) {
      lastW = vw; lastH = vh;
      Object.values(scenes).forEach((s) => { if (wasTall !== tall) s.loaded = ""; loadScene(s); layoutScene(s); });
      drawRail();
      // Put the timeline back where the story is, without animating.
      drawOrder(); drawMap();
      sw.x = sw.b === null ? sheathX() : xOfYear(sw.y ?? sw.b);
      placeSword();
      if (at.i >= 0) hudTo(at.i, at.beat, true);
      cam.snap = true;
    }
    request();
  }
  // Words above may reflow (fonts, a wider screen): read the positions again, once per frame at most.
  function remeasure() { cancelAnimationFrame(mT); mT = requestAnimationFrame(() => { measure(); request(); }); }

  measure();
  lastW = vw; lastH = vh;
  drawRail();
  drawOrder(); drawMap();
  sw.x = sheathX(); placeSword();
  // Preload the opening painting right away; the rest load around the reader.
  loadScene(scene("hoa-son"));
  update();
  addEventListener("scroll", () => {
    clearTimeout(stillT);
    stillT = setTimeout(() => { speed = 0; forward(); }, 120);
    request();
  }, { passive: true });
  // Only a real change of width or of the small screen height lays the stage out again;
  // the address bar sliding in and out changes neither.
  addEventListener("resize", () => { clearTimeout(rT); rT = setTimeout(() => relayout(false), 150); });
  addEventListener("load", () => relayout(true));
  if (document.fonts) document.fonts.ready.then(() => relayout(true));
  if ("ResizeObserver" in window) new ResizeObserver(remeasure).observe($("main"));

  // Deep link: land on the chapter, ready to read, without playing the way there.
  if (location.hash.length > 1) {
    const id = decodeURIComponent(location.hash.slice(1));
    requestAnimationFrame(() => { jump = true; go(id, false); });
  }
})();
