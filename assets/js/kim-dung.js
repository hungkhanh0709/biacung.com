/* Kim Dung universe: scroll story, small toys, and the reference sections. */
(() => {
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = (t) => 1 - (1 - clamp(t)) ** 3;
  const esc = (s) => String(s).replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const root = document.documentElement;
  const Art = window.KimDungArt;
  const IMG = new URL("../img/kim-dung/", document.currentScript.src).href;
  const DATA = new URL("../../data/kim-dung/cards.json", document.currentScript.src).href;
  const live = !reduced;
  if (live) root.classList.add("live");

  /* ---------- Story ---------- */
  const REVEAL = 1, STEP = 0.95;
  const scenes = $$(".scene").map((el, i) => {
    const beats = $$(".beat", el);
    const last = !el.nextElementSibling?.classList.contains("scene");
    const lead = i ? REVEAL : 0;
    // Height covers the reveal, every beat, and extra screens: one to stay pinned while the next scene cuts through, one to overlap.
    el.style.setProperty("--len", (lead + beats.length * STEP + (last ? 1.3 : 2) + (i ? 0 : 0.15)).toFixed(2));
    return { el, i, id: el.id, beats, lead, last, stage: $(".stage", el), art: $(".art", el), ink: getComputedStyle(el).getPropertyValue("--ink").trim(), layers: [], on: -1 };
  });
  let vw = 0, vh = 0, tall = true, current = null, ticking = false;

  function loadArt(scene) {
    const tag = tall ? "p" : "l";
    if (scene.tag === tag) return;
    scene.tag = tag;
    $$("img", scene.art).forEach((img) => img.remove());
    scene.layers = ["bg", "mid", "fg"].map((name) => {
      const img = new Image();
      img.className = name; img.alt = ""; img.decoding = "async";
      img.src = `${IMG}${scene.id}-${name}-${tag}.webp`;
      scene.art.append(img);
      return img;
    });
    if (scene.fx) scene.art.append(scene.fx);
  }

  const FOCUS = { hero: 0.44, "xa-dieu": 0.6, "tuong-duong": 0.67, "hiep-khach": 0.52, "tieu-ngao": 0.65 };
  function layout() {
    vw = root.clientWidth; vh = live ? scenes[0].stage.offsetHeight : innerHeight;
    tall = vw / vh < 0.62;
    const [w, h] = tall ? [900, 1900] : [1800, 1160];
    scenes.forEach((s) => {
      const boxH = live ? vh : s.stage.offsetHeight;
      const k = Math.max(vw / w, (boxH * 1.05) / h);
      s.artW = w * k; s.artH = h * k;
      s.art.style.width = `${s.artW}px`; s.art.style.height = `${s.artH}px`; 
      // On tablets the wide art is cropped at the sides: slide it toward the subject.
      s.shift = tall ? 0 : clamp((0.5 - (FOCUS[s.id] || 0.5)) * s.artW, (vw - s.artW) / 2, 0.5 * (s.artW - vw));
      s.art.style.marginLeft = `${s.shift - s.artW / 2}px`;
      s.top = s.el.getBoundingClientRect().top + scrollY;
      s.height = s.el.offsetHeight;
      if (s.tag) loadArt(s);
    });
    placePeaks(); drawFx(); sizeWeather(); drawLoom(); drawStrings();
  }

  /* A sword cut opens each scene: first the slash runs, then the two sides part. */
  const slash = $(".slash"), edges = $$("line", slash);
  function cut(stage, t, i) {
    if (t >= 1) { stage.style.clipPath = ""; edges.forEach((e) => { e.style.opacity = 0; }); return; }
    const a = (i % 2 ? -1 : 1) * (tall ? 62 : 32) * Math.PI / 180;
    const dx = Math.cos(a), dy = Math.sin(a), nx = -dy, ny = dx, R = Math.hypot(vw, vh);
    const run = ease(t / 0.3), open = clamp((t - 0.22) / 0.78) ** 1.7 * R * 0.56 + run * 2;
    const cx = vw / 2, cy = vh * 0.52, from = -R * 0.6, to = from + R * 1.2 * run;
    const at = (s, d) => [cx + dx * s + nx * d, cy + dy * s + ny * d];
    const pts = [at(from, 0), at(from + 1, open), at(to - 1, open), at(to, 0), at(to - 1, -open), at(from + 1, -open)];
    stage.style.clipPath = `polygon(${pts.map((p) => `${p[0].toFixed(1)}px ${p[1].toFixed(1)}px`).join(",")})`;
    [[pts[1], pts[2]], [pts[5], pts[4]]].forEach(([p, q], k) => {
      const e = edges[k];
      e.setAttribute("x1", p[0]); e.setAttribute("y1", p[1]); e.setAttribute("x2", q[0]); e.setAttribute("y2", q[1]);
      e.style.opacity = t > 0 ? 1 - clamp((t - 0.55) / 0.45) : 0;
    });
  }

  function frame() {
    ticking = false;
    const y = scrollY;
    let active = null, cutting = false;
    scenes.forEach((s, i) => {
      const local = (y - s.top) / vh, next = scenes[i + 1];
      const near = local > -2.2 && y < s.top + s.height + vh;
      if (near) loadArt(s);
      else if (s.tag && (local < -7 || y > s.top + s.height + vh * 6)) { s.layers.forEach((img) => img.remove()); s.layers = []; s.tag = null; } // free memory on phones
      if (!live) { if (y + vh * 0.5 > s.top) active = s; return; }
      const covered = next && y >= next.top + vh;
      const seen = near && !covered && (i === 0 || local > 0);
      s.stage.classList.toggle("hidden", !seen);
      if (!seen) return;
      if (i) { const t = clamp(local / REVEAL); if (t < 1) cutting = true; cut(s.stage, t, i); }
      if (i === 0 || local > 0.5) active = s;
      const span = s.beats.length * STEP, p = clamp((local - s.lead + 0.35) / (span + 0.35));
      const b = (local - s.lead) / STEP;
      s.b = b;
      const leaving = next && y > next.top + vh * 0.3;
      const on = local < s.lead - 0.35 ? -1 : leaving ? -2 : clamp(Math.floor(b), 0, s.beats.length - 1);
      if (on !== s.on) {
        s.on = on;
        const mark = on === -2 ? s.beats.length : on;
        s.beats.forEach((beat, k) => { beat.classList.toggle("on", k === on); beat.classList.toggle("past", k < mark); });
        onBeat(s, on);
      }
      const drift = s.artH * 0.03;
      const scale = [1.02 + p * 0.05, 1.03 + p * 0.09, 1.02 + p * 0.13];
      s.layers.forEach((img, k) => { img.style.transform = `translate3d(0,${((0.5 - p) * drift * k).toFixed(1)}px,0) scale(${scale[k].toFixed(4)})`; img.style.transformOrigin = "50% 88%"; });
      runFx(s);
    });
    if (!cutting) edges.forEach((e) => { e.style.opacity = 0; });
    updateBar(active, y);
  }
  const ask = () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } };

  /* ---------- Bar and table of contents ---------- */
  const bar = $(".bar"), now = $(".now"), prog = $(".progress"), extras = $$("main > section:not(.scene)");
  function updateBar(active, y) {
    const after = extras.filter((el) => el.offsetTop <= y + 60).pop();
    const label = after ? after.dataset.label : active && active.i ? active.el.dataset.label : "Mục lục";
    if (now.textContent !== label) now.textContent = label;
    bar.classList.toggle("solid", Boolean(after) || !live);
    if (after || !live) bar.style.removeProperty("--bar"); else if (active) bar.style.setProperty("--bar", active.ink);
    prog.style.transform = `scaleX(${clamp(y / (root.scrollHeight - vh))})`;
    if (active !== current) { current = active; setWeather(active && !after ? active.el.dataset.weather : "none"); }
    weatherOn = !after;
  }
  const toc = $(".toc");
  $("ol", toc).innerHTML = scenes.slice(1).map((s) => [s.id, s.el.dataset.label, $("h2", s.el).textContent.replace(/\u00a0/g, " ")])
    .concat(extras.map((el) => [el.id, "", $("h2", el).textContent]))
    .map(([id, when, name]) => `<li><a href="#${id}"><span>${when}</span>${name}</a></li>`).join("");
  $(".where").addEventListener("click", () => toc.showModal());
  $(".close", toc).addEventListener("click", () => toc.close());
  toc.addEventListener("click", (e) => { if (e.target === toc) toc.close(); });

  function go(id, beat = 0) {
    const s = scenes.find((x) => x.id === id), el = document.getElementById(id);
    if (!el) return false;
    const y = s && live ? s.top + (s.lead + beat * STEP + 0.12) * vh : el.getBoundingClientRect().top + scrollY;
    scrollTo({ top: y, behavior: "instant" });
    return true;
  }
  document.addEventListener("click", (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute("href").slice(1);
    if (go(id, Number(a.dataset.beat || 0))) {
      e.preventDefault(); if (toc.open) toc.close();
      try { history.replaceState(null, "", `#${id}`); } catch (error) { /* Some embeds block history. */ }
      const head = $(`#${id} h2, #${id} h1`);
      if (head) { head.tabIndex = -1; head.focus({ preventScroll: true }); }
    }
  });
  addEventListener("hashchange", () => go(location.hash.slice(1)));

  /* ---------- Scene effects ---------- */
  const NS = "http://www.w3.org/2000/svg";
  const scene = (id) => scenes.find((s) => s.id === id);
  function fxLayer(id, markup) {
    const s = scene(id), svg = document.createElementNS(NS, "svg");
    svg.innerHTML = markup; s.fx = svg; s.art.append(svg);
    return svg;
  }
  const quad = (a, b, c, t) => [0, 1].map((k) => (1 - t) ** 2 * a[k] + 2 * t * (1 - t) * b[k] + t * t * c[k]);
  const POEM = "十步殺一人千里不留行事了拂衣去深藏身與名";

  function drawFx() {
    if (!live) return;
    const box = tall ? "0 0 900 1900" : "0 0 1800 1160";
    if (!scene("xa-dieu").fx) {
      fxLayer("xa-dieu", `<g class="arrow"><path d="M-120 0H0" stroke="#2b1a10" stroke-width="7"/><path d="M0-9L26 0L0 9Z" fill="#eef2f2" stroke="#14161c" stroke-width="2"/><path d="M-120 0l-18-12h24l12 12-12 12h-24Z" fill="#d1402b"/></g>${[0, 1].map(() => `<g class="bird"><path d="${Art.eagle}" fill="#23242e" stroke="${Art.gold}" stroke-width="2"/></g>`).join("")}`);
      fxLayer("than-dieu", `<defs><mask id="kd-moon"><rect x="-90" y="-90" width="180" height="180" fill="#000"/><path fill="#fff"/></mask></defs><g class="moon"><circle r="78" fill="#163d70"/><circle r="78" fill="#fbf3cf" mask="url(#kd-moon)"/><text y="126" text-anchor="middle" fill="#fff" font-size="34" font-weight="700" font-family="Phudu, sans-serif"></text></g>`);
      fxLayer("tuong-duong", `<rect class="dim" width="1800" height="1900" fill="#12060c"/><g class="forge"><circle class="heat" r="330" fill="url(#kd-heat)"/><g class="one">${Art.weapons.heavy}</g><g class="two"><g class="sb">${Art.parts.saberBase}</g><g class="st">${Art.parts.saberTip}</g></g><g class="three"><g class="wb">${Art.parts.swordBase}</g><g class="wt">${Art.parts.swordTip}</g></g><g class="spark">${Array.from({ length: 14 }, (_, i) => `<path d="M0-40V-${120 + (i * 37) % 90}" transform="rotate(${i * 25.7})" stroke="#ffe9a0" stroke-width="6" stroke-linecap="round"/>`).join("")}</g>${[["Vũ Mục di thư", -1], ["Cửu Âm Chân Kinh", 1]].map(([name, side]) => `<g class="scroll" data-side="${side}"><path d="M-150-34H150V34H-150Z" fill="#f8efcf"/><path d="M-162-44H-140V44H-162ZM140-44H162V44H140Z" fill="#8e2018"/><text y="11" text-anchor="middle" font-size="31" font-weight="700" font-family="Phudu, sans-serif" fill="#14161c">${name}</text></g>`).join("")}</g><defs><radialGradient id="kd-heat"><stop offset="0" stop-color="#ffd34d" stop-opacity=".95"/><stop offset=".45" stop-color="#f0651f" stop-opacity=".6"/><stop offset="1" stop-color="#d1321a" stop-opacity="0"/></radialGradient></defs>`);
      fxLayer("hiep-khach", [...POEM].map((ch) => `<text text-anchor="middle" dominant-baseline="central" fill="#fff" stroke="#0a3550" stroke-width="12" stroke-linejoin="round" paint-order="stroke" font-family="Yuji KD, serif">${ch}</text>`).join(""));
    }
    scenes.forEach((s) => { if (s.fx) { s.fx.setAttribute("viewBox", box); s.fx.setAttribute("preserveAspectRatio", "none"); } });
  }

  function runFx(s) {
    if (!s.fx) return;
    const b = s.b, svg = s.fx;
    if (s.id === "xa-dieu") {
      const [A, B, C] = tall ? [[735, 1455], [905, 1260], [600, 1010]] : [[1190, 690], [1540, 520], [1330, 250]];
      const t = clamp((b - 1.1) / 0.6), fall = clamp((b - 1.72) / 0.7), p = quad(A, B, C, t), q = quad(A, B, C, Math.max(0, t - 0.03));
      const ang = Math.atan2(p[1] - q[1], p[0] - q[0]) * 180 / Math.PI, drop = fall * fall * 760;
      $(".arrow", svg).setAttribute("transform", `translate(${p[0]} ${p[1] + drop}) rotate(${t > 0 ? ang : -40}) scale(${tall ? 0.8 : 0.9})`);
      $(".arrow", svg).style.opacity = t > 0 && fall < 1 ? 1 : 0;
      $$(".bird", svg).forEach((g, k) => {
        const at = k ? 1 : 0.55, home = quad(A, B, C, at), hit = t >= at - 0.01, flap = Math.sin(performance.now() / 260 + k * 2) * 0.22;
        const x = home[0] + (hit ? 0 : (k ? -1 : 1) * (1 - clamp(b)) * 160), y = home[1] - 10 + (hit ? drop : Math.sin(performance.now() / 700 + k) * 10);
        g.setAttribute("transform", `translate(${x} ${y}) rotate(${hit ? 30 + fall * 200 : -8}) scale(${(k ? -1 : 1) * 1.05} ${hit ? 0.8 : 0.85 + flap})`);
        g.style.opacity = fall >= 1 ? 0 : 1;
      });
    }
    if (s.id === "than-dieu") {
      const n = clamp((b - 3) / 0.86) * 16, g = $(".moon", svg), show = b > 2.95 && b < 4.1;
      g.style.opacity = show ? 1 : 0; g.style.transition = "opacity .4s";
      g.setAttribute("transform", tall ? "translate(450 960)" : "translate(1240 330)");
      const phase = n >= 16 ? 0.5 : (n % 1), k = Math.cos(phase * Math.PI * 2) * 78, side = phase < 0.5;
      // Lit part of the moon: one half circle plus an ellipse edge.
      $("mask path", svg).setAttribute("d", `M0-78A78 78 0 0 ${side ? 1 : 0} 0 78A${Math.abs(k)} 78 0 0 ${(k > 0) === side ? 0 : 1} 0-78Z`);
      $(".moon text", svg).textContent = `Năm thứ ${Math.min(16, Math.floor(n) + 1)}`;
    }
    if (s.id === "tuong-duong") forge(svg, b);
    if (s.id === "hiep-khach") poem(svg, b);
  }

  function forge(svg, b) {
    const show = clamp((b - 0.85) / 0.25), g = $(".forge", svg);
    $(".dim", svg).style.opacity = show * 0.62;
    g.setAttribute("transform", tall ? "translate(450 1330) scale(1.25)" : "translate(1250 590) scale(1.55)");
    g.style.opacity = show;
    const melt = clamp((b - 1.55) / 0.5), clash = clamp((b - 3.05) / 0.35), broke = clamp((b - 3.4) / 0.45);
    const e = ease(melt), swing = clash < 1 ? clash ** 3 : 1;
    const part = (sel, tf, o = 1) => { const n = $(sel, svg); n.setAttribute("transform", tf); n.style.opacity = o; };
    part(".one", `translate(0 ${(1 - show) * -160}) scale(${1 + melt * 0.12})`, 1 - clamp((melt - 0.2) / 0.4));
    part(".heat", "", Math.sin(melt * Math.PI) + (clash >= 1 ? 0.5 * (1 - broke) : 0) + 0.12);
    const o = clamp((melt - 0.35) / 0.4), gap = 86 * e, tilt = 24 * swing;
    part(".two", `translate(${-gap + swing * 14} ${swing * 20}) rotate(${tilt - (1 - swing) * clash * 12})`, o);
    part(".three", `translate(${gap - swing * 14} ${swing * 20}) rotate(${-tilt + (1 - swing) * clash * 12})`, o);
    part(".st", `translate(${broke * 130} ${broke * broke * 190 - Math.sin(broke * Math.PI) * 130}) rotate(${broke * 150})`, 1 - clamp((broke - 0.8) / 0.2) * 0.6);
    part(".wt", `translate(${-broke * 130} ${broke * broke * 190 - Math.sin(broke * Math.PI) * 130}) rotate(${-broke * 150})`, 1 - clamp((broke - 0.8) / 0.2) * 0.6);
    part(".spark", `translate(0 -60) scale(${clash >= 1 ? 0.6 + broke * 1.6 : 0})`, clash >= 1 ? 1 - broke : 0);
    $$(".scroll", svg).forEach((n) => { const side = Number(n.dataset.side), k = ease((broke - 0.3) / 0.7); n.setAttribute("transform", `translate(${side * (tall ? 0 : 60)} ${(side < 0 ? 60 : 160) - k * 120 + 40}) scale(${(0.3 + k * 0.7) * 1.08})`); n.style.opacity = k; });
  }

  function poem(svg, b) {
    const t = clamp((b - 1.75) / 0.9), show = clamp((b - 0.9) / 0.3), chars = $$("text", svg);
    const [ox, oy, gx, gy, size] = tall ? [700, 920, 88, 82, 76] : [vw < vh ? 1290 : 1500, 330, 92, 84, 78];
    const [cx, cy, R] = tall ? [450, 1180, 1.15] : [vw < vh ? 1090 : 1240, 520, 1.1];
    chars.forEach((n, i) => {
      const col = Math.floor(i / 5), row = i % 5, k = ease(clamp(t * 1.6 - i * 0.03)), u = i / (chars.length - 1);
      // Target: a seated breath circuit, up the back and down the front.
      const a = -Math.PI / 2 + u * Math.PI * 2 + clamp(b - 2.4, 0, 1) * 1.4;
      const tx = cx + Math.cos(a) * 170 * R, ty = cy + Math.sin(a) * 215 * R, x0 = ox - col * gx, y0 = oy + row * gy;
      const x = x0 + (tx - x0) * k, y = y0 + (ty - y0) * k - Math.sin(k * Math.PI) * 120;
      n.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(k * (a * 180 / Math.PI + 90)).toFixed(1)}) scale(${(1 - k * 0.3).toFixed(3)})`);
      n.setAttribute("font-size", size);
      n.style.opacity = show; n.style.fill = k > 0.6 ? "#ffd86b" : "#fff";
    });
  }

  /* Hoa Son: names sit on the five painted peaks. */
  const PEAKS = { p: [[0.5, 0.5], [0.84, 0.62], [0.17, 0.6], [0.7, 0.71], [0.31, 0.73]], l: [[0.5, 0.43], [0.78, 0.565], [0.22, 0.545], [0.64, 0.655], [0.36, 0.665]] };
  const peaks = $(".peaks");
  function placePeaks() {
    if (!live) return;
    const s = scene("hoa-son");
    Object.assign(peaks.style, { width: `${s.artW}px`, height: `${s.artH}px`, marginLeft: `${s.shift - s.artW / 2}px` });
    $$(".peak", peaks).forEach((li, i) => { const [x, y] = PEAKS[tall ? "p" : "l"][i]; const side = (s.artW - vw) / 2; li.style.left = `${clamp(x * s.artW, side + 76, side + vw - 76)}px`; li.style.top = `${y * 100}%`; });
  }

  function onBeat(s, on) {
    const beat = s.beats[on], fx = beat?.dataset.fx;
    if (s.id === "hoa-son") {
      if (beat?.dataset.peaks) peaks.dataset.show = beat.dataset.peaks; else delete peaks.dataset.show;
      $$(".peak", peaks).forEach((li, i) => $(".old", li).classList.toggle("gone", beat?.dataset.out === String(i)));
    }
    $$(".zither, .dice, .verdict", s.el).forEach((toy) => toy.classList.toggle("toy-on", Boolean(fx) && { zither: "zither", dice: "dice", blade: "verdict" }[fx] === toy.classList[0]));
  }

  /* ---------- Seven-string zither (Karplus-Strong pluck) ---------- */
  const zither = $(".zither"), stringBtns = $$("button", zither), NOTES = [196, 220, 261.63, 293.66, 329.63, 392, 440];
  const wobble = NOTES.map(() => 0);
  let audio = null, buffers = [], shaking = false;
  function pluck(i) {
    wobble[i] = 1; if (!shaking) { shaking = true; requestAnimationFrame(shake); }
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === "suspended") audio.resume();
      if (!buffers[i]) {
        const rate = audio.sampleRate, n = Math.round(rate / NOTES[i]), buf = audio.createBuffer(1, rate * 3, rate), d = buf.getChannelData(0), ring = Float32Array.from({ length: n }, () => Math.random() * 2 - 1);
        for (let k = 0; k < 3; k++) for (let j = 0; j < n; j++) ring[j] = (ring[j] + ring[(j + 1) % n]) / 2;
        for (let j = 0, p = 0; j < d.length; j++) { d[j] = ring[p] * 0.8; ring[p] = (ring[p] + ring[(p + 1) % n]) * 0.4985; p = (p + 1) % n; }
        buffers[i] = buf;
      }
      const src = audio.createBufferSource(), gain = audio.createGain();
      src.buffer = buffers[i]; gain.gain.setValueAtTime(0.5, audio.currentTime); gain.gain.linearRampToValueAtTime(0, audio.currentTime + 2.9);
      src.connect(gain).connect(audio.destination); src.start();
    } catch (error) { /* No audio device: the strings still move. */ }
  }
  function drawStrings() {
    const w = zither.offsetWidth, h = zither.offsetHeight, svg = $("svg", zither), t = performance.now();
    if (!w) return;
    svg.setAttribute("viewBox", `0 0 ${w} ${h}`); svg.setAttribute("preserveAspectRatio", "none");
    if (!svg.childElementCount) svg.innerHTML = NOTES.map((n, i) => `<path stroke-width="${(3.4 - i * 0.35).toFixed(2)}"/>`).join("");
    [...svg.children].forEach((p, i) => { const y = h * (i + 0.5) / 7, d = Math.sin(t / 14 + i) * wobble[i] * 11; p.setAttribute("d", `M0 ${y}Q${w / 2} ${y + d * 2} ${w} ${y}`); });
  }
  function shake() {
    let busy = false;
    wobble.forEach((v, i) => { wobble[i] = v * 0.955; if (wobble[i] > 0.02) busy = true; else wobble[i] = 0; });
    drawStrings();
    if (busy) requestAnimationFrame(shake); else shaking = false;
  }
  let lastString = -1;
  const stringAt = (e) => { const r = zither.getBoundingClientRect(); return e.clientY < r.top || e.clientY > r.bottom ? -1 : clamp(Math.floor((e.clientY - r.top) / r.height * 7), 0, 6); };
  zither.addEventListener("pointerdown", (e) => { lastString = stringAt(e); if (lastString >= 0) pluck(lastString); });
  zither.addEventListener("pointermove", (e) => { if (e.pointerType !== "mouse" || e.buttons) { const i = stringAt(e); if (i >= 0 && i !== lastString) { lastString = i; pluck(i); } } });
  stringBtns.forEach((btn, i) => btn.addEventListener("click", (e) => { if (e.detail === 0) pluck(i); }));

  /* ---------- Loaded dice: he always wins ---------- */
  const dice = $(".dice"), cubes = $$(".cubes i", dice), say = $(".say", dice);
  const PIPS = { 1: [[50, 50]], 2: [[27, 27], [73, 73]], 3: [[25, 25], [50, 50], [75, 75]], 4: [[27, 27], [73, 27], [27, 73], [73, 73]], 5: [[25, 25], [75, 25], [50, 50], [25, 75], [75, 75]], 6: [[27, 22], [73, 22], [27, 50], [73, 50], [27, 78], [73, 78]] };
  const face = (cube, n) => cube.style.setProperty("--pips", PIPS[n].map(([x, y]) => `radial-gradient(circle at ${x}% ${y}%, ${n === 1 || n === 4 ? "#d1402b" : "#14161c"} 0 9%, transparent 10.5%)`).join(","));
  const TAUNTS = ["Bạn được 7 điểm. Vi Tiểu Bảo gieo ba con sáu.", "Gieo lại à? Vi Tiểu Bảo vẫn ba con sáu.", "Ba con sáu nữa. Gã bảo hôm nay đỏ.", "Bạn thua sạch. Gã mời bạn chầu rượu."];
  let rolls = 0;
  [2, 4, 1].forEach((n, i) => face(cubes[i], n));
  dice.addEventListener("click", () => {
    cubes.forEach((c) => { c.classList.remove("roll"); void c.offsetWidth; c.classList.add("roll"); });
    say.textContent = "Đang gieo…";
    const text = TAUNTS[rolls++ % TAUNTS.length];
    setTimeout(() => { cubes.forEach((c) => face(c, 6)); say.textContent = text; }, reduced ? 0 : 420);
  });

  $$(".verdict button").forEach((btn) => btn.addEventListener("click", () => {
    $$(".verdict button").forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
    $(".verdict p").textContent = btn.dataset.cut === "yes"
      ? "Bạn chém. Miêu Nhược Lan mất cha, vì tay người nàng yêu. Còn Kim Dung thì dừng bút trước nhát đao, không bao giờ cho biết."
      : "Bạn dừng tay. Hồ Phỉ có thể chết ngay trên vách tuyết. Còn Kim Dung thì dừng bút trước nhát đao, không bao giờ cho biết.";
  }));

  /* ---------- Weather ---------- */
  const sky = $(".weather"), wctx = sky.getContext("2d");
  const WEATHER = {
    leaf: { n: 26, c: ["#bfe08a", "#8fcf6f", "#e4e79a"], v: [0.5, 1.1], w: 0.9, s: [5, 10], shape: "leaf" },
    ash: { n: 34, c: ["#2a1418", "#f6b04a", "#f3d9a0"], v: [-0.7, 0.5], w: 1.2, s: [1.5, 3.5], shape: "dot" },
    snow: { n: 60, c: ["#ffffff", "#e9f3f8"], v: [0.7, 1.7], w: 0.5, s: [1.5, 4.5], shape: "dot" },
    ember: { n: 44, c: ["#ffd34d", "#f58220", "#ff6a2a"], v: [-2.2, -0.8], w: 0.5, s: [1.5, 3.5], shape: "dot" },
    sand: { n: 34, c: ["#fff0b8", "#a8661b"], v: [-0.1, 0.3], w: 3.4, s: [1, 2.4], shape: "streak" },
    petal: { n: 26, c: ["#ffe3dc", "#c8463c", "#ffffff"], v: [0.5, 1.1], w: 0.8, s: [4, 7], shape: "leaf" }
  };
  let flakes = [], kind = null, weatherOn = true, wW = 0, wH = 0, looping = false;
  function sizeWeather() { if (!live) return; const r = Math.min(devicePixelRatio || 1, 2); wW = vw; wH = vh; sky.width = wW * r; sky.height = wH * r; wctx.setTransform(r, 0, 0, r, 0, 0); }
  function setWeather(name) {
    if (!live) return;
    kind = WEATHER[name] || null;
    flakes = kind ? Array.from({ length: Math.round(kind.n * (tall ? 1 : 1.7)) }, () => ({ x: Math.random() * wW, y: Math.random() * wH, z: Math.random(), a: Math.random() * 6, c: kind.c[Math.floor(Math.random() * kind.c.length)] })) : [];
    if (!looping) { looping = true; requestAnimationFrame(blow); }
  }
  function blow(t) {
    wctx.clearRect(0, 0, wW, wH);
    const birds = current?.id === "xa-dieu" && weatherOn;
    if (document.hidden || !weatherOn || (!kind && !birds)) { looping = false; return; }
    if (birds) runFx(current);
    flakes.forEach((f) => {
      const size = kind.s[0] + (kind.s[1] - kind.s[0]) * f.z;
      f.y += kind.v[0] + (kind.v[1] - kind.v[0]) * f.z; f.x += kind.w * (0.4 + f.z) + Math.sin(t / 900 + f.a) * 0.5;
      if (f.y > wH + 12) f.y = -12; if (f.y < -12) f.y = wH + 12; if (f.x > wW + 12) f.x = -12;
      wctx.fillStyle = f.c; wctx.globalAlpha = (0.45 + f.z * 0.5) * (f.y < wH * 0.42 && (tall || f.x < wW * 0.5) ? 0.22 : 1);
      wctx.beginPath();
      if (kind.shape === "dot") wctx.arc(f.x, f.y, size, 0, 7);
      else if (kind.shape === "streak") wctx.rect(f.x, f.y, size * 9, size * 0.7);
      else { const r = t / 700 + f.a; wctx.ellipse(f.x, f.y, size, size * 0.34 * (0.5 + Math.abs(Math.sin(r))), r, 0, 7); }
      wctx.fill();
    });
    wctx.globalAlpha = 1;
    requestAnimationFrame(blow);
  }
  function wake() { if (live && !looping && !document.hidden && weatherOn && (kind || current?.id === "xa-dieu")) { looping = true; requestAnimationFrame(blow); } }
  document.addEventListener("visibilitychange", wake);

  /* ---------- Threads between novels ---------- */
  const NOVELS = [
    ["viet-nu", "Việt nữ kiếm", "Xuân Thu"], ["thien-long", "Thiên long bát bộ", "1092"], ["xa-dieu", "Anh hùng xạ điêu", "1199"], ["than-dieu", "Thần điêu hiệp lữ", "1236"], ["y-thien", "Ỷ thiên đồ long ký", "1336"],
    ["hiep-khach", "Hiệp khách hành", "Minh"], ["tieu-ngao", "Tiếu ngạo giang hồ", "Minh"], ["bich-huyet", "Bích huyết kiếm", "1628"], ["loc-dinh", "Lộc đỉnh ký", "1668"],
    ["uyen-uong", "Uyên ương đao", "Thanh"], ["lien-thanh", "Liên thành quyết", "Thanh"], ["bach-ma", "Bạch mã khiếu tây phong", "Thanh"], ["thu-kiem", "Thư kiếm ân cừu lục", "Càn Long"], ["phi-ho", "Phi hồ ngoại truyện", "Càn Long"], ["tuyet-son", "Tuyết sơn phi hồ", "1780"]
  ];
  const THREADS = [
    ["Cửu Âm Chân Kinh", "Hoàng Thường viết kinh thời Bắc Tống, sau khi cả nhà bị giết. Hơn hai trăm năm sau người ta vẫn chém nhau vì nó.", {
      "xa-dieu": "Vương Trùng Dương thắng ở Hoa Sơn, giữ kinh. Mai Siêu Phong luyện sai, Quách Tĩnh học trọn, Âu Dương Phong luyện ngược hóa điên.",
      "than-dieu": "Vương Trùng Dương khắc một phần kinh trên trần Cổ Mộ; Dương Quá, Tiểu Long Nữ học được.",
      "y-thien": "Kinh giấu trong Ỷ thiên kiếm. Chu Chỉ Nhược lấy ra, luyện vội thành võ công âm độc." }],
    ["Thanh sắt nặng", "Một thanh kiếm cùn đổi ba đời chủ rồi hóa thành hai món binh khí cả võ lâm giành nhau.", {
      "than-dieu": "Dương Quá lấy Huyền thiết trọng kiếm trong mộ kiếm của Độc Cô Cầu Bại, về sau tặng Quách Tương.",
      "y-thien": "Kiếm được nung chảy trước khi Tương Dương mất, thành Đồ long đao và Ỷ thiên kiếm." }],
    ["Độc Cô Cầu Bại", "Người mạnh nhất chưa từng xuất hiện. Chỉ có kiếm và kiếm pháp của ông đi qua các đời.", {
      "than-dieu": "Dương Quá học cách dùng kiếm nặng từ di vật và con chim của ông.",
      "tieu-ngao": "Độc Cô Cửu Kiếm qua Phong Thanh Dương tới tay Lệnh Hồ Xung.",
      "loc-dinh": "Sư Trừng Quan nhắc ông và Lệnh Hồ Xung như chuyện người xưa." }],
    ["Cửu Dương Chân Kinh", "Viết vào kẽ dòng bộ Lăng già kinh ở Thiếu Lâm. Ba người nghe được, thành gốc của ba dòng võ học.", {
      "than-dieu": "Kinh bị trộm ở cuối truyện, giấu trong bụng một con vượn.",
      "y-thien": "Quách Tương và Trương Tam Phong mỗi người nhớ một phần, lập Nga Mi và Võ Đang. Trương Vô Kỵ luyện trọn." }],
    ["Cái Bang", "Hàng Long thập bát chưởng và cây gậy đánh chó truyền từ bang chủ này sang bang chủ khác.", {
      "thien-long": "Kiều Phong làm bang chủ, rồi rời bang vì là người Khiết Đan.",
      "xa-dieu": "Hồng Thất Công dạy Hàng Long cho Quách Tĩnh, trao gậy cho Hoàng Dung.",
      "than-dieu": "Lỗ Hữu Cước rồi Gia Luật Tề giữ bang.",
      "y-thien": "Bang chủ Sử Hỏa Long chỉ còn biết 12 trong 18 chưởng.",
      "loc-dinh": "Bang suy yếu vì tranh chấp bên trong.",
      "tuyet-son": "Còn một nhánh tên Hưng Hán Cái Bang." }],
    ["Dịch Cân Kinh", "Bộ nội công trấn tự của Thiếu Lâm. Người cố lấy thì hỏng, người vô tình lại thành.", {
      "thien-long": "A Châu trộm kinh, Du Thản Chi vô tình luyện thành.",
      "y-thien": "Được xếp ngang với Cửu Dương Chân Kinh.",
      "tieu-ngao": "Phương Chứng đại sư truyền cho Lệnh Hồ Xung để cứu mạng.",
      "loc-dinh": "Muốn luyện Nhất chỉ thiền phải có nền Dịch Cân Kinh." }],
    ["Họ Đoàn Đại Lý", "Dòng vua học võ rồi đi tu, truyền Nhất Dương Chỉ qua bốn bộ truyện.", {
      "thien-long": "Đoàn Dự, người duy nhất dùng đủ Lục mạch thần kiếm, lên ngôi vua Đại Lý.",
      "xa-dieu": "Cháu nội ông là Nam Đế, về sau thành Nhất Đăng đại sư.",
      "than-dieu": "Nhất Đăng vẫn còn sống, vào ngũ tuyệt lần nữa.",
      "y-thien": "Con cháu các đệ tử ông, Chu Trường Linh và Võ Liệt, lại là kẻ lừa Vô Kỵ." }],
    ["Việt nữ kiếm", "Sợi dây dài nhất: từ một cô bé chăn dê tới đại hiệp Quách Tĩnh, hơn một nghìn sáu trăm năm.", {
      "viet-nu": "A Thanh ngộ kiếm pháp từ vượn trắng.",
      "xa-dieu": "Hàn Tiểu Oanh trong Giang Nam thất quái dạy lại cho Quách Tĩnh." }],
    ["Sấm Vương Lý Tự Thành", "Người vào Bắc Kinh năm 1644, và cái bóng của ông phủ lên trăm năm sau.", {
      "bich-huyet": "Viên Thừa Chí giúp ông lật đổ nhà Minh, rồi thất vọng.",
      "loc-dinh": "Ông vẫn sống ở đời Khang Hy, là cha của A Kha.",
      "tuyet-son": "Kho báu của ông và án oan bốn vệ sĩ Hồ, Miêu, Phạm, Điền gây ra tất cả." }]
  ];
  const chips = $(".chips"), loom = $(".loom"), loomList = $("ol", loom), loomPath = $("svg", loom);
  chips.innerHTML = THREADS.map((t, i) => `<button type="button" aria-pressed="false" data-i="${i}">${t[0]}</button>`).join("");
  function pickThread(i) {
    $$("button", chips).forEach((b, k) => b.setAttribute("aria-pressed", String(k === i)));
    $(".thread-note").textContent = THREADS[i][1];
    const stops = THREADS[i][2];
    loomList.innerHTML = NOVELS.map(([id, name, when], k) => `<li class="${stops[id] ? "hit" : ""}" style="--x:${stops[id] ? 4 + (k * 7) % 20 : 13}"><i></i><div><b>${name}</b><small>${when}</small>${stops[id] ? `<p>${stops[id]}</p>` : ""}</div></li>`).join("");
    drawLoom(true);
  }
  function drawLoom(animate) {
    const box = loom.getBoundingClientRect();
    const pts = $$(".hit i", loom).map((el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2 - box.left, r.top + r.height / 2 - box.top]; });
    if (!pts.length || !box.width) return;
    let d = `M${pts[0]}`;
    for (let k = 1; k < pts.length; k++) { const [a, b] = [pts[k - 1], pts[k]], m = (b[1] - a[1]) / 2; d += `C${a[0]} ${a[1] + m} ${b[0]} ${b[1] - m} ${b[0]} ${b[1]}`; }
    loomPath.innerHTML = `<path d="${d}"/>`;
    const path = $("path", loomPath);
    if (animate && live && path.animate) { const len = path.getTotalLength(); path.style.strokeDasharray = len; path.animate([{ strokeDashoffset: len }, { strokeDashoffset: 0 }], { duration: 1100, easing: "cubic-bezier(.16,1,.3,1)" }); }
  }
  chips.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) { pickThread(Number(b.dataset.i)); b.scrollIntoView({ inline: "center", block: "nearest", behavior: live ? "smooth" : "auto" }); } });

  /* ---------- Weapons ---------- */
  const ARMS = [
    ["heavy", "Huyền thiết trọng kiếm", "Hai lưỡi đều cùn, mũi tròn, nặng 64 cân. Màu đen, sâu bên trong ánh đỏ.", "Độc Cô Cầu Bại, Dương Quá, Quách Tương", "#5b9cc4", "#14161c"],
    ["saber", "Đồ long đao", "Nặng hơn trăm cân, lửa lớn không làm gì được. Trong đao giấu binh thư Vũ Mục di thư.", "Quách Phá Lỗ, Tạ Tốn, Chu Chỉ Nhược, Trương Vô Kỵ", "#d1402b", "#fff"],
    ["sword", "Ỷ thiên kiếm", "Kiếm rất dài, cắt sắt như bùn. Trong kiếm giấu Cửu Âm Chân Kinh.", "Quách Tương, Diệt Tuyệt sư thái, Triệu Mẫn, Chu Chỉ Nhược", "#0f3b6b", "#fff"],
    ["staff", "Đả cẩu bổng", "Gậy trúc xanh như ngọc. Bang chúng Cái Bang thấy gậy như thấy bang chủ.", "Kiều Phong, Hồng Thất Công, Hoàng Dung, Lỗ Hữu Cước, Gia Luật Tề", "#f3dfa0", "#14161c"],
    ["snake", "Kim Xà kiếm", "Cả thanh là một con rắn vàng: đuôi cuộn thành chuôi, lưỡi rắn chẻ đôi làm mũi.", "Ngũ Độc giáo, Hạ Tuyết Nghi, Viên Thừa Chí", "#17594f", "#fff"],
    ["blood", "Huyết đao", "Thép mềm uốn như rắn sống, lưỡi đỏ sẫm. Chủ cũ tin rằng đêm trăng tròn phải tế đao bằng đầu người.", "Huyết đao lão tổ, Địch Vân", "#f7f8f4", "#14161c"],
    ["pair", "Uyên ương đao", "Một dài, một ngắn. Bí mật vô địch thiên hạ giấu trong đao chỉ là bốn chữ nhân giả vô địch.", "Viên Quán Nam và Tiêu Trung Tuệ", "#e58f86", "#14161c"],
    ["token", "Thánh hỏa lệnh", "Mười hai tấm lệnh bài Minh giáo từ Ba Tư. Đồ long đao chém không đứt.", "Minh giáo, ba sứ giả Ba Tư, Trương Vô Kỵ", "#8e2018", "#fff"]
  ];
  const rack = $(".rack");
  rack.innerHTML = ARMS.map(([key, name, text, owners, c, t]) => `<article class="weapon" style="--c:${c};--t:${t}"><svg viewBox="-150 -300 300 600" role="img" aria-label="Hình vẽ ${name}">${Art.weapons[key]}</svg><div><h3>${name}</h3><p>${text}</p><p class="owners">Qua tay ${owners}.</p></div></article>`).join("");
  const slide = (dir) => rack.scrollBy({ left: dir * rack.firstElementChild.offsetWidth, behavior: live ? "smooth" : "auto" });
  $$(".arms-nav button").forEach((b) => b.addEventListener("click", () => slide(Number(b.dataset.dir))));
  rack.addEventListener("keydown", (e) => { if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); slide(e.key === "ArrowRight" ? 1 : -1); } });

  /* ---------- Secret books ---------- */
  const BOOKS = [
    ["九陰真經", "Cửu Âm Chân Kinh", "Bách khoa toàn thư võ học, có đủ nội công, quyền, chưởng, kiếm, khinh công. Hoàng Thường viết sau khi mất cả nhà.", "Luyện sai thì thành Cửu Âm Bạch Cốt Trảo. Luyện ngược thì vô địch, rồi điên.", "#0f3b6b", "94%"],
    ["九陽真經", "Cửu Dương Chân Kinh", "Nội lực tự sinh không dứt, trăm thứ độc không hại được. Viết trong kẽ dòng một bộ kinh Phật.", "Giác Viễn thuộc làu mà không qua được ải cuối. Chỉ Trương Vô Kỵ luyện trọn.", "#eeb02c", "88%"],
    ["葵花寶典", "Quỳ Hoa Bảo Điển", "Một thái giám viết. Võ công lấy nhanh làm gốc, nhanh tới mức thấy sơ hở cũng không kịp đánh.", "Trang đầu ghi: muốn luyện thần công, phải cầm dao tự cung.", "#e58f86", "76%"],
    ["辟邪劍譜", "Tịch Tà kiếm phổ", "72 đường kiếm của Lâm Viễn Đồ, chép trên một tấm cà sa giấu ở nhà cũ họ Lâm. Cùng gốc với Quỳ Hoa Bảo Điển.", "Cả nhà họ Lâm bị diệt vì nó. Nhạc Bất Quần và Lâm Bình Chi luyện thành, và mất hết.", "#3a1a12", "84%"],
    ["易筋經", "Dịch Cân Kinh", "Nội công trấn tự Thiếu Lâm, tương truyền của Đạt Ma. Có mặt trong bốn bộ truyện.", "Càng cố càng khó thành. Du Thản Chi không biết đó là kinh gì mà luyện được.", "#17594f", "70%"],
    ["北冥神功", "Bắc Minh thần công", "Hút nội lực người khác làm của mình. Đoàn Dự tìm được cuộn lụa 36 hình trong động Lang Hoàn.", "Dòng sai lệch của nó là Hóa công đại pháp và Hấp tinh đại pháp, hại cả người dùng.", "#5b9cc4", "80%"],
    ["太玄經", "Thái Huyền kinh", "Giấu trong bài thơ Hiệp khách hành của Lý Bạch, khắc trên vách đá đảo hoang.", "Người biết chữ kẹt lại trên đảo hàng chục năm. Chỉ người mù chữ luyện xong.", "#f3dfa0", "66%"],
    ["連城訣", "Liên thành quyết", "Bộ kiếm quyết mở ra một kho báu thời Nam triều.", "Ba đồ đệ giết thầy để giành. Cuối cùng ai chạm vào kho báu cũng hóa điên vì độc.", "#14161c", "90%"]
  ];
  const shelf = $(".books"), panel = $(".open-book"), LIGHT = ["#eeb02c", "#e58f86", "#f3dfa0", "#5b9cc4"];
  shelf.innerHTML = BOOKS.map(([han, name, , , c, h], i) => `<button type="button" role="tab" id="book-${i}" aria-controls="book-panel" aria-label="${name}" style="--c:${c};--h:${h};--t:${LIGHT.includes(c) ? "#14161c" : "#fff"}">${han}</button>`).join("");
  function openBook(i, focus) {
    $$("button", shelf).forEach((b, k) => { b.setAttribute("aria-selected", String(k === i)); b.tabIndex = k === i ? 0 : -1; if (focus && k === i) b.focus(); });
    const [, name, text, price] = BOOKS[i];
    panel.setAttribute("aria-labelledby", `book-${i}`);
    panel.innerHTML = `<h3>${name}</h3><div><p>${text}</p><p class="price">${price}</p></div>`;
  }
  shelf.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) openBook(Number(b.id.slice(5))); });
  shelf.addEventListener("keydown", (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); openBook((Number(document.activeElement.id.slice(5)) + d + BOOKS.length) % BOOKS.length, true); } });

  /* ---------- Lookup ---------- */
  const KINDS = [["p", "Nhân vật"], ["a", "Võ công"], ["i", "Binh khí, bảo vật"], ["s", "Môn phái"]];
  const nameOf = Object.fromEntries(NOVELS.map(([id, name]) => [id, name]));
  const fold = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase();
  const kinds = $(".kinds"), search = $("#kd-search"), novel = $("#kd-novel"), cards = $(".cards"), more = $(".more"), count = $(".count");
  let all = null, pickKind = "p", limit = 24;
  kinds.innerHTML = KINDS.map(([k, name]) => `<button type="button" data-k="${k}" aria-pressed="${k === "p"}">${name}</button>`).join("");
  novel.insertAdjacentHTML("beforeend", NOVELS.map(([id, name]) => `<option value="${id}">${name}</option>`).join(""));
  function list() {
    if (!all) return;
    const q = fold(search.value.trim());
    // Search looks at names in every group; without a query, only the chosen group shows.
    const found = all.filter((c) => (q ? c.key.includes(q) : c.k === pickKind) && (!novel.value || c.w.includes(novel.value)));
    if (q) found.sort((a, b) => (b.k === pickKind) - (a.k === pickKind) || b.key.startsWith(q) - a.key.startsWith(q));
    count.textContent = found.length ? `${found.length} kết quả` : "Không tìm thấy. Thử tên ngắn hơn hoặc chọn “Tất cả 15 bộ”.";
    cards.innerHTML = found.slice(0, limit).map((c) => `<details><summary><b>${esc(c.n)}</b><span lang="zh-Hant">${esc(c.h)}</span><small>${esc(c.k === "p" ? c.r : c.w.map((w) => nameOf[w]).filter(Boolean).slice(0, 4).join(", "))}</small></summary><p>${esc(c.t)}</p>${c.f ? `<p><strong>Kết cục:</strong> ${esc(c.f)}</p>` : ""}${c.k === "p" ? `<p><strong>Xuất hiện:</strong> ${esc(c.w.map((w) => nameOf[w]).filter(Boolean).join(", "))}</p>` : ""}</details>`).join("");
    more.hidden = found.length <= limit;
  }
  async function loadCards() {
    if (all) return;
    count.textContent = "Đang mở sổ giang hồ…";
    try {
      const res = await fetch(DATA);
      if (!res.ok) throw new Error(res.status);
      // Main characters have cards in more novels and longer text, so they come first.
      all = (await res.json()).map((c) => ({ ...c, key: fold(c.n) })).sort((a, b) => b.w.length * 260 + b.t.length - a.w.length * 260 - a.t.length);
      list();
    } catch (error) {
      all = null;
      count.innerHTML = 'Chưa tải được dữ liệu. <button type="button" class="retry">Thử lại</button>';
      $(".retry").addEventListener("click", loadCards);
    }
  }
  const refresh = () => { limit = 24; list(); };
  search.addEventListener("input", refresh); novel.addEventListener("change", refresh);
  kinds.addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; pickKind = b.dataset.k; search.value = ""; $$("button", kinds).forEach((x) => x.setAttribute("aria-pressed", String(x === b))); refresh(); });
  more.addEventListener("click", () => { limit += 24; list(); });
  const watch = new IntersectionObserver((entries) => { if (entries.some((x) => x.isIntersecting)) { watch.disconnect(); loadCards(); } }, { rootMargin: "1500px" });
  watch.observe($(".index"));

  /* ---------- Closing couplet: first characters of 14 titles ---------- */
  const COUPLET = [
    [["飛", "tuyet-son", 2, "Phi hồ ngoại truyện"], ["雪", "tuyet-son", 0, "Tuyết sơn phi hồ"], ["連", "bach-ma", 2, "Liên thành quyết"], ["天", "thien-long", 0, "Thiên long bát bộ"], ["射", "xa-dieu", 0, "Anh hùng xạ điêu"], ["白", "bach-ma", 1, "Bạch mã khiếu tây phong"], ["鹿", "loc-dinh", 0, "Lộc đỉnh ký"]],
    [["笑", "tieu-ngao", 0, "Tiếu ngạo giang hồ"], ["書", "tuyet-son", 1, "Thư kiếm ân cừu lục"], ["神", "than-dieu", 0, "Thần điêu hiệp lữ"], ["俠", "hiep-khach", 0, "Hiệp khách hành"], ["倚", "y-thien", 0, "Ỷ thiên đồ long ký"], ["碧", "bich-huyet", 0, "Bích huyết kiếm"], ["鴛", "bach-ma", 3, "Uyên ương đao"]]
  ];
  $(".couplet").innerHTML = COUPLET.map((line) => `<div>${line.map(([ch, id, beat, name]) => `<a href="#${id}" data-beat="${beat}" aria-label="${name}" title="${name}">${ch}</a>`).join("")}</div>`).join("");

  /* ---------- Start ---------- */
  pickThread(0); openBook(0);
  layout(); frame();
  addEventListener("scroll", () => { ask(); wake(); }, { passive: true });
  let resizeTimer;
  addEventListener("resize", () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(() => { layout(); ask(); }, 120); });
  document.fonts?.ready.then(() => { layout(); ask(); });
  addEventListener("load", () => { layout(); if (location.hash) go(location.hash.slice(1)); ask(); });
})();
