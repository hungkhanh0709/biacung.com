/* Small vector drawings for the Kim Dung page. Weapons stand upright, centered on x = 0, y from -280 to 280. */
(() => {
  const gold = "#e3c06a", ink = "#14161c";
  const snake = (() => {
    const pts = [];
    for (let i = 0; i <= 60; i++) { const t = i / 60; pts.push(`${(Math.sin(t * 15) * 13 * (1 - t * 0.55)).toFixed(1)},${(170 - t * 370).toFixed(1)}`); }
    return `M${pts.join("L")}`;
  })();

  const parts = {
    heavyBlade: `<path d="M-27 160V-262Q-27-280 0-280Q27-280 27-262V160Z" fill="#101117" stroke="#a5372a" stroke-width="3"/><path d="M-9 150V-255M9 150V-255" stroke="#7c2a22" stroke-width="3"/>`,
    heavyHilt: `<path d="M-52 160H52V182H-52Z" fill="#3a2a22" stroke="${gold}" stroke-width="3"/><path d="M-11 182H11V262H-11Z" fill="#5b1a14"/><path d="M-11 196l22 12M-11 214l22 12M-11 232l22 12" stroke="${gold}" stroke-width="3"/><circle cy="270" r="15" fill="#3a2a22" stroke="${gold}" stroke-width="3"/>`,
    saberTip: `<path d="M-20-60C-26-130-18-210 26-280C46-220 46-130 30-60L8-72Z" fill="#23242c" stroke="${gold}" stroke-width="3"/><path d="M4-74C0-140 8-205 26-252" fill="none" stroke="#b0b7bf" stroke-width="4"/>`,
    saberBase: `<path d="M-18 160C-10 90-14 10-20-60L8-72L30-60C26 10 24 90 20 160Z" fill="#23242c" stroke="${gold}" stroke-width="3"/><path d="M5 158C8 80 6 0 4-66" fill="none" stroke="#b0b7bf" stroke-width="4"/><path d="M-6 130c14-20-10-30 4-50s-10-34 6-56" fill="none" stroke="${gold}" stroke-width="3"/><ellipse cy="168" rx="42" ry="13" fill="#5b1612" stroke="${gold}" stroke-width="3"/><path d="M-10 180C-6 215-10 235-18 262L6 268C12 240 14 210 11 180Z" fill="#8e2018"/><circle cx="-8" cy="270" r="14" fill="none" stroke="${gold}" stroke-width="7"/>`,
    swordTip: `<path d="M-13-50V-250L0-280L13-250V-50L2-62Z" fill="#dfeaf0" stroke="#5f7f94" stroke-width="2.5"/><path d="M0-60V-268" stroke="#7fa2b6" stroke-width="3"/>`,
    swordBase: `<path d="M-13 160V-50L2-62L13-50V160Z" fill="#dfeaf0" stroke="#5f7f94" stroke-width="2.5"/><path d="M0 158V-56" stroke="#7fa2b6" stroke-width="3"/><path d="M-46 152C-30 172-14 160 0 160S30 172 46 152C44 182 18 184 0 184S-44 182-46 152Z" fill="#17594f" stroke="${gold}" stroke-width="3"/><path d="M-9 184H9V256H-9Z" fill="#17594f"/><path d="M-9 200H9M-9 216H9M-9 232H9" stroke="${gold}" stroke-width="3"/><path d="M0 254l15 12-15 14-15-14Z" fill="${gold}"/>`,
    staff: `<path d="M0-278V278" stroke="#1d6b45" stroke-width="22" stroke-linecap="round"/><path d="M0-278V278" stroke="#4fc07f" stroke-width="15" stroke-linecap="round"/><path d="M-4-272V272" stroke="#c8f5d4" stroke-width="3"/>${[-210, -130, -48, 36, 122, 206].map((y) => `<path d="M-12 ${y}H12" stroke="#1d6b45" stroke-width="6" stroke-linecap="round"/>`).join("")}<path d="M10-48c22-6 34-22 40-40-22 4-36 18-40 40M-10 122c-22-6-34-22-40-40 22 4 36 18 40 40" fill="#4fc07f" stroke="#1d6b45" stroke-width="2"/>`,
    snake: `<path d="${snake}" fill="none" stroke="#5b330c" stroke-width="27" stroke-linejoin="round"/><path d="${snake}" fill="none" stroke="#e8b030" stroke-width="21" stroke-linejoin="round"/><path d="${snake}" fill="none" stroke="#fbe08a" stroke-width="7"/><path d="${snake}" fill="none" stroke="#2e8f62" stroke-width="2.5"/><path d="M-13-192C-22-214-13-238 5-246C20-236 26-214 17-192Z" fill="#e8b030" stroke="#5b330c" stroke-width="3"/><path d="M4-246V-258C2-268-6-272-10-282M4-258C6-268 14-272 18-282" fill="none" stroke="#d1402b" stroke-width="5" stroke-linecap="round"/><circle cx="-4" cy="-216" r="4" fill="#8e2018"/><circle cx="11" cy="-216" r="4" fill="#8e2018"/><path d="M0 166C-34 160-44 184-24 194C4 206 40 190 42 214C44 236 4 224-4 244C-8 262 14 266 26 256" fill="none" stroke="#5b330c" stroke-width="22" stroke-linecap="round"/><path d="M0 166C-34 160-44 184-24 194C4 206 40 190 42 214C44 236 4 224-4 244C-8 262 14 266 26 256" fill="none" stroke="#e8b030" stroke-width="16" stroke-linecap="round"/>`,
    blood: `<path d="M-14 160C-46 100 26 50-8-20S14-150 0-200C2-240 24-262 44-280C46-240 40-215 42-190C50-130 12-90 28-20S-4 100 16 160Z" fill="#b3201a" stroke="#ff9a80" stroke-width="3"/><path d="M-2 156C-26 100 40 50 8-20S30-150 20-200" fill="none" stroke="#ffb7a1" stroke-width="3"/><path d="M-38 158H40V174H-38Z" fill="#1c1216" stroke="${gold}" stroke-width="3"/><path d="M-9 174H11L7 262H-13Z" fill="#1c1216"/><path d="M-10 192H10M-11 210H9M-12 228H8M-12 246H7" stroke="${gold}" stroke-width="3"/>`,
    pair: `<g transform="translate(-34 0) rotate(-5)"><path d="M-15 160V-210C-15-240 0-262 20-280V160Z" fill="#eef5f7" stroke="#476a80" stroke-width="3"/><path d="M-36 158H36V172H-36Z" fill="${gold}"/><path d="M-9 172H11V262H-9Z" fill="#8e2018"/></g><g transform="translate(40 0) rotate(5)"><path d="M15 160V-60C15-90 0-112-20-130V160Z" fill="#eef5f7" stroke="#476a80" stroke-width="3"/><path d="M-36 158H36V172H-36Z" fill="${gold}"/><path d="M-11 172H9V262H-11Z" fill="#8e2018"/></g>`,
    token: [-88, 0, 88].map((x, i) => `<g transform="translate(${x} ${[40, 0, 60][i]}) scale(${[0.82, 1, 0.74][i]})"><path d="M-34-190H34L42 170L0 200L-42 170Z" fill="#f3efe2" stroke="#a8661b" stroke-width="4"/><path d="M0 100C-34 80-26 30-8 6C-8 30 4 30 2 0C2-30-8-50 6-80C10-50 36-20 30 30C40 60 26 92 0 100Z" fill="#e8622c"/><path d="M2 92C-14 80-8 58 4 40C10 58 20 70 2 92Z" fill="#ffd34d"/><path d="M-20-160H20M-20-142H12M-20-124H18M-18 130H18M-12 148H12" stroke="#a8661b" stroke-width="5"/></g>`).join("")
  };

  const eagle = "M44,2C52,-2 60,0 64,6L56,8C48,16 34,16 22,14C6,20 -20,24 -46,20L-62,30L-58,18L-70,14L-46,10C-34,8 -22,4 -14,0C-26,-22 -52,-46 -96,-56C-92,-62 -80,-62 -72,-62C-78,-68 -72,-72 -60,-70C-62,-78 -52,-78 -42,-74C-14,-62 8,-34 18,-6C26,-34 50,-62 92,-74C90,-66 84,-60 78,-56C86,-56 82,-50 74,-46C80,-42 74,-38 66,-34C52,-24 40,-12 34,0Z";

  window.KimDungArt = {
    parts, eagle, gold, ink,
    weapons: {
      heavy: parts.heavyBlade + parts.heavyHilt,
      saber: parts.saberBase + parts.saberTip,
      sword: parts.swordBase + parts.swordTip,
      staff: parts.staff, snake: parts.snake, blood: parts.blood, pair: parts.pair, token: parts.token
    }
  };
})();
