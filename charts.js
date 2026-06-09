const SVGNS = "http://www.w3.org/2000/svg";
const el = (n, a = {}) => {
  const e = document.createElementNS(SVGNS, n);
  for (const k in a) e.setAttribute(k, a[k]);
  return e;
};
function smoothPath(pts) {
  if (pts.length < 2) return "";
  let d = `M ${pts[0][0]} ${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    const c1x = p1[0] + (p2[0] - p0[0]) / 6, c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6, c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C ${c1x} ${c1y} ${c2x} ${c2y} ${p2[0]} ${p2[1]}`;
  }
  return d;
}

/* ============== TRANSACTION VOLUME (F) — 3 stacked series ============== */
function buildVolume() {
  const box = document.getElementById("volChart");
  if (!box) return;
  const W = box.clientWidth - 48;   // matches CSS svg inset (left 42 + right 6)
  const H = box.clientHeight - 30;  // matches CSS svg inset (bottom 22 + top ~8)
  const N = 30, vMax = 1300;        // thousands of USD; top grid = $1.2M

  // deterministic daily volumes (thousands USD)
  const payin = [], payout = [], stable = [];
  for (let i = 0; i < N; i++) {
    payin.push(232 + 70 * Math.sin(i * 0.5) + 40 * Math.sin(i * 0.18) + i * 1.6);
    payout.push(196 + 55 * Math.cos(i * 0.45) + 26 * Math.sin(i * 0.3) + i * 1.0);
    stable.push(46 + 20 * Math.sin(i * 0.8 + 1) + i * 0.5);
  }

  const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: "none" });
  const defs = el("defs"); svg.appendChild(defs);
  const mkGrad = (id, c) => {
    const g = el("linearGradient", { id, x1: 0, y1: 0, x2: 0, y2: 1 });
    g.appendChild(el("stop", { offset: "0%", "stop-color": c, "stop-opacity": "0.42" }));
    g.appendChild(el("stop", { offset: "100%", "stop-color": c, "stop-opacity": "0.04" }));
    defs.appendChild(g);
  };
  mkGrad("gPayin", "#73f97c"); mkGrad("gPayout", "#5a78c4"); mkGrad("gStable", "#46d6c5");

  const x = i => (W * i) / (N - 1);
  const y = v => H - (v / vMax) * H;

  // cumulative stacks (bottom -> top): payin, +payout, +stable
  const base = new Array(N).fill(0);
  const lvl1 = payin.map((v, i) => base[i] + v);
  const lvl2 = lvl1.map((v, i) => v + payout[i]);
  const lvl3 = lvl2.map((v, i) => v + stable[i]);

  const band = (lower, upper, fill, stroke) => {
    const top = upper.map((v, i) => [x(i), y(v)]);
    const bot = lower.map((v, i) => [x(i), y(v)]).reverse();
    const topPath = smoothPath(top);
    // build area: top smooth path, then line down/back along bottom
    let d = topPath;
    bot.forEach(p => { d += ` L ${p[0]} ${p[1]}`; });
    d += " Z";
    svg.appendChild(el("path", { d, fill }));
    svg.appendChild(el("path", { d: topPath, fill: "none", stroke, "stroke-width": 1.6, "stroke-linejoin": "round" }));
  };
  band(base, lvl1, "url(#gPayin)", "#73f97c");
  band(lvl1, lvl2, "url(#gPayout)", "#6b8ad6");
  band(lvl2, lvl3, "url(#gStable)", "#5ee3d3");

  box.appendChild(svg);

  // x-axis date labels (30d ending May 21, 2026)
  const xa = document.getElementById("volXAxis");
  if (xa) {
    const labels = ["Apr 22", "Apr 27", "May 02", "May 07", "May 12", "May 17", "May 21"];
    xa.innerHTML = labels.map(l => `<span>${l}</span>`).join("");
  }
}

/* ============== UPTIME SPARKLINE (H) ============== */
function buildSpark() {
  const box = document.getElementById("upSpark");
  if (!box) return;
  const W = box.clientWidth, H = box.clientHeight;
  const N = 34;
  const vals = [];
  for (let i = 0; i < N; i++) {
    let v = 0.93 + 0.06 * Math.sin(i * 0.7);
    if (i === 11) v = 0.34;          // incident 1
    if (i === 24) v = 0.18;          // incident 2
    vals.push(Math.max(0.05, Math.min(1, v)));
  }
  const svg = el("svg", { width: W, height: H, viewBox: `0 0 ${W} ${H}` });
  const defs = el("defs"); svg.appendChild(defs);
  const g = el("linearGradient", { id: "gSpark", x1: 0, y1: 0, x2: 0, y2: 1 });
  g.appendChild(el("stop", { offset: "0%", "stop-color": "#73f97c", "stop-opacity": "0.35" }));
  g.appendChild(el("stop", { offset: "100%", "stop-color": "#73f97c", "stop-opacity": "0" }));
  defs.appendChild(g);

  const pad = 3;
  const x = i => pad + ((W - 2 * pad) * i) / (N - 1);
  const y = v => pad + (H - 2 * pad) * (1 - v);
  const pts = vals.map((v, i) => [x(i), y(v)]);
  const line = smoothPath(pts);
  svg.appendChild(el("path", { d: `${line} L ${pts[N - 1][0]} ${H} L ${pts[0][0]} ${H} Z`, fill: "url(#gSpark)" }));
  svg.appendChild(el("path", { d: line, fill: "none", stroke: "#73f97c", "stroke-width": 1.4, "stroke-linejoin": "round" }));
  // mark the two incident dips
  [11, 24].forEach(i => svg.appendChild(el("circle", { cx: pts[i][0], cy: pts[i][1], r: 2.2, fill: "#ff5b5b" })));
  box.appendChild(svg);
}

window.addEventListener("load", () => {
  buildVolume();
  buildSpark();
});
