/* Kim Dung scroll story.
   One painted stage stays fixed while the chapters scroll over it.
   Scroll position becomes "story time": an integer means a chapter has settled,
   x.5 means its words start to leave. Everything on screen is drawn from that one number. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
  const ramp = (x, a, b) => smooth((x - a) / (b - a));
  const lerp = (a, b, k) => a + (b - a) * k;
  const root = document.documentElement;
  const live = root.classList.contains("live");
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

  /* ---------- character decks: swipe sideways, or use the arrows and the count */
  $$(".deck").forEach((deck) => {
    const list = $(".roster", deck), nav = $(".deck-nav", deck), count = $(".count", deck);
    const cards = $$(".card", list);
    nav.hidden = false;
    const step = () => cards[1] ? cards[1].offsetLeft - cards[0].offsetLeft : list.clientWidth;
    const at = () => Math.round(list.scrollLeft / step());
    const sync = () => {
      const k = Math.min(cards.length - 1, Math.max(0, at()));
      count.textContent = `${k + 1} / ${cards.length}`;
      $(".prev", nav).disabled = list.scrollLeft <= 2;
      $(".next", nav).disabled = list.scrollLeft >= list.scrollWidth - list.clientWidth - 2;
    };
    const move = (d) => list.scrollBy({ left: d * step(), behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    $(".prev", nav).addEventListener("click", () => move(-1));
    $(".next", nav).addEventListener("click", () => move(1));
    let queued = false;
    list.addEventListener("scroll", () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => { queued = false; sync(); });
    }, { passive: true });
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
    const top = el.getBoundingClientRect().top + scrollY + (live && el.matches("[data-stop]") ? settleOffset(el) : 0);
    scrollTo({ top, behavior: smoothScroll && live ? "smooth" : "auto" });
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
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    scrollTo({ top: 0, behavior: calm ? "auto" : "smooth" });
    history.replaceState(null, "", location.pathname);
    $("h1").focus({ preventScroll: true });
  });

  function yearText(y) { return y < 0 ? `${-y} TCN` : `${y}`; }

  if (!live) return;

  /* ---------- measure */
  let vw = 0, vh = 0, tall = false, marks = [], afterTop = 0;
  function settleOffset(el) {
    // Land where the chapter has just settled: its words fully in, not yet leaving.
    const hold = Math.max(1, el.offsetHeight - vh);
    return hold * 0.6;
  }
  function measure() {
    vw = root.clientWidth; vh = innerHeight;
    tall = vw / vh < 0.8;
    marks = chaps.map((c) => ({ top: c.getBoundingClientRect().top + scrollY, hold: Math.max(1, c.offsetHeight - vh) }));
    afterTop = after.getBoundingClientRect().top + scrollY;
    fitCopy();
  }
  // On short screens a long chapter can run into the timeline. Let its words
  // scroll up a little further before they stick, so the last line clears it.
  function fitCopy() {
    const floor = vh - $("#hud").offsetHeight - 12;
    for (const c of chaps) {
      const copy = c.firstElementChild, last = copy && copy.lastElementChild;
      if (!last) continue;
      copy.style.top = "";
      const over = last.getBoundingClientRect().bottom - copy.getBoundingClientRect().top - floor;
      if (over > 0) copy.style.top = `${-Math.ceil(over)}px`;
    }
  }
  function storyTime(y) {
    let i = 0;
    while (i < marks.length - 1 && y >= marks[i + 1].top) i++;
    const m = marks[i], inside = y - m.top;
    if (inside < 0) return 0;
    if (inside <= m.hold) return i + 0.5 * clamp(inside / m.hold);
    return i + 0.5 + 0.5 * clamp((inside - m.hold) / vh);
  }

  /* ---------- stage: one painting per scene, three layers each */
  const stage = $("#stage"), labels = $(".labels", stage);
  // Peak names sit above the paper wash behind the words, so they live outside the stage.
  document.body.append(labels);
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
    return (scenes[id] = { id, el, art, layers: [], loaded: "" });
  }
  function loadScene(s) {
    const shape = tall ? "p" : "l";
    if (!s || s.loaded === shape) return;
    s.loaded = shape;
    s.art.replaceChildren();
    s.layers = ["bg", "mid", "fg"].map((k, n) => {
      const img = new Image();
      img.decoding = "async"; img.alt = "";
      if (n) img.loading = "lazy";
      img.src = `${IMG}${s.id}-${k}-${shape}.webp`;
      s.art.append(img);
      return img;
    });
    layoutScene(s);
  }
  function layoutScene(s) {
    const [w, h] = tall ? [900, 1900] : [1800, 1160];
    const k = Math.max(vw / w, (vh * 1.06) / h);
    s.w = w * k; s.h = h * k;
    // On wide screens the art is cropped at the sides: slide it toward the subject.
    s.shift = tall ? 0 : clamp((0.5 - (FOCUS[s.id] || 0.5)) * s.w, (vw - s.w) / 2, (s.w - vw) / 2);
    Object.assign(s.art.style, { position: "absolute", left: "50%", bottom: "0", width: `${s.w}px`, height: `${s.h}px`, marginLeft: `${s.shift - s.w / 2}px` });
    s.layers.forEach((img) => Object.assign(img.style, { position: "absolute", inset: "0", width: "100%", height: "100%" }));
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
    return (figs[c.hero] = { el, img });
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
  const fiveEls = FIVE.map(([area, han, vi]) => {
    const d = document.createElement("div");
    d.className = `pt ${area}`;
    d.innerHTML = '<span class="h" lang="zh-Hant"></span><span class="v"></span>';
    d.firstChild.textContent = han; d.lastChild.textContent = vi;
    five.append(d); return d;
  });
  labels.append(five);

  /* ---------- the sword timeline */
  const hud = $("#hud"), hudIn = $(".hud-in", hud), rail = $(".rail", hud), svg = $(".rail-svg", hud), sword = $(".sword", hud);
  const whenEl = $(".when", hud), yrEl = $(".yr", hud), nvEl = $(".nv", hud);
  const NS = "http://www.w3.org/2000/svg";
  const BY = Object.fromEntries(NOVELS.map((n) => [n.id, n]));
  let railW = 0, railH = 0, axisY = 0, pad = 0, ticks = [], threadEls = [], swordW = 0, broken = null, plain = null;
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
    railW = rail.clientWidth; railH = rail.clientHeight;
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

  /* ---------- per-chapter values */
  const C = chaps.map((c) => {
    const d = c.dataset;
    return {
      el: c, id: c.id,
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
      more: c.querySelector(".more"),
    };
  });
  // Year the sword points at for a chapter, at its local progress (0 arrive .. 1 leave).
  function yearAt(i, f) {
    const c = C[i]; if (!c) return null;
    if (c.year === null) return null;
    if (c.to !== null) return lerp(c.year, c.to, ramp(f, 0.15, 0.85));
    return c.year;
  }
  // Chapters that share a painting keep one slow camera move across them.
  const runStart = C.map((c, i) => i);
  C.forEach((c, i) => { if (i && C[i - 1].scene === c.scene) runStart[i] = runStart[i - 1]; });
  function endYear(i) { const c = C[i]; return c ? (c.to ?? c.year) : null; }

  /* ---------- frame */
  let lastI = -1, lastHash = "", hashTimer = 0, seenThreads = new Set();
  function frame() {
    ticking = false;
    const y = scrollY;
    const t = storyTime(y);
    const i = Math.min(C.length - 1, Math.floor(t));
    const f = t - i; // 0..0.5 settling, 0.5..1 leaving
    const c = C[i], n = C[i + 1];
    const leave = ramp(f, 0.55, 0.98);

    // Done: the plain sections arrive, the stage and sword step away.
    const done = y + vh * 0.5 > afterTop;
    root.classList.toggle("done", done);
    syncTop();

    // Words: fade in while settling, fade out while leaving.
    C.forEach((x, k) => {
      const copy = x.el.firstElementChild;
      let o = 0;
      // Character screens show the name fast, so the first beat (portrait and name) is clear.
      const inEnd = x.hero ? 0.1 : 0.2;
      if (k === i) o = i === 0 ? 1 - ramp(f, 0.6, 0.95) : ramp(f, 0, inEnd) * (1 - ramp(f, 0.6, 0.95));
      if (k === i + 1) o = 0;
      copy.style.opacity = o.toFixed(3);
      copy.style.transform = k === i ? `translateY(${(-24 * ramp(f, 0.6, 0.95) + 18 * (1 - ramp(f, 0, x.hero ? 0.1 : 0.2)) * (i > 0)).toFixed(1)}px)` : "";
    });

    // Scenes: hold the current one, crossfade into the next one while leaving.
    const cur = scene(c.scene), nxt = n ? scene(n.scene) : null;
    // Fetch one chapter ahead at once, two ahead only after the reader starts scrolling (keeps the first load light).
    const ahead = y > 0 ? C[i + 2] : null;
    [C[i - 1], c, n, ahead].forEach((x) => x && loadScene(scene(x.scene)));
    Object.values(scenes).forEach((s) => {
      let o = 0;
      if (s === cur) o = s === nxt ? lerp(c.dim, n.dim, leave) : (1 - leave) * c.dim;
      if (s === nxt && s !== cur) o = leave * n.dim;
      s.el.style.opacity = o.toFixed(3);
      s.el.style.visibility = o > 0.001 ? "visible" : "hidden";
      if (o > 0.001 && s.layers.length) {
        // Slow camera: push in through the chapter; layers move at different depths.
        const k = s === cur ? t - runStart[i] : t - (i + 1);
        const zoom = 1 + 0.03 * clamp(k + 1, 0, 2.5);
        s.zoom = zoom;
        s.art.style.transform = `scale(${zoom.toFixed(4)})`;
        s.art.style.transformOrigin = "50% 100%";
        s.layers[1].style.transform = `translateY(${(clamp(k, -1, 2.5) * -10).toFixed(1)}px)`;
        s.layers[2].style.transform = `translateY(${(clamp(k, -1, 2.5) * -24).toFixed(1)}px)`;
      }
    });
    stage.style.opacity = done ? 0 : 1;

    // Characters: the portrait holds while the name settles, then steps back on phones so the story can be read.
    [C[i - 1], c, n, ahead].forEach((x) => fig(x));
    const curF = fig(c), nxtF = fig(n);
    Object.values(figs).forEach((F) => {
      let o = 0, rise = 0;
      if (F === curF) { o = 1 - leave; rise = -leave * 16; }
      if (F === nxtF) { o = leave; rise = (1 - leave) * 24; }
      F.el.style.visibility = o > 0.001 ? "visible" : "hidden";
      if (o <= 0.001) return;
      const back = F === curF && tall ? ramp(f, 0.2, 0.34) : 0;
      F.el.style.opacity = o.toFixed(3);
      F.img.style.opacity = (1 - 0.74 * back).toFixed(3);
      F.img.style.transform = `translate3d(0,${(rise + back * 18).toFixed(1)}px,0) scale(${(1 - 0.04 * back).toFixed(4)})`;
    });
    // On character screens the story text comes in a second beat, after the name.
    if (c.more) c.more.style.opacity = ramp(f, 0.2, 0.32).toFixed(3);
    // The paper wash behind the words would veil the portrait, so it only comes with the story text.
    if (c.hero) c.el.firstElementChild.style.setProperty("--wash", ramp(f, 0.18, 0.3).toFixed(3));
    if (n?.more) n.more.style.opacity = "0";

    // Weapon chapters.
    Object.entries(weapons).forEach(([id, img]) => { img.style.opacity = 0; });
    if (c.weapon && !c.hero) {
      const w = weapon(c.weapon);
      const o = ramp(f, 0, 0.3) * (1 - leave);
      w.style.opacity = o.toFixed(3);
      w.style.transform = `translateY(${((1 - ramp(f, 0, 0.35)) * 40 - leave * 30).toFixed(1)}px) rotate(${(-8 + 6 * f).toFixed(2)}deg)`;
    }
    if (n?.weapon && !n.hero && !c.weapon) {
      const w = weapon(n.weapon);
      w.style.opacity = (leave * 0.6).toFixed(3);
      w.style.transform = `translateY(${(40 * (1 - leave)).toFixed(1)}px) rotate(-8deg)`;
    }

    // Hoa Son names appear one by one once the chapter settles, in the order the text gives them.
    const showFive = c.labels === "peaks";
    five.classList.toggle("on", showFive && f < 0.75);
    fiveEls.forEach((p, k) => p.classList.toggle("on", showFive && f > 0.06 + k * 0.05 && f < 0.75));

    // The sword: its tip sits on the year in the story.
    let yr = yearAt(i, f), next = n ? (n.year ?? null) : null;
    let tipX;
    if (yr === null) {
      // Sheathed at the start: the tip waits just inside the left edge, then draws out.
      const from = Math.min(64, swordW * 0.2);
      const to = next !== null ? xOfYear(next) : pad;
      tipX = lerp(from, to, ramp(f, 0.55, 1));
      yr = next !== null && f > 0.55 ? next : null;
    } else {
      const ey = endYear(i);
      tipX = xOfYear(yr);
      if (next !== null && next !== ey) {
        const k = leave;
        tipX = lerp(xOfYear(yr), xOfYear(next), k);
        yr = lerp(yr, next, k);
      }
    }
    sword.style.transform = `translate3d(${(tipX - swordW).toFixed(1)}px,0,0)`;

    // Written order -> story order, only in the first chapter after the opening.
    const order = c.mode === "order" ? 1 - ramp(f, 0.08, 0.5) : (i === 0 ? 1 : 0);
    const mapMode = c.mode === "map" ? ramp(f, 0, 0.3) : (n?.mode === "map" ? leave * 0.999 : 0);
    plain.style.opacity = order.toFixed(3);
    broken.style.opacity = (1 - order).toFixed(3);
    ticks.forEach((tk) => {
      const x = lerp(tk.xs, tk.xw, order);
      tk.g.setAttribute("transform", `translate(${x.toFixed(1)} ${axisY})`);
      tk.han.style.opacity = order.toFixed(3);
    });

    // Threads: the chapter's own threads in cinnabar, ones already met stay faint.
    const lit = new Set(c.threads);
    if (f > 0.1) c.threads.forEach((id) => seenThreads.add(id));
    // Arcs grow in the map chapter but stay in the band under the words, so both can be read together.
    const lift = lerp(18, Math.min(vh * 0.13, 110), mapMode);
    drawThreads(lift);
    threadEls.forEach(({ id, p }) => {
      const on = lit.has(id) && f > 0.06 && order < 0.05;
      p.classList.toggle("on", on && c.mode !== "map");
      p.classList.toggle("seen", !on && seenThreads.has(id) && order < 0.05);
      if (c.mode === "map") { p.classList.add("on"); p.classList.remove("seen"); }
    });
    // Ticks of books in the current chapter glow.
    const here = new Set();
    if (c.novel && c.year !== null) NOVELS.forEach((nv) => { if (Math.abs(nv.y - (yr ?? 1e9)) < 4) here.add(nv.id); });
    c.threads.forEach((id) => { if (c.mode !== "map") THREADS[id].path.forEach((p) => here.add(p)); });
    ticks.forEach((tk) => tk.dot.classList.toggle("on", here.has(tk.n.id)));

    // The timeline stays at the bottom: rising to mid screen covered the words of the map chapter.
    hudIn.style.transform = "";
    // The arcs rise into the readout's place, so the readout steps aside.
    whenEl.style.opacity = (1 - mapMode).toFixed(3);

    // Readout.
    let label = c.yearText && Math.abs((yr ?? 0) - (c.year ?? 0)) < 1 ? c.yearText : (yr === null ? "" : yearText(Math.round(yr)));
    if (c.mode === "order" && order > 0.5) label = "1955 – 1970";
    if (c.mode === "map") label = "480 TCN – 1780";
    yrEl.textContent = label;
    nvEl.textContent = c.mode === "order" && order > 0.5 ? "Năm Kim Dung viết" : [c.novel, c.when].filter(Boolean).join(" · ");

    // Address bar follows the chapter, quietly.
    if (i !== lastI) {
      lastI = i;
      $$("a", tocList).forEach((a) => a.setAttribute("aria-current", a.hash === `#${c.id}` ? "true" : "false"));
    }
    const hash = done ? "" : (i === 0 && f < 0.5 ? "" : `#${c.id}`);
    if (hash !== lastHash) {
      lastHash = hash;
      clearTimeout(hashTimer);
      hashTimer = setTimeout(() => history.replaceState(null, "", hash || location.pathname), 400);
    }
  }

  let ticking = false;
  function request() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }
  function resize() {
    const wasTall = tall;
    measure();
    Object.values(scenes).forEach((s) => { if (wasTall !== tall) s.loaded = ""; loadScene(s); layoutScene(s); });
    drawRail(); request();
  }

  measure();
  drawRail();
  // Preload the opening painting right away; the rest load around the reader.
  loadScene(scene("hoa-son"));
  frame();
  addEventListener("scroll", request, { passive: true });
  let rT = 0;
  addEventListener("resize", () => { clearTimeout(rT); rT = setTimeout(resize, 120); });
  addEventListener("load", resize);
  if (document.fonts) document.fonts.ready.then(resize);

  // Deep link: land on the chapter, settled.
  if (location.hash.length > 1) {
    const id = decodeURIComponent(location.hash.slice(1));
    requestAnimationFrame(() => go(id, false));
  }
})();
