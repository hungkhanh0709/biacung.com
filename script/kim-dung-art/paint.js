/* Painting tools for the Kim Dung page art. Runs in the browser (see render.js).
   Style: Song dynasty "blue and green" landscape, flat mineral colors with thin gold lines. */

const PIG = {
  azure: "#1c5f9e", azureDeep: "#0f3b6b", azureLight: "#5b9cc4",
  jade: "#2f8f78", jadeDeep: "#17594f", jadeLight: "#8cc4a4",
  cinnabar: "#d1402b", cinnabarDeep: "#8e2018", orpiment: "#eeb02c", ochre: "#b9772f",
  gold: "#e3c06a", ink: "#14161c", white: "#f3f5f2", rose: "#e58f86"
};

function makeRng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeNoise(rng) {
  const v = Array.from({ length: 512 }, () => rng() * 2 - 1);
  const one = (x) => {
    const i = Math.floor(x), f = x - i, s = f * f * (3 - 2 * f);
    return v[i & 511] * (1 - s) + v[(i + 1) & 511] * s;
  };
  return (x, oct = 3) => {
    let sum = 0, amp = 1, total = 0;
    for (let o = 0; o < oct; o++) { sum += one(x * 2 ** o + o * 37) * amp; total += amp; amp *= 0.5; }
    return sum / total;
  };
}

function mix(a, b, t) {
  const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const x = p(a), y = p(b);
  return "#" + x.map((c, i) => Math.round(c + (y[i] - c) * t).toString(16).padStart(2, "0")).join("");
}

function alpha(hex, a) {
  const n = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return `rgba(${n[0]},${n[1]},${n[2]},${a})`;
}

function vGrad(c, y0, y1, stops) {
  const g = c.createLinearGradient(0, y0, 0, y1);
  stops.forEach(([o, col]) => g.addColorStop(o, col));
  return g;
}

function smooth(c, pts, close) {
  c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2;
    c.quadraticCurveTo(pts[i][0], pts[i][1], mx, my);
  }
  const e = pts[pts.length - 1];
  c.lineTo(e[0], e[1]);
  if (close) c.closePath();
}

/* One peak: outline, color wash from top to foot, hanging texture strokes, gold rim. */
function peak(c, o) {
  const { x, base, w, h, top, mid, foot, rng, steep = 0.9, gold = 0.75, line = 1, dark = PIG.ink, lines = 1 } = o;
  const n = makeNoise(rng), N = 46;
  const lean = (rng() - 0.5) * w * 0.22;
  const half = (t, side) => {
    const shelf = Math.sin(t * 9 + side * 2) * 0.05 * t;
    return (w / 2) * (Math.pow(t, steep) + shelf) + n(t * 7 + side * 50, 4) * w * 0.085 * Math.sqrt(t);
  };
  const cx = (t) => x + lean * (1 - t) + n(t * 2 + 90, 2) * w * 0.05;
  const yAt = (t) => base - h * (1 - t);
  const L = [], R = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    L.push([cx(t) - half(t, 0) - w * 0.02, yAt(t)]);
    R.push([cx(t) + half(t, 1) + w * 0.02, yAt(t)]);
  }
  const outline = [...L.slice().reverse(), ...R];
  c.save();
  smooth(c, outline, true);
  c.fillStyle = vGrad(c, base - h, base, [[0, top], [0.42, mid], [1, foot]]);
  c.fill();
  c.clip();
  // Soft shade on the right side gives each peak volume.
  const g = c.createLinearGradient(x - w * 0.5, 0, x + w * 0.5, 0);
  g.addColorStop(0, "rgba(255,255,255,.16)"); g.addColorStop(0.45, "rgba(255,255,255,0)"); g.addColorStop(1, alpha(dark, 0.42));
  c.fillStyle = g;
  c.fillRect(x - w, base - h * 1.1, w * 2, h * 1.2);
  // Texture strokes fall from the ridge and fan out with the slope.
  const count = Math.round((w / 15) * lines);
  for (let k = 0; k < count; k++) {
    const s = (k + rng() * 0.8) / count * 2 - 1, t0 = 0.04 + Math.abs(s) * 0.25 + rng() * 0.3, t1 = Math.min(0.97, t0 + 0.2 + rng() * 0.5);
    const pts = [];
    for (let i = 0; i <= 12; i++) {
      const t = t0 + (t1 - t0) * (i / 12);
      pts.push([cx(t) + s * 0.92 * half(t, s > 0 ? 1 : 0) + n(t * 9 + k * 3, 2) * w * 0.022, yAt(t)]);
    }
    smooth(c, pts);
    const light = rng() < 0.28;
    c.strokeStyle = light ? alpha(PIG.gold, 0.42 * gold) : alpha(dark, 0.16 + rng() * 0.2);
    c.lineWidth = line * (light ? 1 : 1 + rng() * 2.4);
    c.lineCap = "round";
    c.stroke();
  }
  c.restore();
  smooth(c, outline);
  c.strokeStyle = alpha(dark, 0.5); c.lineWidth = 2.6 * line; c.stroke();
  c.save(); c.translate(-1.6 * line, -1.6 * line);
  smooth(c, outline);
  c.strokeStyle = alpha(PIG.gold, gold); c.lineWidth = 1.5 * line; c.stroke(); c.restore();
}

/* A massif: tall peaks behind, small ones in front. */
function massif(c, o) {
  const { x, base, w, h, n = 7, rng } = o, list = [];
  for (let i = 0; i < n; i++) {
    const s = i === 0 ? 0 : (rng() * 2 - 1), k = i === 0 ? 1 : (1 - Math.abs(s) * 0.55) * (0.35 + rng() * 0.5);
    list.push({ x: x + s * w * 0.5, h: h * k, w: w * (0.26 + rng() * 0.22) * (0.7 + k * 0.5) });
  }
  list.sort((a, b) => b.h - a.h);
  list.forEach((p) => peak(c, { ...o, x: p.x, h: p.h, w: p.w, base }));
}

function mist(c, W, y, h, color, a = 1) {
  c.fillStyle = vGrad(c, y - h, y + h, [[0, alpha(color, 0)], [0.5, alpha(color, a)], [1, alpha(color, 0)]]);
  c.fillRect(0, y - h, W, h * 2);
}

/* Mist bars with round ends, stacked like clouds on old folding screens. */
function cloud(c, x, y, w, color, a = 1, rng = Math.random, line = PIG.gold) {
  const h = Math.max(7, w * 0.034), rows = [];
  let cx = x, len = w * (0.5 + rng() * 0.2);
  for (let i = 0; i < 4; i++) { rows.push([cx - len / 2, y + (i - 1.5) * h, len]); const next = w * [1, 0.72, 0.4][Math.min(i, 2)] * (0.75 + rng() * 0.25); cx += (rng() - 0.5) * w * 0.36; len = next; }
  c.save(); c.globalAlpha = a;
  const path = new Path2D();
  rows.forEach(([rx, ry, rl]) => path.roundRect(rx, ry, rl, h * 1.02, h / 2));
  // Small hooks join each pair of bars.
  c.strokeStyle = alpha(line, 0.55); c.lineWidth = 2.4; c.stroke(path);
  c.fillStyle = color; c.fill(path);
  c.restore();
}

function disc(c, x, y, r, fill, ring) {
  c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = fill; c.fill();
  if (ring) { c.beginPath(); c.arc(x, y, r * 1.035, 0, 7); c.strokeStyle = ring; c.lineWidth = r * 0.012 + 1; c.stroke(); }
}

/* Sea drawn as rows of overlapping scales, the classic wave net. */
function waves(c, W, y0, y1, deep, light, line, size = 60) {
  c.fillStyle = vGrad(c, y0, y1, [[0, light], [1, deep]]); c.fillRect(0, y0, W, y1 - y0);
  let row = 0;
  for (let y = y0 + 4; y < y1 + size; row++) {
    const k = (y - y0) / (y1 - y0), s = size * (0.28 + k * 1.1);
    for (let x = (row % 2 ? 0 : -s) - s; x < W + s * 2; x += s * 2) {
      for (let r = 1; r > 0.3; r -= 0.27) {
        c.beginPath(); c.ellipse(x, y + s * 0.5, s * r, s * 0.5 * r, 0, Math.PI, 0);
        if (r === 1) { c.fillStyle = alpha(mix(light, deep, Math.min(1, k + 0.12)), 0.9); c.fill(); }
        c.strokeStyle = alpha(line, 0.16 + k * 0.34); c.lineWidth = 0.7 + k * 1.3; c.stroke();
      }
    }
    y += s * 0.36;
  }
}

/* Quiet river: long broken horizontal strokes. */
function river(c, W, y0, y1, top, bottom, line, rng) {
  c.fillStyle = vGrad(c, y0, y1, [[0, top], [1, bottom]]); c.fillRect(0, y0, W, y1 - y0);
  for (let i = 0; i < 110; i++) {
    const k = rng() ** 0.8, y = y0 + (y1 - y0) * k, len = W * (0.04 + rng() * 0.16) * (0.4 + k), x = rng() * W;
    c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x + len * 0.3, y - 3 * k, x + len * 0.6, y + 4 * k, x + len, y);
    c.strokeStyle = alpha(line, 0.12 + k * 0.3); c.lineWidth = 0.8 + k * 1.6; c.stroke();
  }
}

function pine(c, x, y, h, rng, leaf = PIG.jadeDeep, trunk = "#3a2519", rim = PIG.jadeLight) {
  const lean = (rng() - 0.4) * h * 0.4, pts = [];
  for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push([x + lean * t * t + Math.sin(t * 6 + x) * h * 0.035, y - h * t]); }
  c.lineCap = "round"; c.lineJoin = "round"; c.strokeStyle = trunk;
  for (let i = 0; i < 8; i++) { c.beginPath(); c.moveTo(...pts[i]); c.lineTo(...pts[i + 1]); c.lineWidth = h * 0.05 * (1.15 - i / 8); c.stroke(); }
  for (let b = 0; b < 8; b++) {
    const t = 0.42 + b * 0.083, p = pts[Math.min(8, Math.round(t * 8))], side = b % 2 ? 1 : -1, len = h * (0.36 - b * 0.03) * (0.8 + rng() * 0.4) * (b === 7 ? 0 : 1);
    const ex = p[0] + side * len, ey = p[1] - h * 0.02 + rng() * h * 0.05;
    c.beginPath(); c.moveTo(...p); c.quadraticCurveTo(p[0] + side * len * 0.5, p[1] + h * 0.03, ex, ey); c.lineWidth = h * 0.016; c.strokeStyle = trunk; c.stroke();
    for (let q = 0; q < 3; q++) {
      const qx = ex - side * len * 0.33 * q, qy = ey - h * 0.02 - q * h * 0.008, rw = h * (0.13 + rng() * 0.05), rh = h * 0.05;
      c.beginPath(); c.ellipse(qx, qy, rw, rh, 0, Math.PI, 0); c.quadraticCurveTo(qx, qy + rh * 0.7, qx - rw, qy); c.fillStyle = leaf; c.fill();
      for (let a = 1; a < 10; a++) { const an = Math.PI + (Math.PI * a) / 10; c.beginPath(); c.moveTo(qx, qy); c.lineTo(qx + Math.cos(an) * rw * 0.95, qy + Math.sin(an) * rh * 0.95); c.strokeStyle = alpha(rim, 0.5); c.lineWidth = Math.max(0.6, h * 0.003); c.stroke(); }
    }
  }
}

function bamboo(c, x, y, h, w, rng, col, leaf) {
  const lean = (rng() - 0.5) * h * 0.14, seg = 9;
  for (let i = 0; i < seg; i++) {
    const t0 = i / seg, t1 = (i + 1) / seg - 0.007, px = (t) => x + lean * t * t;
    c.beginPath(); c.moveTo(px(t0), y - h * t0); c.lineTo(px(t1), y - h * t1);
    c.strokeStyle = col; c.lineWidth = w * (1 - t0 * 0.45); c.lineCap = "butt"; c.stroke();
    c.beginPath(); c.moveTo(px(t0) - w * 0.22, y - h * t0); c.lineTo(px(t1) - w * 0.22, y - h * t1);
    c.strokeStyle = "rgba(255,255,255,.22)"; c.lineWidth = w * 0.16; c.stroke();
    c.beginPath(); c.moveTo(px(t1) - w * 0.6, y - h * t1); c.lineTo(px(t1) + w * 0.6, y - h * t1); c.strokeStyle = alpha(PIG.gold, 0.8); c.lineWidth = Math.max(1, w * 0.12); c.stroke();
    if (i > 2) for (let k = 0; k < 2; k++) leafSpray(c, px(t1), y - h * t1, w * (3.2 + rng() * 3), rng() < 0.5 ? -1 : 1, rng, leaf);
  }
}

function leafSpray(c, x, y, s, dir, rng, col) {
  for (let i = 0; i < 5; i++) {
    const a = (dir > 0 ? 0 : Math.PI) + dir * (0.15 + i * 0.22 + rng() * 0.15), L = s * (0.7 + rng() * 0.6), ox = x + dir * s * 0.35 * rng(), oy = y;
    const ex = ox + Math.cos(a) * L, ey = oy + Math.abs(Math.sin(a)) * L * 0.9, nx = -(ey - oy) * 0.1, ny = (ex - ox) * 0.1;
    c.beginPath(); c.moveTo(ox, oy); c.quadraticCurveTo((ox + ex) / 2 + nx, (oy + ey) / 2 + ny, ex, ey); c.quadraticCurveTo((ox + ex) / 2 - nx, (oy + ey) / 2 - ny, ox, oy);
    c.fillStyle = col; c.fill();
  }
}

/* Curved roof hall. (x, y) is the middle of the base line. */
function hall(c, x, y, w, o = {}) {
  const { tiers = 1, roof = PIG.orpiment, roofDark = "#a8661b", wall = PIG.cinnabar, wallDark = PIG.cinnabarDeep, line = PIG.gold, cols = 7, bodyH = 0.17 } = o;
  let bw = w, by = y;
  for (let t = 0; t < tiers; t++) {
    const bh = w * bodyH * (t ? 0.5 : 1), rh = bw * 0.17, e = bw * 0.64;
    c.fillStyle = vGrad(c, by - bh, by, [[0, wallDark], [0.4, wall], [1, wall]]); c.fillRect(x - bw / 2, by - bh, bw, bh);
    c.fillStyle = alpha(PIG.ink, 0.34);
    for (let i = 0; i < cols; i++) if (i % 2) c.fillRect(x - bw / 2 + (bw * i) / cols + bw * 0.012, by - bh * 0.78, bw / cols - bw * 0.024, bh * 0.78);
    c.fillStyle = PIG.jadeDeep; c.fillRect(x - bw / 2, by - bh, bw, bh * 0.16);
    const y0 = by - bh * 0.94, top = last(t, tiers) ? bw * 0.3 : bw * 0.39;
    c.beginPath(); c.moveTo(x - e, y0 - rh * 0.2); c.quadraticCurveTo(x - e * 0.72, y0 - rh * 0.02, x - top, y0 - rh); c.lineTo(x + top, y0 - rh); c.quadraticCurveTo(x + e * 0.72, y0 - rh * 0.02, x + e, y0 - rh * 0.2); c.quadraticCurveTo(x + e * 0.8, y0 + rh * 0.1, x + e * 0.6, y0 + rh * 0.08); c.lineTo(x - e * 0.6, y0 + rh * 0.08); c.quadraticCurveTo(x - e * 0.8, y0 + rh * 0.1, x - e, y0 - rh * 0.2); c.closePath();
    c.fillStyle = vGrad(c, y0 - rh, y0, [[0, roof], [1, roofDark]]); c.fill();
    c.save(); c.clip();
    for (let i = -22; i <= 22; i++) { c.beginPath(); c.moveTo(x + (top * i) / 22, y0 - rh); c.quadraticCurveTo(x + (top * 1.15 * i) / 22, y0 - rh * 0.4, x + (e * i) / 22, y0 + rh * 0.1); c.strokeStyle = alpha(PIG.ink, 0.26); c.lineWidth = Math.max(0.7, bw * 0.0028); c.stroke(); }
    c.restore();
    c.strokeStyle = line; c.lineWidth = Math.max(1, bw * 0.005); c.stroke();
    if (last(t, tiers)) {
      c.fillStyle = roofDark; c.fillRect(x - top - bw * 0.012, y0 - rh - bw * 0.02, top * 2 + bw * 0.024, bw * 0.024);
      [-1, 1].forEach((s) => { c.beginPath(); c.moveTo(x + s * (top + bw * 0.012), y0 - rh + bw * 0.004); c.quadraticCurveTo(x + s * (top + bw * 0.03), y0 - rh - bw * 0.05, x + s * (top - bw * 0.02), y0 - rh - bw * 0.055); c.lineTo(x + s * (top - bw * 0.025), y0 - rh); c.fill(); });
    }
    by = y0 - rh * 0.86; bw *= 0.74;
  }
}
function last(t, n) { return t === n - 1; }

/* Crenellated city wall with a gate tower. */
function rampart(c, x0, x1, y, h, col, dark, o = {}) {
  const s = h * 0.16;
  c.fillStyle = vGrad(c, y - h, y, [[0, col], [1, dark]]);
  c.beginPath(); c.moveTo(x0, y); c.lineTo(x0, y - h);
  for (let x = x0; x < x1; x += s * 2) { c.lineTo(x, y - h - s); c.lineTo(x + s * 1.2, y - h - s); c.lineTo(x + s * 1.2, y - h); c.lineTo(x + s * 2, y - h); }
  c.lineTo(x1, y); c.closePath(); c.fill();
  c.save(); c.clip(); c.strokeStyle = alpha(PIG.ink, 0.22); c.lineWidth = 1.2;
  let r = 0;
  for (let yy = y - h; yy < y; yy += s * 0.62, r++) { c.beginPath(); c.moveTo(x0, yy); c.lineTo(x1, yy); c.stroke(); for (let x = x0 + (r % 2) * s; x < x1; x += s * 2) { c.beginPath(); c.moveTo(x, yy); c.lineTo(x, yy + s * 0.62); c.stroke(); } }
  c.restore();
  if (o.gate) { const g = o.gate, w = h * 0.42; c.beginPath(); c.moveTo(g - w / 2, y); c.lineTo(g - w / 2, y - h * 0.4); c.arc(g, y - h * 0.4, w / 2, Math.PI, 0); c.lineTo(g + w / 2, y); c.fillStyle = o.gateFill || PIG.ink; c.fill(); c.strokeStyle = alpha(PIG.gold, 0.7); c.lineWidth = 2; c.stroke(); }
}

/* Clothed figure built from limbs and cloth. Feet at (0,0), about 200 units tall. */
function person(c, x, y, s, o) {
  const { robe = PIG.azure, inner = PIG.white, sash = PIG.cinnabar, skin = "#e9c6a2", hair = "knot", wind = 1, flip = 1, arms = [], lean = 0, cape, skirt = 1, hem = 34, back = false, shadow = true, empty } = o;
  c.save(); c.translate(x, y); c.scale(s * flip, s); c.lineJoin = "round"; c.lineCap = "round";
  const ink = PIG.ink, W = wind * 18, P = (d, f, st, lw = 1.6) => { const p = new Path2D(d); if (f) { c.fillStyle = f; c.fill(p); } if (st) { c.strokeStyle = st; c.lineWidth = lw; c.stroke(p); } };
  const rim = alpha(PIG.gold, 0.9), sh = -146, hx = lean;
  const sleeve = ([ex, ey, px, py, wide = 1], front) => {
    const sx = hx * 0.8 + (front ? 9 : -9), sy = sh + 4, cuff = 15 * wide;
    P(`M${sx - 8},${sy - 5} Q${sx + (ex - sx) * 0.5},${sy + (ey - sy) * 0.4 - 9} ${ex},${ey - 7} Q${(ex + px) / 2},${(ey + py) / 2 - 7} ${px},${py - 5} Q${px - W * 0.3},${py + cuff} ${px - W * 0.55 - 4},${py + cuff * 1.9} Q${(ex + px) / 2 - 8},${(ey + py) / 2 + cuff * 1.1} ${ex - 3},${ey + 10} Q${sx + 2},${sy + 22} ${sx + 6},${sy + 26} Z`, robe, rim);
    c.beginPath(); c.arc(px + 1, py - 1, 4.4, 0, 7); c.fillStyle = skin; c.fill();
  };
  if (cape) P(`M${hx - 15},${sh - 8} C${hx - 30},-120 -32,-70 -40,-14 C-20,-4 6,-8 22,-16 C60,-24 ${70 + W * 2},-46 ${96 + W * 3},-88 C${74 + W * 2},-86 ${52 + W},-100 ${hx + 16},${sh - 8} Z`, cape, rim);
  if (hair === "long") P(`M${hx - 8},-184 C${hx - 20},-160 ${hx - 16 - W},-120 ${hx - 20 - W * 1.4},-92 C${hx - 4 - W},-100 ${hx + 4},-130 ${hx + 8},-164 Z`, ink);
  arms.filter((a) => a.behind).forEach((a) => sleeve(a.p, false));
  P("M-9,-10 L-15,0 L-2,0 L0,-10 Z M7,-10 L6,0 L20,0 L15,-10 Z", ink);
  // Long robe with a wind-blown hem.
  P(`M${hx - 15},${sh} C${hx - 20},-122 -15,-104 -15,-92 C-20,-60 ${-24 * skirt},-32 ${-hem * skirt + W * 0.3},-8 C-14,-2 4,-10 14,-5 C${26 * skirt},-2 ${hem * skirt + W * 0.6},-12 ${hem * skirt + W * 1.5},-22 C24,-50 17,-74 15,-92 C16,-108 ${hx + 20},-122 ${hx + 15},${sh} Q${hx},${sh - 9} ${hx - 15},${sh} Z`, robe, rim);
  P(`M-8,-88 C-10,-60 -14,-34 -20,-10 M2,-88 C4,-60 2,-34 2,-9 M9,-88 C14,-62 20,-40 ${28 * skirt + W * 0.6},-18`, null, alpha(ink, 0.35), 1.8);
  if (!back) P(`M${hx - 7},${sh - 4} L${hx + 1},${sh + 26} L${hx + 9},${sh - 4} L${hx + 4},${sh - 7} L${hx - 3},${sh - 7} Z`, inner);
  P("M-16,-97 Q0,-90 16,-97 L15,-87 Q0,-81 -15,-87 Z", sash);
  P(`M8,-90 C16,-72 ${20 + W},-66 ${34 + W * 1.5},-50 L${26 + W * 1.5},-44 C${12 + W},-58 8,-70 3,-88 Z`, sash);
  if (empty) P(`M${hx + 12},${sh + 2} C${hx + 34},${sh + 6} ${44 + W},-118 ${66 + W * 2},-122 C${54 + W * 2},-108 ${40 + W},-100 ${hx + 10},-112 Z`, robe, rim);
  // Head.
  P(`M${hx - 4},-162 L${hx - 4},-148 L${hx + 5},-148 L${hx + 5},-162 Z`, skin);
  c.beginPath(); c.ellipse(hx + 1, -172, 10.5, 13, 0, 0, 7); c.fillStyle = back ? ink : skin; c.fill();
  if (!back) P(`M${hx - 11},-168 C${hx - 14},-190 ${hx + 10},-194 ${hx + 12},-178 C${hx + 4},-182 ${hx - 2},-180 ${hx - 4},-170 C${hx - 5},-162 ${hx - 9},-160 ${hx - 11},-168 Z`, ink);
  if (hair === "knot" || hair === "long") { P(`M${hx - 5},-184 C${hx - 9},-198 ${hx + 7},-199 ${hx + 4},-185 Z`, ink); P(`M${hx - 6},-186 L${hx + 5},-186`, null, sash, 3); P(`M${hx - 4},-186 C${hx - 14},-184 ${hx - 20 - W},-178 ${hx - 26 - W * 1.4},-168`, null, sash, 2.4); }
  if (hair === "tail") P(`M${hx - 6},-182 C${hx - 26 - W * 0.4},-190 ${hx - 34 - W},-168 ${hx - 46 - W * 1.4},-160 C${hx - 28 - W},-160 ${hx - 16},-166 ${hx - 6},-172 Z`, ink);
  if (hair === "buns") { c.fillStyle = ink; [[-10, -183], [9, -185]].forEach(([a, b]) => { c.beginPath(); c.arc(hx + a, b, 6.5, 0, 7); c.fill(); }); P(`M${hx - 13},-180 L${hx - 7},-177 M${hx + 6},-181 L${hx + 12},-179`, null, sash, 3); }
  if (hair === "hat") P(`M${hx - 24},-176 L${hx + 1},-196 L${hx + 26},-176 Q${hx + 1},-170 ${hx - 24},-176 Z`, "#7a4b1f", rim);
  if (hair === "qing") { P(`M${hx - 17},-177 Q${hx + 1},-168 ${hx + 19},-177 L${hx + 13},-184 Q${hx + 1},-198 ${hx - 11},-184 Z`, ink, rim); P(`M${hx - 11},-184 Q${hx + 1},-198 ${hx + 13},-184 Q${hx + 1},-180 ${hx - 11},-184`, PIG.cinnabar); P(`M${hx - 10},-166 C${hx - 16},-140 ${hx - 14 - W},-120 ${hx - 18 - W},-100`, null, ink, 4); }
  if (hair === "bald") { P(`M${hx - 10},-176 C${hx - 10},-190 ${hx + 12},-190 ${hx + 12},-176 Z`, skin); }
  arms.filter((a) => !a.behind).forEach((a) => sleeve(a.p, true));
  if (o.extra) o.extra(c, P);
  c.restore();
}

function horse(c, x, y, s, col, o = {}) {
  c.save(); c.translate(x, y); c.scale(s * (o.flip || 1), s); c.lineJoin = "round"; c.lineCap = "round";
  const line = o.line || alpha(PIG.gold, 0.9), mane = o.mane || PIG.ink;
  const P = (d, f, st, lw = 1.6) => { const p = new Path2D(d); if (f) { c.fillStyle = f; c.fill(p); } if (st) { c.strokeStyle = st; c.lineWidth = lw; c.stroke(p); } };
  const far = o.far || mix(col, "#30343c", 0.32);
  // Far legs first, then tail, body, near legs.
  P("M40,-66 C48,-54 58,-46 62,-36 L56,-14 L52,-4 L60,0 L46,0 L48,-16 L50,-34 C42,-42 32,-48 28,-58 Z", far, line);
  P("M-46,-64 C-42,-50 -34,-42 -34,-32 L-42,-14 L-42,0 L-54,0 L-50,-16 L-46,-30 C-56,-40 -62,-50 -62,-62 Z", far, line);
  P("M-70,-92 C-92,-98 -98,-74 -110,-50 C-116,-38 -122,-32 -130,-28 C-108,-26 -92,-42 -84,-62 C-80,-72 -76,-80 -70,-82 Z", mane);
  P("M-72,-88 C-62,-104 -36,-100 -10,-95 C10,-92 26,-98 38,-112 C48,-126 54,-142 66,-152 L67,-164 L75,-155 L82,-163 L83,-151 C94,-144 104,-130 113,-118 C116,-110 108,-103 100,-107 C92,-112 86,-114 80,-114 C78,-100 72,-86 64,-74 C58,-64 48,-58 38,-56 C12,-50 -22,-50 -44,-58 C-62,-60 -80,-70 -72,-88 Z", col, line);
  P("M52,-72 C52,-56 44,-44 42,-34 L34,-16 L24,-6 L30,0 L16,0 L20,-10 L30,-34 C30,-44 26,-52 24,-60 Z", col, line);
  P("M-56,-72 C-48,-58 -60,-44 -66,-36 L-68,-16 L-74,-4 L-66,0 L-82,0 L-78,-18 L-78,-38 C-74,-48 -80,-58 -76,-74 Z", col, line);
  P("M68,-156 C56,-146 46,-130 38,-114 C32,-104 24,-100 16,-96 C28,-112 24,-120 34,-128 C34,-138 46,-146 50,-154 C56,-160 62,-160 68,-156 Z", mane);
  c.beginPath(); c.arc(89, -138, 2, 0, 7); c.fillStyle = PIG.ink; c.fill();
  P("M99,-120 C94,-126 92,-130 92,-136 M96,-112 L84,-148", null, o.rein || PIG.cinnabar, 2);
  if (o.saddle) { P("M-26,-99 C-14,-104 6,-103 14,-96 L10,-70 C0,-64 -14,-64 -22,-70 Z", o.saddle, line); }
  c.restore();
}

function eagle(c, x, y, s, col, o = {}) {
  c.save(); c.translate(x, y); c.rotate(o.rot || 0); c.scale(s * (o.flip || 1), s);
  const p = new Path2D("M44,2 C52,-2 60,0 64,6 L56,8 C48,16 34,16 22,14 C6,20 -20,24 -46,20 L-62,30 L-58,18 L-70,14 L-46,10 C-34,8 -22,4 -14,0 C-26,-22 -52,-46 -96,-56 C-92,-62 -80,-62 -72,-62 C-78,-68 -72,-72 -60,-70 C-62,-78 -52,-78 -42,-74 C-14,-62 8,-34 18,-6 C26,-34 50,-62 92,-74 C90,-66 84,-60 78,-56 C86,-56 82,-50 74,-46 C80,-42 74,-38 66,-34 C52,-24 40,-12 34,0 Z");
  c.fillStyle = col; c.fill(p); c.strokeStyle = alpha(PIG.gold, 0.9); c.lineWidth = 1.6; c.stroke(p);
  c.strokeStyle = alpha(PIG.ink, 0.35); c.lineWidth = 1.3;
  c.stroke(new Path2D("M-76,-58 L-30,-26 M-62,-66 L-20,-26 M-46,-70 L-8,-24 M84,-66 L44,-30 M76,-52 L42,-22 M-50,14 L-20,10"));
  c.restore();
}

/* The Divine Condor: man-high, rough brown feathers, one wing raised, heavy hooked beak. */
function condor(c, x, y, s, flip = 1) {
  c.save(); c.translate(x, y); c.scale(s * flip, s); c.lineJoin = "round"; c.lineCap = "round";
  const P = (d, f, st, lw = 1.8) => { const p = new Path2D(d); if (f) { c.fillStyle = f; c.fill(p); } if (st) { c.strokeStyle = st; c.lineWidth = lw; c.stroke(p); } };
  const g = alpha(PIG.gold, 0.9), dk = "#2a1f22", md = "#4a3530", lt = "#a87a4d";
  // Raised far wing with separated flight feathers.
  P("M-6,-122 C-30,-150 -62,-176 -84,-214 C-86,-204 -86,-198 -84,-190 C-94,-198 -102,-206 -108,-216 C-108,-202 -104,-190 -98,-180 C-108,-186 -118,-192 -126,-202 C-124,-186 -118,-174 -108,-164 C-118,-166 -128,-170 -136,-176 C-130,-160 -120,-148 -106,-142 C-114,-142 -122,-142 -130,-146 C-114,-122 -84,-104 -52,-92 C-34,-86 -16,-88 -4,-98 Z", dk, g);
  P("M-18,-116 C-48,-136 -72,-162 -84,-190 M-24,-108 C-56,-126 -82,-150 -98,-180 M-30,-102 C-62,-116 -90,-136 -108,-164 M-36,-96 C-64,-106 -90,-122 -106,-142", null, alpha(lt, 0.75), 1.8);
  P("M-26,-66 C-52,-44 -72,-22 -92,-8 C-80,-6 -70,-8 -60,-12 C-62,-6 -66,-2 -70,2 C-48,0 -28,-14 -12,-32 Z", dk, g);
  P("M-14,-44 C-18,-30 -16,-18 -12,-10 L-26,-2 L-10,-4 L-6,3 L-2,-4 L12,-1 L0,-10 L6,-40 Z M16,-42 C16,-28 18,-18 22,-10 L10,-2 L24,-4 L30,3 L34,-4 L48,-1 L34,-11 L38,-44 Z", "#b57a2a", PIG.ink, 1.3);
  P("M-28,-112 C-42,-78 -30,-44 2,-32 C30,-26 52,-44 52,-78 C52,-104 44,-120 42,-138 C42,-150 46,-158 44,-170 C36,-186 12,-186 6,-170 C2,-150 -14,-134 -28,-112 Z", md, g);
  // Folded near wing.
  P("M-22,-118 C-46,-94 -56,-58 -50,-22 C-44,-30 -40,-34 -36,-40 C-34,-32 -30,-26 -24,-20 C-20,-28 -16,-36 -14,-44 C-10,-38 -6,-34 0,-30 C10,-58 6,-92 -4,-116 Z", dk, g);
  P("M-18,-106 C-34,-86 -42,-62 -42,-40 M-10,-104 C-22,-84 -28,-62 -26,-40 M-4,-98 C-10,-80 -12,-62 -10,-46", null, alpha(lt, 0.8), 2);
  for (let r = 0; r < 5; r++) for (let k = 0; k < 3; k++) P(`M${14 + k * 11 - (r % 2) * 5},${-112 + r * 14} l5,8 l5,-8`, null, alpha(lt, 0.8), 1.7);
  // Head: brow ridge, small fleshy lump, long hook.
  P("M10,-174 C8,-184 16,-190 22,-186 C26,-192 36,-188 36,-180 L30,-174 Z", "#a2392a", PIG.ink, 1.1);
  P("M38,-176 C56,-180 74,-172 76,-154 C77,-148 74,-142 70,-138 C70,-148 66,-154 56,-156 L40,-156 Z", "#dba02f", PIG.ink, 1.4);
  P("M40,-163 L64,-160", null, PIG.ink, 1.4);
  P("M20,-176 L44,-171", null, PIG.ink, 3.4); c.beginPath(); c.arc(33, -167, 3.6, 0, 7); c.fillStyle = PIG.orpiment; c.fill(); c.beginPath(); c.arc(34, -167, 1.8, 0, 7); c.fillStyle = PIG.ink; c.fill();
  P("M10,-150 l-8,8 M16,-142 l-7,9 M24,-138 l-5,9 M32,-138 l-3,9", null, alpha(lt, 0.8), 1.8);
  c.restore();
}

/* White ape, mid leap, swinging a bamboo staff. */
function ape(c, x, y, s, flip = 1) {
  c.save(); c.translate(x, y); c.scale(s * flip, s); c.lineJoin = "round"; c.lineCap = "round";
  const P = (d, f, st, lw = 1.8) => { const p = new Path2D(d); if (f) { c.fillStyle = f; c.fill(p); } if (st) { c.strokeStyle = st; c.lineWidth = lw; c.stroke(p); } };
  const w = "#f4f6f0", d = "#cfdad2", g = "#40564e";
  P("M-6,-34 C-30,-30 -46,-14 -58,2 C-64,10 -74,12 -78,20 C-66,24 -54,18 -46,10 C-34,0 -14,-6 6,-12 Z", d, g);
  P("M14,-66 C-10,-78 -30,-88 -46,-92 C-54,-96 -58,-88 -52,-83 C-34,-70 -12,-54 6,-48 Z", d, g);
  P("M-14,-30 C-22,-58 0,-88 32,-88 C54,-86 60,-66 48,-46 C36,-26 6,-14 -14,-30 Z", w, g);
  P("M0,-28 C6,-12 26,-4 40,6 C46,14 40,24 46,30 C56,26 60,12 54,2 C46,-14 30,-28 18,-36 Z", w, g);
  P("M40,-72 C56,-68 72,-60 82,-46 C88,-40 80,-34 74,-40 C62,-50 46,-54 34,-56 Z", w, g);
  P("M-96,-108 L126,-26", null, "#5f8436", 7); P("M-96,-110 L126,-28", null, "#e4e79a", 2);
  P("M34,-82 C28,-104 44,-120 62,-114 C80,-110 82,-90 70,-80 C58,-72 40,-72 34,-82 Z", w, g);
  P("M50,-104 C60,-110 74,-104 73,-94 C72,-84 58,-80 52,-88 C48,-94 46,-100 50,-104 Z", "#e7b196");
  c.fillStyle = PIG.ink; [[59, -98], [68, -97]].forEach(([a, b]) => { c.beginPath(); c.arc(a, b, 2, 0, 7); c.fill(); }); P("M55,-104 L62,-101 M65,-101 L72,-102 M60,-88 L69,-89", null, PIG.ink, 1.7);
  P("M-6,-52 l-6,8 M4,-62 l-6,8 M14,-46 l-6,8 M26,-60 l-6,8 M22,-34 l-6,6 M36,-44 l-6,8", null, alpha(g, 0.5), 1.6);
  c.restore();
}

/* Silk weave, pigment mottling and tiny worn specks, limited to painted pixels. */
let grainTile;
function grain(c, W, H, strength = 1) {
  if (!grainTile) {
    const n = 420, k = document.createElement("canvas"); k.width = k.height = n;
    const g = k.getContext("2d"), id = g.createImageData(n, n), r = makeRng(9);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4, weave = (x % 3 === 0 ? -9 : 0) + (y % 3 === 0 ? -7 : 0), v = 128 + weave + (r() - 0.5) * 34; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; }
    g.putImageData(id, 0, 0); grainTile = k;
  }
  c.save(); c.globalCompositeOperation = "soft-light"; 
  const tmp = document.createElement("canvas"); tmp.width = W; tmp.height = H;
  const t = tmp.getContext("2d"); t.fillStyle = t.createPattern(grainTile, "repeat"); t.fillRect(0, 0, W, H);
  const r = makeRng(77);
  for (let i = 0; i < 70; i++) { const x = r() * W, y = r() * H, R = 60 + r() * 260, g = t.createRadialGradient(x, y, 0, x, y, R), v = r() < 0.5 ? 0 : 255; g.addColorStop(0, `rgba(${v},${v},${v},.16)`); g.addColorStop(1, `rgba(${v},${v},${v},0)`); t.fillStyle = g; t.fillRect(x - R, y - R, R * 2, R * 2); }
  // Keep transparent areas transparent.
  t.globalCompositeOperation = "destination-in"; t.drawImage(c.canvas, 0, 0);
  c.globalAlpha = strength; c.drawImage(tmp, 0, 0); c.restore();
}
