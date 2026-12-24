/* Scene list. Each scene paints three layers: bg (opaque), mid, fg (transparent).
   W, H are canvas size; tall is true for the phone version. */
const SCENES = {
  hero({ bg, mid, fg, W, H, tall }) {
    const r = makeRng(5), u = tall ? 1 : 1.25;
    bg.fillStyle = vGrad(bg, 0, H, [[0, "#0a3d6b"], [0.4, "#1b6494"], [0.52, "#5aa3ad"], [0.66, "#f0c465"], [1, "#e9a63a"]]); bg.fillRect(0, 0, W, H);
    disc(bg, W * (tall ? 0.7 : 0.72), H * (tall ? 0.5 : 0.42), 120 * u, "#e8492f", alpha(PIG.gold, 0.9));
    [[0.2, 0.5, 420], [0.92, 0.47, 340], [0.62, 0.55, 460]].forEach(([x, y, w]) => cloud(bg, W * x, H * y, w * u, "#f6dc9a", 0.85, r));
    for (let i = 0; i < 6; i++) massif(bg, { x: W * (i / 5), base: H * 0.68, w: 420 * u, h: H * (0.1 + r() * 0.14), rng: r, top: "#4d93b4", mid: "#8fc0b4", foot: "#efc873", gold: 0.4, dark: "#26557a", n: 5 });
    mist(bg, W, H * 0.68, 90, "#f3cf7e", 0.95);
    massif(mid, { x: W * 0.06, base: H * 0.84, w: 640 * u, h: H * 0.42, rng: r, top: PIG.azureDeep, mid: "#1f7f94", foot: "#5fae8d", n: 9 });
    massif(mid, { x: W * 1.0, base: H * 0.86, w: 620 * u, h: H * 0.33, rng: r, top: "#12538a", mid: "#2a8c84", foot: "#7dba8c", n: 9 });
    mist(mid, W, H * 0.86, 80, "#f3cf7e", 0.8);
    river(mid, W, H * 0.86, H, "#3d93a5", "#0f4a70", "#dff0e0", r);
    peak(fg, { x: W * (tall ? 0.3 : 0.27), base: H * 1.04, w: 560 * u, h: H * 0.3, rng: r, top: "#0c3357", mid: "#12605f", foot: "#1b7a62", steep: 0.62 });
    peak(fg, { x: W * 0.92, base: H * 1.05, w: 560 * u, h: H * 0.2, rng: r, top: "#0c3357", mid: "#12605f", foot: "#1b7a62" });
    pine(fg, W * (tall ? 0.1 : 0.17), H * (tall ? 0.85 : 0.87), 170 * u, r); pine(fg, W * 0.95, H * 0.9, 190 * u, r);
    person(fg, W * (tall ? 0.33 : 0.278), H * 0.753, 0.62 * u, { robe: "#f0f2ec", sash: PIG.cinnabar, wind: 1.6, hair: "tail", back: true, arms: [{ p: [22, -118, 34, -92] }], extra: (c, P) => { P("M30,-100 L74,-16", null, PIG.ink, 5); P("M30,-100 L74,-16", null, PIG.gold, 1.4); P("M24,-94 L38,-102", null, PIG.gold, 4); P("M30,-100 L22,-116", null, PIG.cinnabarDeep, 5); } });
  },

  "viet-nu"({ bg, mid, fg, W, H, tall }) {
    const r = makeRng(12), u = tall ? 1 : 1.15;
    bg.fillStyle = vGrad(bg, 0, H, [[0, "#0d5347"], [0.4, "#1a6f5c"], [0.6, "#86c99a"], [1, "#d9e6a2"]]); bg.fillRect(0, 0, W, H);
    disc(bg, W * (tall ? 0.3 : 0.5), H * 0.5, 96 * u, "#f8f3c4");
    for (let i = 0; i < 5; i++) massif(bg, { x: W * (i / 4), base: H * 0.6, w: 460 * u, h: H * (0.12 + r() * 0.12), rng: r, top: "#2c8a7c", mid: "#79bf97", foot: "#cfe3a0", gold: 0.4, dark: "#155748", n: 5 });
    mist(bg, W, H * 0.6, 120, "#d8eaa8", 0.95);
    for (let i = 0; i < (tall ? 9 : 18); i++) bamboo(bg, r() * W, H * 0.86, H * (0.7 + r() * 0.3), 9 * u, r, "#2b8069", "#2f876d");
    for (let i = 0; i < (tall ? 6 : 13); i++) { const x = tall ? [0.02, 0.1, 0.2, 0.84, 0.93, 1][i] * W : (i < 6 ? r() * 0.3 : 0.7 + r() * 0.32) * W; bamboo(mid, x, H * 0.92, H * 1.02, 19 * u, r, "#1f7a5a", "#17654c"); }
    mid.fillStyle = vGrad(mid, H * 0.78, H, [[0, "#6fb35f"], [1, "#1d5c44"]]); mid.beginPath(); mid.moveTo(0, H * 0.83); mid.bezierCurveTo(W * 0.3, H * 0.77, W * 0.6, H * 0.84, W, H * 0.79); mid.lineTo(W, H); mid.lineTo(0, H); mid.fill();
    [[0.14, 0.835, 0.5], [0.24, 0.85, 0.62], [0.9, 0.83, 0.5]].forEach(([x, y, s]) => goat(mid, W * x, H * y, s * u));
    ape(fg, W * (tall ? 0.36 : 0.42), H * 0.52, 1.35 * u, 1);
    person(fg, W * (tall ? 0.72 : 0.62), H * 0.83, 1.35 * u, { flip: -1, robe: "#1f8f86", inner: "#f6f3d7", sash: "#f0b52e", hair: "buns", wind: 0.8, hem: 30, lean: -4, arms: [{ behind: 1, p: [-6, -132, 28, -146] }, { p: [30, -136, 48, -152] }], extra: (c, P) => { P("M-8,-108 L112,-206", null, "#6d9a3c", 6); P("M-8,-109 L112,-207", null, "#e4e79a", 1.6); } });
  },

  "thien-long"({ bg, mid, fg, W, H, tall }) {
    const r = makeRng(31), u = tall ? 1 : 1.2;
    bg.fillStyle = vGrad(bg, 0, H, [[0, "#6d120f"], [0.4, "#ad2819"], [0.66, "#f07a2c"], [1, "#f6b04a"]]); bg.fillRect(0, 0, W, H);
    disc(bg, W * 0.5, H * (tall ? 0.57 : 0.5), 215 * u, "#ffd35c", alpha("#fff0b0", 0.8));
    [[0.12, 0.62, 460], [0.86, 0.2, 380], [0.82, 0.54, 420]].forEach(([x, y, w]) => cloud(bg, W * x, H * y, w * u, "#a92419", 0.8, r));
    for (let i = 0; i < 6; i++) massif(bg, { x: W * (i / 5), base: H * 0.74, w: 420 * u, h: H * (0.1 + r() * 0.09), rng: r, top: "#7a2230", mid: "#b8432c", foot: "#f0913c", gold: 0.45, dark: "#4b0f16", n: 5 });
    mist(bg, W, H * 0.73, 70, "#f6a848", 0.9);
    for (let i = 0; i < 9; i++) { const k = Math.abs(i - 4); wildGoose(bg, W * 0.5 + (i - 4) * 34 * u, H * (tall ? 0.5 : 0.3) + k * 17 * u, 0.5 * u); }
    massif(mid, { x: W * -0.02, base: H, w: 640 * u, h: H * 0.58, rng: r, top: "#23202f", mid: "#4a2430", foot: "#7a2c28", dark: "#0c0a12", n: 8 });
    massif(mid, { x: W * 1.03, base: H, w: 640 * u, h: H * 0.62, rng: r, top: "#23202f", mid: "#4a2430", foot: "#7a2c28", dark: "#0c0a12", n: 8 });
    rampart(mid, -20, W + 20, H * 0.88, 150 * u, "#6a3a34", "#2c1a20", { gate: W * 0.5, gateFill: "#f6a03c" });
    mid.fillStyle = vGrad(mid, H * 0.88, H, [[0, "#2c1a20"], [1, "#120c12"]]); mid.fillRect(0, H * 0.879, W, H);
    hall(mid, W * 0.5, H * 0.88 - 168 * u, 230 * u, { tiers: 2, roof: "#3d2a38", roofDark: "#1b1520", wall: "#93281d", wallDark: "#5b1612" });
    peak(fg, { x: W * 0.5, base: H * 1.06, w: 1000 * u, h: H * 0.19, rng: r, top: "#17151f", mid: "#2b1b22", foot: "#120f16", steep: 0.42, dark: "#000000" });
    person(fg, W * 0.5, H * 0.885, 1.72 * u, { back: true, robe: "#33333f", sash: "#d9a640", cape: "#1a1c26", hair: "tail", wind: 1.5, hem: 30, arms: [{ p: [34, -160, 42, -200] }, { behind: 1, p: [-30, -122, -34, -92] }], extra: (c, P) => { P("M24,-186 L62,-218", null, "#f3d9a0", 4); P("M62,-218 l12,-5 l-6,12 Z", "#dfe6ea", PIG.ink, 1); P("M24,-186 l-5,1 l3,5", null, PIG.white, 2); } });
  },

  "hoa-son"({ bg, mid, fg, W, H, tall }) {
    const r = makeRng(44), u = tall ? 1 : 1.2;
    bg.fillStyle = vGrad(bg, 0, H, [[0, "#f5d983"], [0.5, "#f7e9b8"], [1, "#e7c66a"]]); bg.fillRect(0, 0, W, H);
    disc(bg, W * 0.78, H * (tall ? 0.47 : 0.2), 74 * u, "#e24a2e");
    [[0.2, 0.52, 420], [0.8, 0.56, 460]].forEach(([x, y, w]) => cloud(bg, W * x, H * y, w * u, "#fff6d8", 0.95, r));
    for (let i = 0; i < 7; i++) peak(bg, { x: W * (i / 6), base: H * 0.8, w: 190 * u, h: H * (0.22 + r() * 0.2), rng: r, top: "#7db7b0", mid: "#b3d2ac", foot: "#f3dfa0", gold: 0.6, dark: "#3a7a74", steep: 0.5 });
    mist(bg, W, H * 0.78, 130, "#f7e7b2", 0.95);
    const P5 = tall ? [[0.5, 0.52], [0.86, 0.36], [0.14, 0.38], [0.72, 0.3], [0.3, 0.29]] : [[0.5, 0.56], [0.78, 0.42], [0.22, 0.44], [0.64, 0.33], [0.36, 0.32]];
    P5.slice().reverse().forEach(([x, h], i) => peak(mid, { x: W * x, base: H * 1.02, w: (i === 4 ? 300 : 230) * u, h: H * (h + 0.06), rng: r, top: "#0f4b86", mid: "#1f8a86", foot: "#a8c987", steep: 0.42 }));
    mist(mid, W, H * 0.98, 150, "#f7e7b2", 1);
    pine(fg, W * 0.05, H * 0.99, 260 * u, r); pine(fg, W * 0.96, H, 300 * u, r);
    cloud(fg, W * 0.24, H * 0.9, 560 * u, "#fff4d2", 1, r); cloud(fg, W * 0.8, H * 0.95, 640 * u, "#fff4d2", 1, r); cloud(fg, W * 0.45, H * 1.0, 800 * u, "#fff4d2", 1, r);
  },

  "xa-dieu"({ bg, mid, fg, W, H, tall }) {
    const r = makeRng(53), u = tall ? 1 : 1.2;
    bg.fillStyle = vGrad(bg, 0, H, [[0, "#e78a17"], [0.4, "#f6b92e"], [0.75, "#fbdc7a"], [1, "#f3c14a"]]); bg.fillRect(0, 0, W, H);
    disc(bg, W * 0.62, H * 0.6, 170 * u, "#fff3bf", alpha("#ffffff", 0.7));
    [[0.12, 0.54, 460], [0.9, 0.5, 420], [0.5, 0.62, 420]].forEach(([x, y, w]) => cloud(bg, W * x, H * y, w * u, "#fbe08a", 0.95, r, "#c5741a"));
    for (let i = 0; i < 7; i++) massif(bg, { x: W * (i / 6), base: H * 0.76, w: 460 * u, h: H * (0.05 + r() * 0.06), rng: r, top: "#8a6fa0", mid: "#c99a78", foot: "#f3cd6c", gold: 0.5, dark: "#5c3f63", n: 4 });
    steppe(mid, W, H * 0.755, H, ["#d99a2b", "#a96a1d"], r, 0.02); 
    [[0.12, 0.79, 0.8], [0.24, 0.8, 1], [0.9, 0.785, 0.7]].forEach(([x, y, s]) => yurt(mid, W * x, H * y, 74 * s * u));
    steppe(mid, W, H * 0.84, H, ["#b06d1c", "#5e3312"], r, 0.03);
    horse(mid, W * (tall ? 0.24 : 0.36), H * 0.885, 1.05 * u, "#b23222", { mane: "#3c130f", saddle: "#1c5f9e" });
    steppe(fg, W, H * 0.93, H, ["#6b3b14", "#2a170c"], r, 0.03);
    person(fg, W * (tall ? 0.63 : 0.56), H * 0.95, 1.62 * u, { robe: "#2467a0", inner: "#f7ecd0", sash: "#d1402b", hair: "tail", wind: 1.1, lean: -3, skirt: 0.95, arms: [{ behind: 1, p: [30, -160, 60, -184, 0.6] }, { p: [-18, -164, 6, -168, 0.8] }], extra: (c, P) => { P("M22,-226 C70,-222 94,-176 72,-134", null, "#4a2412", 6); P("M22,-226 C70,-222 94,-176 72,-134", null, PIG.gold, 1.6); P("M22,-226 L4,-168 L72,-134", null, "#fff6dc", 1.5); P("M4,-168 L92,-212", null, "#2b1a10", 3); P("M92,-212 l14,-7 l-6,12 Z", "#eef2f2", PIG.ink, 1); P("M-24,-150 L-14,-104 L-2,-108 L-12,-154 Z", "#7a2c1b", PIG.gold); P("M-22,-152 L-28,-172 M-18,-152 L-21,-174 M-14,-153 L-14,-174", null, "#f7ecd0", 2.4); } });
  },

  "than-dieu"({ bg, mid, fg, W, H, tall }) {
    const r = makeRng(66), u = tall ? 1 : 1.2;
    bg.fillStyle = vGrad(bg, 0, H, [[0, "#071c44"], [0.45, "#0f4a86"], [0.8, "#4b9cc0"], [1, "#a5d3d8"]]); bg.fillRect(0, 0, W, H);
    for (let i = 0; i < 90; i++) disc(bg, r() * W, r() * H * 0.45, 0.8 + r() * 1.8, alpha("#f3e6b0", 0.3 + r() * 0.6));
    [[0.1, 0.54, 420], [0.92, 0.5, 460]].forEach(([x, y, w]) => cloud(bg, W * x, H * y, w * u, "#2f73a6", 0.8, r));
    for (let i = 0; i < 6; i++) peak(bg, { x: W * (i / 5) + r() * 60, base: H * 0.74, w: 260 * u, h: H * (0.12 + r() * 0.16), rng: r, top: "#e9f3f3", mid: "#5d9dc2", foot: "#8ec6d2", gold: 0.35, dark: "#123f70", steep: 0.7 });
    mist(bg, W, H * 0.73, 80, "#a5d3d8", 0.9);
    waves(mid, W, H * 0.74, H, "#0a2c5c", "#3f8db4", "#e6f4ee", 70 * u);
    peak(fg, { x: W * (tall ? 0.36 : 0.4), base: H * 1.08, w: 980 * u, h: H * 0.215, rng: r, top: "#dfeaea", mid: "#1b4a78", foot: "#081c3a", steep: 0.36, dark: "#04122a" });
    condor(fg, W * (tall ? 0.26 : 0.34), H * 0.892, 1.75 * u, 1);
    person(fg, W * (tall ? 0.6 : 0.48), H * 0.892, 1.55 * u, { robe: "#20242e", inner: "#dfe8ea", sash: "#8fb8cc", hair: "tail", wind: 1.7, hem: 31, empty: true, arms: [], extra: (c, P) => { P("M-40,-52 L28,-196 L39,-191 L-27,-46 Q-38,-42 -40,-52 Z", "#0b0c10", "#b0392c", 2.2); P("M20,-196 L46,-184", null, PIG.gold, 5); P("M34,-190 L44,-212", null, "#5b1a14", 7); } });
  },

  "tuong-duong"({ bg, mid, fg, W, H, tall }) {
    const r = makeRng(73), u = tall ? 1 : 1.2;
    bg.fillStyle = vGrad(bg, 0, H, [[0, "#1a0b14"], [0.4, "#5a1218"], [0.72, "#cf3a1c"], [1, "#f58a26"]]); bg.fillRect(0, 0, W, H);
    for (let i = 0; i < 8; i++) smoke(bg, W * (0.05 + i * 0.13), H * 0.74, H * (0.4 + r() * 0.35), 80 * u, "#170a12", r);
    for (let i = 0; i < 6; i++) massif(bg, { x: W * (i / 5), base: H * 0.76, w: 420 * u, h: H * (0.06 + r() * 0.07), rng: r, top: "#2a0f1c", mid: "#6b1a1c", foot: "#d1481f", gold: 0.3, dark: "#12060c", n: 4 });
    for (let i = 0; i < 16; i++) flame(mid, W * (i / 15), H * 0.735, (80 + r() * 150) * u, r);
    rampart(mid, -20, W + 20, H * 0.9, 210 * u, "#4a2026", "#160b12", { gate: W * 0.5, gateFill: "#f7932c" });
    hall(mid, W * 0.5, H * 0.9 - 232 * u, 330 * u, { tiers: 3, roof: "#2c1721", roofDark: "#12090f", wall: "#7d1d16", wallDark: "#3b0d0d" });
    [-1, 1].forEach((s) => hall(mid, W * 0.5 + s * 420 * u, H * 0.9 - 232 * u, 170 * u, { tiers: 2, roof: "#2c1721", roofDark: "#12090f", wall: "#7d1d16", wallDark: "#3b0d0d" }));
    river(fg, W, H * 0.9, H, "#a02a18", "#22090f", "#ffc05a", r);
  },

  "y-thien"({ bg, mid, fg, W, H, tall }) {
    const r = makeRng(81), u = tall ? 1 : 1.2;
    bg.fillStyle = vGrad(bg, 0, H, [[0, "#0c304f"], [0.42, "#17597a"], [0.6, "#3a8a99"], [1, "#f0a03a"]]); bg.fillRect(0, 0, W, H);
    disc(bg, W * 0.5, H * (tall ? 0.585 : 0.5), 235 * u, "#f08a24", alpha("#ffdf8a", 0.9)); disc(bg, W * 0.5, H * (tall ? 0.585 : 0.5), 190 * u, "#fbc650");
    [[0.08, 0.54, 420], [0.94, 0.62, 420]].forEach(([x, y, w]) => cloud(bg, W * x, H * y, w * u, "#1b5a7c", 0.9, r));
    for (let i = 0; i < 6; i++) peak(bg, { x: W * (i / 5), base: H * 0.86, w: 300 * u, h: H * (0.16 + r() * 0.16), rng: r, top: "#eef5f3", mid: "#4f98b4", foot: "#e7b35c", gold: 0.45, dark: "#14456a", steep: 0.65 });
    mist(bg, W, H * 0.84, 100, "#f0b04c", 0.9);
    peak(mid, { x: W * 0.5, base: H * 1.04, w: 900 * u, h: H * 0.3, rng: r, top: "#124e7e", mid: "#1f8078", foot: "#0e3a4a", steep: 0.45 });
    // Six sects ring the summit with their banners.
    const cols = ["#d1402b", "#f3f5f2", "#eeb02c", "#5b9cc4", "#e58f86", "#8cc4a4"];
    cols.forEach((col, i) => { const s = i < 3 ? -1 : 1, k = i % 3, x = W * 0.5 + s * (150 + k * 105) * u, y = H * (0.835 + k * 0.034); banner(mid, x + s * 26 * u, y, 190 * u, col); [0, 1].forEach((q) => person(mid, x + (q * 40 - 20) * u, y + q * 8, 0.55 * u, { flip: -s, robe: mix(col, "#1b2230", 0.35), sash: PIG.ink, hair: i === 1 ? "bald" : "knot", wind: 0.6, arms: [{ p: [22, -128, 44, -132, 0.7] }], extra: (c, P) => P("M44,-132 L92,-158", null, "#e8eef0", 3) })); });
    brazier(fg, W * 0.5 - 210 * u, H * 0.955, 1.15 * u, r); brazier(fg, W * 0.5 + 210 * u, H * 0.955, 1.15 * u, r);
    person(fg, W * 0.5, H * 0.86, 1.4 * u, { robe: "#f4f1e4", inner: "#d1402b", sash: "#d1402b", hair: "long", wind: 0.9, hem: 36, arms: [{ behind: 1, p: [-38, -140, -66, -152, 1.2] }, { p: [38, -138, 68, -150, 1.2] }] });
  },

  "hiep-khach"({ bg, mid, fg, W, H, tall }) {
    const r = makeRng(92), u = tall ? 1 : 1.2;
    bg.fillStyle = vGrad(bg, 0, H, [[0, "#063f5e"], [0.4, "#10647f"], [0.56, "#4fb0b0"], [0.72, "#bfe4cf"], [1, "#8fd0c8"]]); bg.fillRect(0, 0, W, H);
    disc(bg, W * 0.2, H * (tall ? 0.5 : 0.56), 70 * u, "#fdf6d2");
    [[0.16, 0.58, 420], [0.9, 0.52, 380]].forEach(([x, y, w]) => cloud(bg, W * x, H * y, w * u, "#e9f7ea", 0.95, r));
    massif(bg, { x: W * 0.62, base: H * 0.7, w: 620 * u, h: H * 0.36, rng: r, top: "#0f4b86", mid: "#22907f", foot: "#c6d98f", n: 11 });
    hall(bg, W * 0.62, H * 0.665, 120 * u, { tiers: 2, roof: "#1c5f9e", roofDark: "#0f3b6b" });
    mist(bg, W, H * 0.7, 44, "#d9f0dc", 0.9);
    waves(mid, W, H * 0.7, H, "#063d63", "#4fb0b4", "#f4fbf0", 78 * u);
    boat(fg, W * (tall ? 0.34 : 0.36), H * 0.86, 1.3 * u, { sail: "#f0b52e" });
  },

  "tieu-ngao"({ bg, mid, fg, W, H, tall }) {
    const r = makeRng(104), u = tall ? 1 : 1.2;
    bg.fillStyle = vGrad(bg, 0, H, [[0, "#d9756c"], [0.4, "#f0ab92"], [0.7, "#f8dcb8"], [1, "#cfe0c8"]]); bg.fillRect(0, 0, W, H);
    disc(bg, W * 0.74, H * (tall ? 0.49 : 0.26), 96 * u, "#fff4dc");
    [[0.14, 0.5, 440], [0.9, 0.55, 420]].forEach(([x, y, w]) => cloud(bg, W * x, H * y, w * u, "#fbe3cd", 0.95, r));
    for (let i = 0; i < 6; i++) massif(bg, { x: W * (i / 5), base: H * 0.68, w: 360 * u, h: H * (0.1 + r() * 0.17), rng: r, top: "#4f8f9c", mid: "#94bfa6", foot: "#f6d9b0", gold: 0.5, dark: "#2d5d72", n: 6 });
    mist(bg, W, H * 0.67, 80, "#f9dfbd", 0.95);
    river(mid, W, H * 0.68, H, "#b9d9cc", "#2f8590", "#ffffff", r);
    massif(mid, { x: W * -0.02, base: H * 0.76, w: 460 * u, h: H * 0.27, rng: r, top: "#14558c", mid: "#2a8c7c", foot: "#9bc58c", n: 7 });
    pine(mid, W * 0.14, H * 0.745, 200 * u, r);
    cloud(mid, W * 0.1, H * 0.765, 430 * u, "#f6e3cb", 1, r); // hides the flat foot of the cliff
    boat(fg, W * (tall ? 0.52 : 0.6), H * (tall ? 0.79 : 0.78), 1.75 * u, { duet: true });
  },

  "bich-huyet"({ bg, mid, fg, W, H, tall }) {
    const r = makeRng(117), u = tall ? 1 : 1.2;
    bg.fillStyle = vGrad(bg, 0, H, [[0, "#082e30"], [0.42, "#13584e"], [0.6, "#3f8a68"], [0.8, "#e0a63a"], [1, "#a63a1e"]]); bg.fillRect(0, 0, W, H);
    [[0.12, 0.52, 460], [0.9, 0.46, 420]].forEach(([x, y, w]) => cloud(bg, W * x, H * y, w * u, "#0f4d4a", 0.9, r));
    for (let i = 0; i < 6; i++) smoke(bg, W * (0.12 + i * 0.16), H * 0.72, H * (0.24 + r() * 0.3), 60 * u, "#0a2426", r);
    [[0.14, 0.74, 200, 1], [0.36, 0.735, 230, 2], [0.62, 0.74, 320, 3], [0.88, 0.735, 220, 2]].forEach(([x, y, w, t]) => hall(bg, W * x, H * y, w * u, { tiers: t, roof: "#d99a2b", roofDark: "#7d4714", wall: "#a63022" }));
    rampart(mid, -20, W + 20, H * 0.86, 150 * u, "#3f5a52", "#12282a", { gate: W * 0.22, gateFill: "#f08a2c" });
    for (let i = 0; i < 9; i++) banner(mid, W * (0.06 + i * 0.115), H * 0.9 + r() * 20, (120 + r() * 60) * u, i % 3 ? "#d1402b" : "#eeb02c");
    peak(fg, { x: W * 0.55, base: H * 1.06, w: 900 * u, h: H * 0.18, rng: r, top: "#0d2a2c", mid: "#143c38", foot: "#081a1c", steep: 0.4 });
    snakeSword(fg, W * (tall ? 0.66 : 0.6), H * 0.9, tall ? 2.5 : 2.05);
  },

  "loc-dinh"({ bg, mid, fg, W, H, tall }) {
    const r = makeRng(128), u = tall ? 1 : 1.2;
    bg.fillStyle = vGrad(bg, 0, H, [[0, "#0f5480"], [0.4, "#1d6c97"], [0.56, "#7cc4cf"], [1, "#f4e2a2"]]); bg.fillRect(0, 0, W, H);
    [[0.1, 0.5, 420], [0.92, 0.47, 460]].forEach(([x, y, w]) => cloud(bg, W * x, H * y, w * u, "#f7f4dc", 1, r));
    [[0.08, 0.6, 260, 2], [0.92, 0.6, 260, 2], [0.28, 0.585, 200, 1], [0.72, 0.585, 200, 1]].forEach(([x, y, w, t]) => hall(bg, W * x, H * y, w * u, { tiers: t }));
    hall(bg, W * (tall ? 0.5 : 0.56), H * 0.66, (tall ? 520 : 400) * u, { tiers: 3, cols: 11 });
    bg.fillStyle = "#e9e6d6"; for (let i = 0; i < 5; i++) if (tall) bg.fillRect(W * 0.5 - (290 + i * 34) * u, H * 0.66 + i * 13 * u, (580 + i * 68) * u, 11 * u);
    // Red palace wall with a stag shadow: "chasing the deer" means fighting for the throne.
    mid.fillStyle = vGrad(mid, H * 0.7, H * 0.87, [[0, "#c9341f"], [1, "#9c2317"]]); mid.fillRect(0, H * 0.7, W, H * 0.17);
    mid.fillStyle = vGrad(mid, H * 0.675, H * 0.705, [[0, "#f3bd3a"], [1, "#a8661b"]]); mid.fillRect(0, H * 0.675, W, H * 0.03);
    mid.strokeStyle = alpha(PIG.ink, 0.3); mid.lineWidth = 2; for (let x = 0; x < W; x += 20 * u) { mid.beginPath(); mid.moveTo(x, H * 0.675); mid.lineTo(x, H * 0.705); mid.stroke(); }
    stag(mid, W * (tall ? 0.42 : 0.44), H * 0.87, 1.1 * u, "#6d140e");
    fg.fillStyle = vGrad(fg, H * 0.87, H, [[0, "#d8d2bb"], [1, "#8f8a78"]]); fg.fillRect(0, H * 0.87, W, H * 0.13);
    fg.strokeStyle = alpha(PIG.ink, 0.25); fg.lineWidth = 2; for (let i = -10; i < 24; i++) { fg.beginPath(); fg.moveTo(W * 0.5 + (i - 7) * 70 * u, H * 0.87); fg.lineTo(W * 0.5 + (i - 7) * 150 * u, H); fg.stroke(); }
    person(fg, W * (tall ? 0.74 : 0.6), H * 0.9, 1.25 * u, { flip: -1, robe: "#1d5fa0", inner: "#eeb02c", sash: "#eeb02c", hair: "qing", wind: 0.5, hem: 26, arms: [{ behind: 1, p: [-28, -122, -14, -100, 0.6] }, { p: [30, -132, 50, -156, 0.6] }], extra: (c, P) => { [[56, -174, 0.3], [70, -190, -0.4]].forEach(([x, y, a]) => { c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = "#fbfaf0"; c.fillRect(-7, -7, 14, 14); c.strokeStyle = PIG.ink; c.lineWidth = 1.2; c.strokeRect(-7, -7, 14, 14); c.fillStyle = PIG.cinnabar; [[-3, -3], [3, 3], [-3, 3], [3, -3]].forEach(([p, q]) => { c.beginPath(); c.arc(p, q, 1.7, 0, 7); c.fill(); }); c.restore(); }); } });
  },

  "bach-ma"({ bg, mid, fg, W, H, tall }) {
    const r = makeRng(139), u = tall ? 1 : 1.2;
    bg.fillStyle = vGrad(bg, 0, H, [[0, "#e58a83"], [0.4, "#f0a288"], [0.7, "#f9cf9a"], [1, "#e9a05a"]]); bg.fillRect(0, 0, W, H);
    disc(bg, W * 0.3, H * 0.56, 130 * u, "#fff0c4");
    [[0.85, 0.5, 480], [0.1, 0.46, 380]].forEach(([x, y, w]) => cloud(bg, W * x, H * y, w * u, "#f6b69a", 0.9, r));
    for (let i = 0; i < 6; i++) peak(bg, { x: W * (i / 5), base: H * 0.7, w: 330 * u, h: H * (0.07 + r() * 0.1), rng: r, top: "#f7f1ea", mid: "#a57aa0", foot: "#f3b98a", gold: 0.4, dark: "#6b3a66", steep: 0.8 });
    dune(mid, W, H, 0.69, "#e39a56", "#b05a34", r); dune(mid, W, H, 0.76, "#d6803f", "#93402a", r); 
    dune(fg, W, H, 0.86, "#a84c2c", "#4c1c20", r);
    horse(fg, W * (tall ? 0.52 : 0.55), H * 0.885, 1.6 * u, "#f8f7f1", { mane: "#d3dadb", far: "#c9cdd0", saddle: "#1c5f9e", rein: "#d1402b" });
    person(fg, W * (tall ? 0.52 : 0.55) - 10 * u, H * 0.885 - 72 * u, 1.05 * u, { robe: "#1f7f86", sash: "#eeb02c", hair: "long", wind: 1.2, hem: 24, skirt: 0.8, arms: [{ p: [26, -118, 46, -106, 0.7] }] });
  },

  "tuyet-son"({ bg, mid, fg, W, H, tall }) {
    const r = makeRng(150), u = tall ? 1 : 1.2;
    bg.fillStyle = vGrad(bg, 0, H, [[0, "#8fc1d8"], [0.42, "#bcdce5"], [1, "#eef6f4"]]); bg.fillRect(0, 0, W, H);
    disc(bg, W * 0.5, H * (tall ? 0.52 : 0.4), 92 * u, "#fdfdf6", alpha("#ffffff", 0.8));
    for (let i = 0; i < 7; i++) peak(bg, { x: W * (i / 6), base: H * 0.84, w: 300 * u, h: H * (0.22 + r() * 0.24), rng: r, top: "#ffffff", mid: "#8fbfd8", foot: "#dcecee", gold: 0.35, dark: "#2a6390", steep: 0.75 });
    mist(bg, W, H * 0.82, 130, "#eef6f4", 1);
    [-1, 1].forEach((s) => peak(mid, { x: W * 0.5 + s * W * 0.62, base: H * 1.04, w: 560 * u, h: H * 0.52, rng: r, top: "#ffffff", mid: "#2f75a4", foot: "#dcecee", steep: 0.5, dark: "#123f66" }));
    // The narrow ledge where the last cut hangs.
    peak(fg, { x: W * 0.5, base: H * 1.1, w: 560 * u, h: H * 0.3, rng: r, top: "#ffffff", mid: "#1f5c8c", foot: "#0e2f52", steep: 0.22, dark: "#0a2444" });
    person(fg, W * 0.5 - 92 * u, H * 0.838, 1.5 * u, { robe: "#24262e", inner: "#e9eef0", sash: "#d1402b", hair: "tail", wind: 1, lean: 5, arms: [{ behind: 1, p: [14, -170, 26, -196, 0.7] }, { p: [30, -176, 34, -200, 0.7] }], extra: (c, P) => { P("M30,-206 C52,-240 92,-252 128,-238 C96,-240 66,-226 40,-198 Z", "#f4f9fa", PIG.ink, 1.4); P("M28,-196 L40,-210", null, PIG.gold, 5); P("M32,-201 L18,-186", null, "#7a1d16", 6); } });
    person(fg, W * 0.5 + 96 * u, H * 0.842, 1.55 * u, { flip: -1, robe: "#d9a02e", inner: "#f7f1dc", sash: "#5b2a16", hair: "knot", wind: -0.6, lean: -9, arms: [{ behind: 1, p: [16, -132, 34, -126, 0.7] }, { p: [26, -140, 48, -150, 0.7] }], extra: (c, P) => { P("M46,-150 L104,-196 L108,-193 L50,-145 Z", "#eef4f5", PIG.ink, 1.2); P("M42,-154 L54,-142", null, PIG.gold, 4); } });
  }
};

function goat(c, x, y, s) {
  c.save(); c.translate(x, y); c.scale(s, s); const P = (d, f, st, lw = 2) => { const p = new Path2D(d); if (f) { c.fillStyle = f; c.fill(p); } if (st) { c.strokeStyle = st; c.lineWidth = lw; c.stroke(p); } };
  P("M-34,-26 L-34,0 M-24,-26 L-24,0 M20,-26 L20,0 M30,-26 L30,0", null, "#5c6b5c", 6);
  P("M-42,-50 C-30,-64 20,-62 34,-56 C40,-68 52,-76 62,-70 L74,-58 C70,-50 60,-50 54,-50 C50,-34 40,-22 24,-22 L-32,-22 C-44,-28 -46,-40 -42,-50 Z", "#fbfaf0", "#5c6b5c");
  P("M52,-72 C48,-86 38,-90 32,-90 M58,-72 C56,-86 48,-94 42,-96", null, "#7a5a2c", 4); P("M66,-54 L62,-40", null, "#fbfaf0", 5); c.restore();
}
function wildGoose(c, x, y, s) { c.save(); c.translate(x, y); c.scale(s, s); c.strokeStyle = PIG.ink; c.lineWidth = 7; c.lineCap = "round"; c.beginPath(); c.moveTo(-26, -8); c.quadraticCurveTo(-10, -18, 0, 0); c.quadraticCurveTo(10, -18, 26, -8); c.stroke(); c.restore(); }
function steppe(c, W, y, H, cols, r, amp) {
  const n = makeNoise(r); c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W; x += 12) c.lineTo(x, y + n(x / 260, 3) * H * amp); c.lineTo(W, H); c.closePath(); c.fillStyle = vGrad(c, y - H * amp, H, [[0, cols[0]], [1, cols[1]]]); c.fill();
  c.lineCap = "round";
  for (let i = 0; i < W / 2.4; i++) { const x = r() * W, k = r(), gy = y + H * amp + k * (H - y), h = 6 + k * 34; if (gy > H + 20) continue; c.beginPath(); c.moveTo(x, gy); c.quadraticCurveTo(x + 3, gy - h * 0.6, x + 10 + k * 14, gy - h); c.strokeStyle = alpha(r() < 0.3 ? PIG.gold : cols[1], 0.35 + r() * 0.4); c.lineWidth = 1 + k * 1.6; c.stroke(); }
}
function yurt(c, x, y, w) { c.fillStyle = "#f5e9c9"; c.beginPath(); c.moveTo(x - w / 2, y); c.lineTo(x - w / 2, y - w * 0.3); c.quadraticCurveTo(x - w * 0.3, y - w * 0.56, x, y - w * 0.6); c.quadraticCurveTo(x + w * 0.3, y - w * 0.56, x + w / 2, y - w * 0.3); c.lineTo(x + w / 2, y); c.closePath(); c.fill(); c.strokeStyle = "#7a4318"; c.lineWidth = 2; c.stroke(); c.fillStyle = PIG.cinnabar; c.fillRect(x - w / 2, y - w * 0.33, w, w * 0.06); c.fillStyle = "#6b2f16"; c.fillRect(x - w * 0.09, y - w * 0.24, w * 0.18, w * 0.24); }
function smoke(c, x, y, h, w, col, r) { for (let i = 0; i < 26; i++) { const t = i / 26, px = x + Math.sin(t * 5 + x) * w * 0.6 * t + t * w * 1.4, py = y - h * t, R = w * (0.25 + t * 0.9), g = c.createRadialGradient(px, py, 0, px, py, R); g.addColorStop(0, alpha(col, 0.34 * (1 - t * 0.8))); g.addColorStop(1, alpha(col, 0)); c.fillStyle = g; c.fillRect(px - R, py - R, R * 2, R * 2); } }
function flame(c, x, y, h, r) {
  [["#d8321a", 1], ["#f58220", 0.7], ["#ffd34d", 0.4]].forEach(([col, k]) => { const w = h * 0.42 * k, H = h * k, l = (r() - 0.5) * w * 0.8; c.beginPath(); c.moveTo(x - w, y + 30); c.bezierCurveTo(x - w * 1.3, y - H * 0.4, x - w * 0.2, y - H * 0.45, x + l, y - H); c.bezierCurveTo(x + l + w * 0.1, y - H * 0.6, x + w * 0.7, y - H * 0.7, x + w * 0.62, y - H * 0.86); c.bezierCurveTo(x + w * 1.2, y - H * 0.4, x + w * 1.1, y - H * 0.1, x + w, y + 30); c.closePath(); c.fillStyle = col; c.fill(); });
}
function banner(c, x, y, h, col) { c.strokeStyle = "#2a1a14"; c.lineWidth = Math.max(2, h * 0.022); c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - h); c.stroke(); c.beginPath(); c.moveTo(x, y - h * 0.98); c.bezierCurveTo(x + h * 0.2, y - h * 1.04, x + h * 0.3, y - h * 0.88, x + h * 0.5, y - h * 0.94); c.lineTo(x + h * 0.38, y - h * 0.8); c.lineTo(x + h * 0.48, y - h * 0.62); c.bezierCurveTo(x + h * 0.3, y - h * 0.58, x + h * 0.2, y - h * 0.7, x, y - h * 0.62); c.closePath(); c.fillStyle = col; c.fill(); c.strokeStyle = alpha(PIG.gold, 0.9); c.lineWidth = 1.5; c.stroke(); }
function brazier(c, x, y, s, r) { flame(c, x, y - 122 * s, 170 * s, r); c.save(); c.translate(x, y); c.scale(s, s); const p = new Path2D("M-52,-122 L52,-122 C48,-86 24,-76 12,-72 L14,-22 L34,0 L-34,0 L-14,-22 L-12,-72 C-24,-76 -48,-86 -52,-122 Z"); c.fillStyle = "#3a1d18"; c.fill(p); c.strokeStyle = PIG.gold; c.lineWidth = 2.4; c.stroke(p); c.stroke(new Path2D("M-46,-108 L46,-108 M-13,-62 L13,-62")); c.restore(); }
function boat(c, x, y, s, o) {
  c.save(); c.translate(x, y); c.scale(s, s); c.lineJoin = "round"; const P = (d, f, st, lw = 2) => { const p = new Path2D(d); if (f) { c.fillStyle = f; c.fill(p); } if (st) { c.strokeStyle = st; c.lineWidth = lw; c.stroke(p); } };
  if (o.sail) { P("M0,-14 L0,-190", null, "#3a2015", 5); P("M2,-186 C44,-170 66,-110 58,-40 L2,-32 Z", o.sail, PIG.gold); for (let i = 1; i < 6; i++) P(`M2,${-186 + i * 26} C24,${-184 + i * 26} 40,${-176 + i * 25} ${36 + i * 5},${-172 + i * 26}`, null, "#8a4a14", 2); }
  P("M-128,-34 C-96,-14 80,-14 126,-42 C116,-8 90,10 62,12 L-72,12 C-104,8 -122,-10 -128,-34 Z", "#5b2f1b", PIG.gold);
  P("M-118,-20 C-60,-4 70,-4 118,-28", null, "#c98a4a", 2);
  P("M-140,14 C-80,22 90,22 150,12 M-100,24 C-40,30 60,30 110,22", null, "rgba(255,255,255,.6)", 2);
  if (o.duet) {
    P("M-116,-28 L-116,-70 C-104,-96 -66,-96 -54,-70 L-54,-20 Z", "#a8763a", PIG.gold); for (let i = 0; i < 5; i++) P(`M${-108 + i * 11},-26 L${-108 + i * 11},-84`, null, "rgba(60,30,10,.4)", 1.5);
  }
  c.restore();
  if (o.duet) {
    // She plays the zither, he plays the flute.
    seated(c, x - 2 * s, y - 14 * s, s * 0.62, "#1f7f86", "#f3e9d0");
    person(c, x + 74 * s, y - 16 * s, s * 0.6, { flip: -1, robe: "#2b4a7c", inner: "#f7ecd6", sash: "#e8a33a", hair: "tail", wind: 1, arms: [{ behind: 1, p: [20, -142, 30, -158, 0.8] }, { p: [30, -134, 44, -154, 0.9] }], extra: (g, P) => P("M8,-162 L66,-142", null, "#7fae4c", 4.5) });
  } else if (o.sail) person(c, x - 62 * s, y - 14 * s, s * 0.5, { robe: "#d1402b", sash: PIG.ink, hair: "knot", wind: 1, arms: [{ p: [24, -126, 40, -110] }] });
}
function seated(c, x, y, s, robe, inner) {
  c.save(); c.translate(x, y); c.scale(s, s); c.lineJoin = "round"; const P = (d, f, st, lw = 2) => { const p = new Path2D(d); if (f) { c.fillStyle = f; c.fill(p); } if (st) { c.strokeStyle = st; c.lineWidth = lw; c.stroke(p); } }, g = PIG.gold;
  P("M-14,-122 C-34,-100 -34,-60 -44,-30 L-24,-34 C-14,-60 -4,-90 2,-112 Z", PIG.ink);
  P("M-16,-88 C-24,-54 -56,-26 -66,0 L62,0 C54,-20 30,-34 18,-44 C16,-62 16,-78 12,-88 Q-2,-96 -16,-88 Z", robe, g);
  P("M-8,-90 L0,-66 L8,-90 Z", inner); P("M-18,-52 L18,-52 L17,-43 L-20,-43 Z", PIG.cinnabar);
  P("M-26,-26 L104,-34 L106,-24 L-24,-14 Z", "#3a1a12", g); for (let i = 0; i < 4; i++) P(`M-22,${-23 + i * 2.2} L102,${-32 + i * 2.2}`, null, "rgba(255,240,200,.7)", 0.8);
  P("M10,-84 C26,-70 40,-54 56,-44 L50,-30 C32,-36 16,-46 4,-60 Z M-14,-84 C-10,-62 0,-46 20,-38 L16,-24 C-10,-30 -26,-50 -26,-72 Z", robe, g);
  P("M-4,-104 L-4,-88 L6,-88 L6,-104 Z", "#e9c6a2"); c.beginPath(); c.ellipse(2, -112, 11, 13, 0, 0, 7); c.fillStyle = "#e9c6a2"; c.fill();
  P("M-10,-106 C-16,-130 10,-134 14,-118 C6,-122 -2,-120 -4,-108 Z", PIG.ink); P("M-8,-124 C-12,-138 8,-140 5,-126 Z", PIG.ink); P("M-12,-130 L12,-134", null, g, 2.6); c.restore();
}
function snakeSword(c, x, y, s) {
  c.save(); c.translate(x, y); c.rotate(0.1); c.scale(s, s); c.lineCap = "round"; c.lineJoin = "round";
  // Blade is a gold snake: tail coils into the hilt, forked tongue is the tip. It stands hilt down.
  const pts = []; for (let i = 0; i <= 60; i++) { const t = i / 60; pts.push([Math.sin(t * 15) * 6.5 * (1 - t * 0.55), -52 - t * 210]); }
  const body = (w, col) => { for (let i = 0; i < 60; i++) { c.beginPath(); c.moveTo(...pts[i]); c.lineTo(...pts[i + 1]); c.lineWidth = w * (1.05 - i / 150); c.strokeStyle = col; c.stroke(); } };
  body(17, "#5b330c"); body(14, "#e8b030"); body(5, "#fbe08a"); body(1.8, "#2e8f62");
  for (let i = 3; i < 58; i += 3) { c.beginPath(); c.arc(pts[i][0], pts[i][1], 4.4, 0.3, 2.8); c.strokeStyle = alpha("#5b330c", 0.7); c.lineWidth = 1; c.stroke(); }
  const P = (d, f, st, lw = 2) => { const p = new Path2D(d); if (f) { c.fillStyle = f; c.fill(p); } if (st) { c.strokeStyle = st; c.lineWidth = lw; c.stroke(p); } }, [hx, hy] = pts[60];
  c.save(); c.translate(hx, hy); P("M-9,6 C-14,-8 -9,-24 0,-30 C9,-24 14,-8 9,6 Z", "#e8b030", "#5b330c", 2); P("M0,-30 L0,-46 C-2,-56 -9,-60 -12,-70 M0,-46 C2,-56 9,-60 12,-70", null, "#e8b030", 4); c.fillStyle = "#8e2018"; [-5, 5].forEach((e) => { c.beginPath(); c.arc(e, -12, 2.2, 0, 7); c.fill(); }); c.restore();
  P("M-3,-60 C-16,-70 -34,-66 -40,-54 C-28,-58 -16,-52 -4,-46 L4,-46 C16,-52 28,-58 40,-54 C34,-66 16,-70 3,-60 Z", "#e8b030", "#5b330c", 2);
  P("M0,-52 C-20,-50 -26,-38 -14,-32 C2,-26 20,-34 22,-22 C22,-10 0,-14 -4,-4 C-4,4 8,4 12,0", null, "#5b330c", 13); P("M0,-52 C-20,-50 -26,-38 -14,-32 C2,-26 20,-34 22,-22 C22,-10 0,-14 -4,-4 C-4,4 8,4 12,0", null, "#e8b030", 9.5);
  c.restore();
}
function stag(c, x, y, s, col) {
  c.save(); c.translate(x, y); c.scale(s, s); c.lineCap = "round"; c.lineJoin = "round"; c.fillStyle = c.strokeStyle = col;
  c.fill(new Path2D("M-62,-84 C-50,-96 -10,-92 20,-92 C34,-98 42,-116 50,-134 C54,-144 64,-148 72,-144 L92,-130 C94,-124 88,-122 82,-124 L72,-122 C66,-104 60,-84 50,-68 L44,-56 L46,-28 L42,-2 L34,-2 L36,-28 L30,-54 L22,-56 L18,-30 L20,-2 L12,-2 L8,-30 L8,-56 C-10,-52 -28,-54 -38,-58 L-36,-38 L-44,-24 L-42,-2 L-50,-2 L-52,-24 L-50,-40 L-54,-56 L-62,-40 L-66,-22 L-62,-2 L-70,-2 L-76,-22 L-70,-46 C-74,-60 -72,-76 -62,-84 Z M-64,-82 L-78,-90 L-70,-74 Z"));
  c.lineWidth = 5; c.stroke(new Path2D("M58,-142 C44,-160 46,-184 34,-204 M50,-160 C38,-166 28,-164 20,-172 M47,-180 C36,-184 28,-184 18,-194 M66,-144 C62,-166 74,-184 70,-208 M65,-164 C76,-168 82,-174 90,-184 M71,-186 C80,-190 86,-198 90,-206"));
  c.restore();
}
function dune(c, W, H, y, light, dark, r) { const n = makeNoise(r), a = r() * 9; c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W; x += 10) c.lineTo(x, H * y + Math.sin(x / W * 4 + a) * H * 0.025 + n(x / 400, 2) * H * 0.02); c.lineTo(W, H); c.closePath(); c.fillStyle = vGrad(c, H * y - 40, H, [[0, light], [1, dark]]); c.fill(); c.strokeStyle = alpha(PIG.gold, 0.8); c.lineWidth = 2; c.stroke(); c.save(); c.clip(); for (let i = 1; i < 26; i++) { c.beginPath(); for (let x = 0; x <= W; x += 14) c.lineTo(x, H * y + i * i * 0.9 + i * 8 + Math.sin(x / W * 4 + a + i * 0.14) * H * 0.025 + n(x / 300 + i * 0.2, 2) * H * 0.02); c.strokeStyle = alpha(i % 3 ? dark : PIG.gold, 0.28); c.lineWidth = 1.4; c.stroke(); } c.restore(); }
