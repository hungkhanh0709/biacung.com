/* Shared scroll story, using the rules proven on /story/kim-dung/:
   - the words scroll like any page; the scroll only picks the step;
   - a step starts when its top passes 55% of the screen (60% on the way back up);
   - the stage waits 90ms after the last step change, then cross-fades once (CSS, 0.75s);
   - every scene stays fully shown for at least 1.2s before the next change, both ways;
   - reduced motion: scenes swap at once; no JS: every step shows its own picture.
   Markup: <section data-story> with [data-stage] > [data-scene="id"] and [data-step][data-scene="id"].
   Optional [data-chapter-link] links (href="#step-id", data-chapter) light up with aria-current.
   Stage pictures may be written as <img data-src> or [data-cover] to load late (see fillScene). */
(function () {
  "use strict";

  const LINE = 0.55;
  const LINE_BACK = 0.6;
  const SETTLE_MS = 90;
  const FADE_MS = 750;
  const HOLD_MS = 1200;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");

  // Screen height without the address bar jumps: measure a 100svh probe, not innerHeight.
  const probe = document.createElement("div");
  probe.style.cssText = "position:fixed;left:0;top:0;width:0;height:100svh;visibility:hidden;pointer-events:none";
  document.body.append(probe);
  const screenHeight = () => probe.offsetHeight || window.innerHeight;

  // Stage pictures written as <img data-src> or [data-cover] (a shelf spine, coloured from its cover)
  // load only when one of their steps comes within a screen, or when their scene shows.
  // nav.js gives the resized URL on biacung.com; elsewhere the original file is used.
  const imageUrl = (src, width) => (typeof window.BiaCungImageUrl === "function" ? window.BiaCungImageUrl(src, width) : src);
  // A book cover that fills the stage (.story-cover) takes the 1200px copy. picture-trim.js cuts the
  // plain ground off many covers, and the picture never grows past its own pixels (base.css .art):
  // from a 480px copy the book was left far smaller than the stage on desktop.
  const STAGE_COVER = ".story-cover";
  const LAZY_MEDIA = "img[data-src], [data-cover]";

  // Stage pictures also wait for the page's own load (hero, fonts), so they never slow its first picture.
  function afterLoad(callback) {
    if (document.readyState === "complete") callback();
    else window.addEventListener("load", callback, { once: true });
  }

  function fillScene(scene) {
    if (!scene || scene.dataset.filled) return;
    scene.dataset.filled = "true";
    afterLoad(() => loadSceneMedia(scene));
  }

  function loadSceneMedia(scene) {
    scene.querySelectorAll("img[data-src]").forEach((img) => {
      const original = img.dataset.src;
      const url = imageUrl(original, img.closest(STAGE_COVER) ? 1200 : undefined);
      img.removeAttribute("data-src");
      // Stage pictures never compete with the page's main picture (the hero).
      img.fetchPriority = "low";
      if (url !== original) img.addEventListener("error", () => { img.src = original; }, { once: true });
      img.src = url;
    });
    scene.querySelectorAll("[data-cover]").forEach((node) => {
      const original = node.dataset.cover;
      node.removeAttribute("data-cover");
      coverColor(original).then((rgb) => {
        if (rgb) paintSpine(node, rgb);
      });
    });
  }

  // A shelf spine takes the main colour of its book's cover. Each picture is read once, small.
  const colors = new Map();

  function coverColor(original) {
    if (colors.has(original)) return colors.get(original);
    const promise = new Promise((resolve) => {
      const img = new Image();
      const url = imageUrl(original);
      img.decoding = "async";
      img.fetchPriority = "low";
      img.onload = () => resolve(readColor(img));
      img.onerror = () => {
        if (img.src.endsWith(original) || url === original) resolve(null);
        else img.src = original;
      };
      img.src = url;
    });
    colors.set(original, promise);
    return promise;
  }

  function readColor(img) {
    try {
      const size = 36;
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      const context = canvas.getContext("2d", { willReadFrequently: true });
      // Most photos have the book in the middle: read the middle part only.
      const width = img.naturalWidth;
      const height = img.naturalHeight;
      context.drawImage(img, width * 0.18, height * 0.14, width * 0.64, height * 0.72, 0, 0, size, size);
      const data = context.getImageData(0, 0, size, size).data;
      const buckets = new Map();
      for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const max = Math.max(r, g, b);
        const min = Math.min(r, g, b);
        const chroma = (max - min) / 255;
        // A white or near white ground is the photo, not the book.
        if (data[i + 3] < 200 || (min > 222 && chroma < 0.1)) continue;
        // Colour counts more than grey, so a red cloth wins over its grey shadow.
        const weight = 0.3 + chroma * 2;
        const key = ((r >> 5) << 6) | ((g >> 5) << 3) | (b >> 5);
        const bucket = buckets.get(key) || { weight: 0, r: 0, g: 0, b: 0 };
        bucket.weight += weight;
        bucket.r += r * weight;
        bucket.g += g * weight;
        bucket.b += b * weight;
        buckets.set(key, bucket);
      }
      let best = null;
      buckets.forEach((bucket) => {
        if (!best || bucket.weight > best.weight) best = bucket;
      });
      return best ? [best.r, best.g, best.b].map((sum) => Math.round(sum / best.weight)) : null;
    } catch (error) {
      // A picture served from another site cannot be read: keep the plain spine.
      return null;
    }
  }

  function paintSpine(node, [r, g, b]) {
    const light = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
    node.style.setProperty("--spine", `rgb(${r} ${g} ${b})`);
    // Gold bands stay visible: dark on a light spine, light on a dark one.
    node.style.setProperty("--spine-foil", light > 0.62 ? "rgb(28 27 25 / 40%)" : "rgb(246 241 231 / 62%)");
  }

  function createStory(root) {
    const steps = Array.from(root.querySelectorAll("[data-step]"));
    const stage = root.querySelector("[data-stage]");
    if (!steps.length || !stage) return null;
    const scenes = new Map(Array.from(stage.querySelectorAll("[data-scene]")).map((node) => [node.dataset.scene, node]));
    const waiting = steps.filter((step) => scenes.get(step.dataset.scene)?.querySelector(LAZY_MEDIA));
    let near = null;
    if (waiting.length && "IntersectionObserver" in window) {
      near = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          fillScene(scenes.get(entry.target.dataset.scene));
          near.unobserve(entry.target);
        });
      }, { rootMargin: "100% 0px" });
      waiting.forEach((step) => near.observe(step));
    } else {
      waiting.forEach((step) => fillScene(scenes.get(step.dataset.scene)));
    }
    const links = Array.from(document.querySelectorAll("[data-chapter-link]"))
      .filter((link) => root.contains(document.getElementById(link.hash.slice(1))) || root.querySelector(`[data-chapter="${link.dataset.chapterLink}"]`));

    let tops = [];
    let index = -1;
    let shown = null;
    let shownAt = 0;
    let settleTimer = 0;
    let holdTimer = 0;

    function measure() {
      const y = window.scrollY;
      tops = steps.map((step) => step.getBoundingClientRect().top + y);
    }

    function show(sceneId) {
      const next = scenes.get(sceneId) || null;
      if (!next || next === shown) return;
      fillScene(next);
      // Start from where the fade is, so a change mid-fade never jumps.
      scenes.forEach((node) => {
        const on = node === next;
        node.classList.toggle("is-on", on);
        node.setAttribute("aria-hidden", on ? "false" : "true");
      });
      shown = next;
      shownAt = performance.now();
      root.dataset.scene = sceneId;
    }

    // Apply the scene of the current step, waiting until the scene on stage has been seen long enough.
    function applyStage() {
      window.clearTimeout(holdTimer);
      const step = steps[index];
      if (!step) return;
      const wanted = step.dataset.scene;
      if (reduce.matches || !shown) {
        show(wanted);
        return;
      }
      const wait = shownAt + FADE_MS + HOLD_MS - performance.now();
      if (wait > 0 && scenes.get(wanted) !== shown) {
        holdTimer = window.setTimeout(applyStage, wait);
        return;
      }
      show(wanted);
    }

    let before = true;

    function markLinks() {
      const step = steps[index];
      const chapter = before ? "" : step?.dataset.chapter || "";
      links.forEach((link) => {
        const on = Boolean(chapter) && link.dataset.chapterLink === chapter;
        if (on) link.setAttribute("aria-current", "true");
        else link.removeAttribute("aria-current");
        // Keep the lit chapter in view when the strip scrolls sideways (narrow screens).
        const list = link.parentElement?.parentElement;
        if (on && list && list.scrollWidth > list.clientWidth) {
          list.scrollTo({ left: link.offsetLeft - (list.clientWidth - link.offsetWidth) / 2, behavior: reduce.matches ? "auto" : "smooth" });
        }
      });
      root.dispatchEvent(new CustomEvent("story:step", { detail: { index, step, chapter } }));
    }

    function update() {
      if (!tops.length) measure();
      const y = window.scrollY;
      const vh = screenHeight();
      let i = Math.max(0, index);
      while (i < tops.length - 1 && y + vh * LINE >= tops[i + 1]) i += 1;
      while (i > 0 && y + vh * LINE_BACK < tops[i]) i -= 1;
      // Before the first step reaches the line, the stage already shows it but no chapter is lit.
      const isBefore = y + vh * LINE < tops[0];
      if (isBefore !== before && i === index) {
        before = isBefore;
        markLinks();
        return;
      }
      before = isBefore;
      if (i === index) return;
      const first = index < 0;
      index = i;
      steps.forEach((step, stepIndex) => step.classList.toggle("is-current", stepIndex === index));
      markLinks();
      window.clearTimeout(settleTimer);
      if (first) applyStage();
      else settleTimer = window.setTimeout(applyStage, SETTLE_MS);
    }

    function destroy() {
      window.clearTimeout(settleTimer);
      window.clearTimeout(holdTimer);
      near?.disconnect();
    }

    return { measure, update, destroy, root };
  }

  const stories = new Map();
  let ticking = false;
  let started = false;
  let observer = null;

  function request() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(() => {
      ticking = false;
      stories.forEach((story) => story.update());
    });
  }

  function remeasure() {
    stories.forEach((story) => story.measure());
    request();
  }

  function start() {
    if (started) return;
    started = true;
    document.documentElement.classList.add("story-live");
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", remeasure);
    // Fonts and images change heights after load: measure again.
    if ("ResizeObserver" in window) observer = new ResizeObserver(remeasure);

    // Chapter links scroll the step's first words to the reading line.
    document.addEventListener("click", (event) => {
      const link = event.target.closest("[data-chapter-link]");
      if (!link || !link.hash) return;
      const target = document.getElementById(link.hash.slice(1));
      if (!target) return;
      event.preventDefault();
      const top = target.getBoundingClientRect().top + window.scrollY - screenHeight() * (LINE - 0.08);
      window.scrollTo({ top: Math.max(0, top), behavior: reduce.matches ? "auto" : "smooth" });
      history.replaceState(null, "", link.hash);
    });
  }

  // (Re)build the story of one root. Pages that draw their steps with JS call this after each render.
  function mount(root) {
    if (!root) return null;
    const old = stories.get(root);
    if (old) {
      old.destroy();
      stories.delete(root);
    }
    const story = createStory(root);
    if (!story) return null;
    stories.set(root, story);
    start();
    observer?.observe(root);
    story.measure();
    request();
    return story;
  }

  function main() {
    document.querySelectorAll("[data-story]").forEach(mount);
  }

  window.BiaCungStory = { mount };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", main);
  else main();
})();
