/*
  How AITP Works: the explainer of ONITO's Autoimmune Treatment Planner (AITP), in twelve steps. Patients with rheumatoid
  arthritis get the same first medicine, and it fails for most. Their joints hold different dysregulated immune cells. A
  synovium biopsy is sequenced cell by cell, and the AITP model (the ONITO ring) turns that gene activity into a ring
  signature of the patient: the abundance of each immune cell type. The ring signature points to the cause of
  inflammation and to the medicine that blocks it, so each patient gets a medicine likely to work the first time.

  On a dex page: a <canvas class="loop-anim onito">, and this script. There is no music. The story is 78 seconds long,
  and then it begins again; a click on the animation pauses it and plays it again.
    <span class="loop-stage"><canvas class="loop-anim onito" width="1920" height="1080"></canvas></span>
    <script src="assets/aitp-anim.js" defer></script>
  The canvas can have any size and shape (the page CSS sets it): a wide scene fills a wide screen, and a tall one a phone.
  Only the ONITO colours are used. Every frame is a pure function of the time. Each step melts into the next one, and what
  stays on the screen from one step to the next (the patients, the tissue samples, the gene activity, the ring) carries
  on, and does not fade out and in.
  Poppins (SIL Open Font License 1.1) comes from poppins-400.woff2 and poppins-500.woff2 next to this script.
*/
(() => {
'use strict';
const cv = document.querySelector('canvas.loop-anim');
if (!cv || !cv.getContext) return;
const HERE = document.currentScript ? document.currentScript.src : location.href;
// ---------- the animation: one frame is a pure function of the time ----------
const AITP = (() => {
'use strict';
// ---------- settings ----------
const NAVY = '#002240', BLUE = '#0061e0', GREEN = '#7ed958', RED = '#d9534f', YELLOW = '#f5c33b', PALE = '#b9d3f6', GREY = '#b3c2d4', BG = '#f6f6f6', WHITE = '#ffffff';
const CELL = { endo: NAVY, fib: GREEN, my: BLUE, t: RED, b: YELLOW, nk: PALE };
const COLORS = Object.values(CELL);                    // endothelial, fibroblast, myeloid, T cell, B cell, natural killer cell
const SPOTS = [[0, 0], [-12, -10], [12, -10], [-12, 10], [12, 10], [0, -19], [0, 19]];   // cells inside a tissue sample
const MIX = [['t', 'b', 't', 'b', 't', 'b', 'my'], ['fib', 'fib', 'fib', 'my', 'fib', 'fib', 'endo'], ['my', 'my', 'my', 't', 'my', 'endo', 'my']];
const COUNTS = [100, 36, 340, 780, 796, 58];           // cells of each type in the patient's synovium: the ring signature
const WIDTHS = [60, 44, 72, 52, 66, 40, 58];           // gene activity bars, one row per cell
const STEPS = [                                        // the captions, and how long each step lasts
  ['Rheumatoid arthritis (RA) is a heterogeneous autoimmune disease', 5],
  ['The same medicine works for some patients and fails for others.', 6],
  ['Each patient has different dysregulated immune cells known as disease heterogeneity.', 6.5],
  ['Traditional diagnosis cannot easily tell which immune cells are dysregulated.', 5.5],
  ['A synovium biopsy is sequenced cell by cell with single-cell RNA sequencing (scRNA-seq).', 7],
  ['AITP is a healthtech AI model by ONITO that counts cell types, calculates relative abundance of immune cells and recommends target disease-modifying antirheumatic drugs (DMARDs) of every cell.', 9],
  ['Counting each cell type reveals the cell-type abundance phenotype (CTAP).', 7],
  ['RA medicines target specific causes of inflammation: TNF-α, IL-6 or B cells.', 7],
  ['AITP matches the CTAP to one of 14 US FDA-approved RA medicines.', 7],
  ['Precision medicine: each patient gets a medicine matched to their own immune cells and likely to work the first time.', 6.5],
  ['Every step follows transparent and explainable rules', 5.5],
  ['Based on research by Soumya Raychaudhuri at Boston\'s Broad Institute', 6]
];
const STARTS = STEPS.map((_, i) => STEPS.slice(0, i).reduce((a, s) => a + s[1], 0));
const LOOP = STARTS[STEPS.length - 1] + STEPS[STEPS.length - 1][1];
const OVER = 0.6;                                      // seconds that a step melts into the next: it starts this early, while the last one fades

const WIDE = {                                         // the wide scene, in a 640x360 space
  W: 640, H: 360, tall: false, zp: 1, zs: 1, zb: 1, pillUp: 50,
  patients: [170, 320, 470], personY: 115, nameY: 180, drugY: 215, sampleY: 222, sampleLabelY: 278, cells: ['T and B cells', 'Fibroblasts', 'Myeloid cells'],
  mark: [320, 160], endScale: 1.3, endLabelY: 270,
  biopsy: [120, 220], rows: [260, 75, 28], geneLabel: [400, 278],
  dataRows: [40, 70, 28], model: [370, 150], pillOut: [535, 191], pillLabel: [535, 235], signature: 'Cell type abundance',
  donut: [320, 165, 80], ctapLabel: [320, 278],
  small: [130, 180, 55], chipX: 360, chipYs: [110, 180, 250], drugX: 507, block: [495, 404],
  drugsLabel: [320, 70], caps: { cols: 7, x0: 140, dx: 60, y0: 125, dy: 45, w: 40 }, pick: [320, 215], pickScale: 2.2, drug: [320, 272],
  chain: [[90, 160], [235, 160], [380, 160], [550, 160]], chainLabel: [0, 45],
  caption: [348, 560], align: 'left'
};
// The tall scene is 360 wide, and from 540 high (2:3, a phone video) to 780 high (a tall phone): the height is the height of the
// screen, so that nothing is left empty at the top and the bottom. The places of things are spread over the height, and the
// patients, the tissue samples, the ring and the logo are drawn bigger. extent: the top and the bottom of what each step
// shows, so that it can be put in the middle of the room above its caption.
function makeTall(h) {
  const f = h / 540, Y = (y) => y * f, t = clamp01((f - 1) / 0.35);
  const zp = 1.5 + 0.45 * t, zs = 1.2 + 0.2 * t, zb = 1.3 + 0.3 * t, endScale = 1.6 + 0.5 * t, dr = 100 + 18 * t;
  const p = Y(140), nameY = p + 26 * zp + 26, sampleY = nameY + 40 + 60 * (f - 1) + 32 * zs, sampleLabelY = sampleY + 32 * zs + 22;
  const model = Y(275), donutY = Y(190), markY = Y(190);
  const rowsTop = Y(170), geneY = rowsTop + 6 * 30 * f + 8 + 38, biopsyY = geneY - 32 * zb - 26;   // the label of the biopsy is on the line of the label of the gene rows
  const L = {
    W: 360, H: h, tall: true, zp, zs, zb, pillUp: 28 * zp + 22,
    patients: [70, 180, 290], personY: p, nameY, drugY: nameY + 35, sampleY, sampleLabelY, cells: ['T + B', 'Fibroblast', 'Myeloid'],
    mark: [180, markY], endScale, endLabelY: markY + 47 * endScale + 40,
    biopsy: [70, biopsyY], rows: [150, rowsTop, 30 * f], geneLabel: [220, geneY],
    dataRows: [110, Y(28), 20 * f], model: [100, model], pillOut: [280, model + 41], pillLabel: [280, model + 85], signature: 'Cell type abundance',
    donut: [180, donutY, dr], ctapLabel: [180, donutY + dr + 55],
    small: [180, Y(100), 55], stack: { x: 130, chips: [200, 238, 276].map(Y), names: [336, 374, 412].map(Y) },
    drugsLabel: [180, Y(60)], caps: { cols: 4, x0: 84, dx: 64, y0: Y(120), dy: 42 * f, w: 50 }, pick: [180, Y(336)], pickScale: 2, drug: [180, Y(396)],
    chain: [90, 170, 250, 330].map((y) => [110, Y(y)]), chainLabel: [40, 0],
    caption: [h - 10, 320], align: 'center'
  };
  const head = p - 25 * zp;
  L.extent = [
    [head, nameY + 10], [head, nameY + 16], [head, sampleLabelY + 10], [head, sampleLabelY + 10],
    [Math.min(rowsTop - 8, biopsyY - 32 * zb - 3), geneY + 10], [L.dataRows[1] - 8, model + 93], [donutY - dr - 13, L.ctapLabel[1] + 10],
    [L.small[1] - 68, L.stack.names[2] + 10], [L.drugsLabel[1] - 10, L.drug[1] + 16], [head, L.drugY + 10],
    [L.chain[0][1] - 14, L.chain[3][1] + 14], [markY - 47 * endScale, L.endLabelY + 14]
  ];
  return L;
}

// ---------- small helpers ----------
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const lerp = (a, b, k) => a + (b - a) * k;
const lerp2 = (p, q, k) => [lerp(p[0], q[0], k), lerp(p[1], q[1], k)];
const mod = (a, n) => ((a % n) + n) % n;
const ease = (x) => x * x * x * (x * (x * 6 - 15) + 10);                // smootherstep: it starts and stops gently, in both speed and acceleration
const tw = (u, start, dur) => ease(clamp01((u - start) / dur));          // 0 before start, 1 after start + dur
const back = (x) => { const k = clamp01(x) - 1; return 1 + 2.2 * k * k * k + 1.2 * k * k; };   // a little overshoot, for things that pop in
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mixc = (a, b, k) => { const p = hex(a), q = hex(b); return 'rgb(' + p.map((v, i) => Math.round(lerp(v, q[i], k))).join(',') + ')'; };
const osc = (t, f, ph) => Math.sin(2 * Math.PI * Math.max(1, Math.round(f * LOOP)) / LOOP * t + ph);   // f in Hz, made to fit the loop

// ---------- the surface ----------
let W = 1920, H = 1080, L = WIDE, SC = 1, OX = 0, OY = 0, K = 1;
let cv = null, main = null, layer = null, layerCtx = null, ctx = null;
const FONT = (size, weight) => (weight || 500) + ' ' + size + 'px Poppins, sans-serif';
function attach(canvas) {
  cv = canvas; main = cv.getContext('2d', { alpha: false });
  layer = document.createElement('canvas'); layerCtx = layer.getContext('2d'); ctx = main;
}
// w, h: the size of the canvas in pixels; pad: pixels kept free at the bottom, for a link that sits over the scene
function setSize(w, h, pad) {
  W = w; H = h;
  const free = Math.max(1, H - (pad || 0));
  L = H > W ? makeTall(Math.max(540, Math.min(780, 360 * free / W))) : WIDE;
  SC = Math.min(W / L.W, free / L.H); OX = (W - L.W * SC) / 2; OY = (free - L.H * SC) / 2;
  K = Math.max(0.4, Math.min(2.2, Math.sqrt(W * H / (1920 * 1080))));    // the size of the things that are not part of the scene
  cv.width = layer.width = W; cv.height = layer.height = H;
}

// ---------- drawing ----------
function text(s, x, y, alpha, size, color, start) {
  if (alpha <= 0) return;
  ctx.globalAlpha = alpha; ctx.fillStyle = color || NAVY; ctx.font = FONT(size || 15);
  ctx.textAlign = start ? 'left' : 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y + (1 - alpha) * 4); ctx.globalAlpha = 1;      // it rises a little as it appears
}
function arc(x, y, r, from, to, width, color, cap) {   // angles in degrees, 0 at three o'clock, clockwise
  if (to <= from) return;
  ctx.beginPath(); ctx.arc(x, y, r, from * Math.PI / 180, to * Math.PI / 180);
  ctx.lineWidth = width; ctx.strokeStyle = color; ctx.lineCap = cap || 'butt'; ctx.stroke();
}
function dot(x, y, r, color, scale) {
  if (scale <= 0) return;
  ctx.beginPath(); ctx.arc(x, y, r * scale, 0, 2 * Math.PI); ctx.fillStyle = color; ctx.fill();
}
function bar(x, y, w, h, color) {                      // a rounded bar, centred on x, y
  ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, h / 2); ctx.fillStyle = color; ctx.fill();
}
function mark(x, y, scale, kOuter, kInner, alpha, innerScale) {   // the ONITO ring: green outside, blue inside
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale); ctx.globalAlpha = alpha == null ? 1 : alpha;
  arc(0, 0, 40.5, -90, -90 + 360 * kOuter, 13, GREEN);
  ctx.globalAlpha = 1;
  const s = innerScale == null ? 1 : innerScale;
  if (s > 0) { ctx.scale(s, s); arc(0, 0, 29.5, -90, -90 + 360 * kInner, 9, BLUE); }
  ctx.restore();
}
function person(x, kHead, kBody, color) {              // a person: a head, and shoulders drawn as a half circle
  ctx.save(); ctx.translate(x, L.personY); ctx.scale(L.zp, L.zp);
  arc(0, -14, 11, -90, -90 + 360 * kHead, 3, color, 'butt');
  if (kBody > 0) { ctx.beginPath(); ctx.arc(0, 26, 20, Math.PI, Math.PI + Math.PI * kBody); ctx.lineWidth = 3; ctx.strokeStyle = color; ctx.lineCap = 'round'; ctx.stroke(); }
  ctx.restore();
}
function sample(x, y, colors, scales, t, zoom) {             // a tissue sample: a grey circle with cells inside, that drift a little
  const z = zoom || L.zs;
  ctx.save(); ctx.translate(x, y); ctx.scale(z, z);
  arc(0, 0, 32, 0, 360, 2, GREY);
  colors.forEach((c, i) => {
    const dx = t == null ? 0 : 1.3 * osc(t, 0.07 + 0.011 * i, i * 1.7 + x), dy = t == null ? 0 : 1.3 * osc(t, 0.06 + 0.009 * i, i * 2.3 + y);
    dot(SPOTS[i][0] + dx, SPOTS[i][1] + dy, 5, c, scales ? scales[i] : 1);
  });
  ctx.restore();
}
function badge(x, y, scale, bad, fill) {               // a tick in a green circle, or a cross in a red one
  if (scale <= 0) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
  ctx.beginPath(); ctx.arc(0, 0, 13, 0, 2 * Math.PI);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  ctx.lineWidth = 2.5; ctx.strokeStyle = bad ? RED : GREEN; ctx.stroke();
  ctx.beginPath(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (bad) { ctx.moveTo(-5, -5); ctx.lineTo(5, 5); ctx.moveTo(5, -5); ctx.lineTo(-5, 5); ctx.strokeStyle = RED; }
  else { ctx.moveTo(-6, 0); ctx.lineTo(-2, 4); ctx.lineTo(6, -4); ctx.strokeStyle = BLUE; }
  ctx.stroke(); ctx.restore();
}
function pill(x, y, left, right, scale, alpha) {       // a two-colour capsule
  if (alpha <= 0) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale); ctx.globalAlpha = alpha;
  ctx.beginPath(); ctx.roundRect(-18, -8, 18, 16, [8, 0, 0, 8]); ctx.fillStyle = left; ctx.fill();
  ctx.beginPath(); ctx.roundRect(0, -8, 18, 16, [0, 8, 8, 0]); ctx.fillStyle = right; ctx.fill();
  ctx.restore();
}
function rows([rx, ry, step], alpha) {                 // gene activity: one row of bars for each cell
  ctx.globalAlpha = alpha == null ? 1 : alpha;
  WIDTHS.forEach((w, row) => {
    const y = ry + row * step + 3, second = 46 - w / 3;
    dot(rx, y, 5, COLORS[row % 6], 1);
    bar(rx + 16 + w / 2, y, w, 6, NAVY); bar(rx + 24 + w + second / 2, y, second, 6, BLUE); bar(rx + 84 + w * 2 / 3, y, 12, 6, PALE);
  });
  ctx.globalAlpha = 1;
}
function bits([rx, ry, step]) {                        // the same rows, as separate pieces that can fly
  return WIDTHS.flatMap((w, row) => {
    const y = ry + row * step + 3, second = 46 - w / 3;
    return [{ x: rx, y, w: 0, c: COLORS[row % 6] }, { x: rx + 16 + w / 2, y, w, c: NAVY }, { x: rx + 24 + w + second / 2, y, w: second, c: BLUE }, { x: rx + 84 + w * 2 / 3, y, w: 12, c: PALE }];
  });
}
function signature(cx, cy, r, width, k, thick) {       // the ring signature: one arc for each cell type, with flat ends
  const total = COUNTS.reduce((a, b) => a + b, 0);
  let angle = -90;
  COUNTS.forEach((count, i) => {
    const sweep = count / total * 360, hi = i === 3 || i === 4;
    const grow = typeof k === 'function' ? k(i) : k;
    arc(cx, cy, r, angle, angle + (sweep - 0.6) * grow, hi && thick ? thick : width, COLORS[i]);
    angle += sweep;
  });
}
function chip(s, x, y, alpha, fill) {                  // a target: a pill-shaped outline with its name
  if (alpha <= 0) return;
  ctx.font = FONT(15);
  const w = ctx.measureText(s).width + 32, h = 28;
  ctx.globalAlpha = alpha;
  ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, h / 2);
  ctx.fillStyle = fill || BG; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = GREEN; ctx.stroke();
  ctx.globalAlpha = 1;
  text(s, x, y + 1, alpha);
}
function bezier(p, k, color) {                         // a curve drawn up to the fraction k of the way
  if (k <= 0) return;
  ctx.beginPath();
  for (let i = 0; i <= 48; i++) {
    const u = k * i / 48, v = 1 - u;
    const x = v * v * v * p[0][0] + 3 * v * v * u * p[1][0] + 3 * v * u * u * p[2][0] + u * u * u * p[3][0];
    const y = v * v * v * p[0][1] + 3 * v * v * u * p[1][1] + 3 * v * u * u * p[2][1] + u * u * u * p[3][1];
    if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
  }
  ctx.lineWidth = 3; ctx.strokeStyle = color; ctx.lineCap = 'round'; ctx.stroke();
}
function line(a, b, k, color, width) {
  if (k <= 0) return;
  ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(lerp(a[0], b[0], k), lerp(a[1], b[1], k));
  ctx.lineWidth = width || 3; ctx.strokeStyle = color; ctx.lineCap = 'round'; ctx.stroke();
}

// ---------- when each step is on the screen ----------
// A step is on the screen from OVER seconds before its start to the start of the next step. In the last OVER seconds it
// fades out while the next one, which has just begun, fades in: the story flows, and never goes blank.
const WIN = STEPS.map((s, j) => [STARTS[j] - OVER, STARTS[j] + s[1]]);
function local(j, t) {                                 // the time t, shifted by a whole loop if that puts it in the window of step j
  const [a, b] = WIN[j];                               // (only the first step needs it: it begins just before the loop ends)
  for (const tc of [t - LOOP, t, t + LOOP]) if (tc >= a && tc < b) return tc;
  return t;                                            // outside the window: before it (u < 0) or after it (u > the length) in this loop
}
const uOf = (j, t) => local(j, t) - WIN[j][0];         // seconds into step j (it is 0 when the step starts to appear)
function vis(j, t) {                                   // 0..1: how much of step j is there, with straight ramps
  const tc = local(j, t), [a, b] = WIN[j];
  if (tc < a || tc >= b) return 0;
  return clamp01((tc - a) / OVER) * (1 - clamp01((tc - (b - OVER)) / OVER));
}

// ---------- the things that stay from one step to the next: they do not fade out and in, they carry on ----------
const FAILED = [false, true, true];
function drawPersons(t) {                              // steps 1-4, and 10: the three patients (their colour follows the story)
  const a = Math.min(1, [0, 1, 2, 3, 9].reduce((s, j) => s + vis(j, t), 0));
  if (a <= 0) return;
  const u0 = uOf(0, t), u1 = uOf(1, t), u2 = uOf(2, t);
  L.patients.forEach((x, i) => {
    const red = FAILED[i] ? tw(u1, 1.7, 0.4) * (1 - tw(u2, 0.1, 0.6)) : 0;   // the drug fails: red; the next step starts again
    ctx.globalAlpha = a;
    person(x, tw(u0, 0.2 + i * 0.4, 0.7), tw(u0, 0.5 + i * 0.4, 0.7), mixc(NAVY, RED, red));
    ctx.globalAlpha = 1;
  });
}
function drawSamples(t) {                              // steps 3-4: a tissue sample for each patient, whose cells then go grey
  const a = Math.min(1, vis(2, t) + vis(3, t));
  if (a <= 0) return;
  const u2 = uOf(2, t), u3 = uOf(3, t), grey = tw(u3, 0.6, 1.2);
  L.patients.forEach((x, p) => {
    ctx.globalAlpha = a;
    sample(x, L.sampleY, MIX[p].map((c) => mixc(CELL[c], GREY, grey)), MIX[p].map((_, i) => tw(u2, 0.3 + p * 0.4 + i * 0.08, 0.4)), t);
    ctx.globalAlpha = 1;
  });
}
function drawRows(t) {                                 // steps 5-6: the gene activity flies out of the biopsy, then slides left to the model
  const a = Math.min(1, vis(4, t) + vis(5, t));
  if (a <= 0) return;
  const u4 = uOf(4, t), u5 = uOf(5, t);
  if (u5 > 0) {
    const g = tw(u5, 0, 0.8);
    rows([lerp(L.rows[0], L.dataRows[0], g), lerp(L.rows[1], L.dataRows[1], g), lerp(L.rows[2], L.dataRows[2], g)], a);
    return;
  }
  const [bx, by] = L.biopsy;
  bits(L.rows).forEach((b, i) => {
    const k = tw(u4, 0.4 + i * 0.05, 0.9), al = clamp01((u4 - 0.4 - i * 0.05) / 0.3);
    if (al <= 0) return;
    const [x, y] = lerp2([bx, by], [b.x, b.y], k), s = lerp(0.3, 1, k);
    ctx.globalAlpha = al * a;
    if (b.w) bar(x, y, b.w * s, 6 * s, b.c); else dot(x, y, 5, b.c, s);
    ctx.globalAlpha = 1;
  });
}
function drawRing(t) {                                 // steps 7-8: the ring signature grows in the middle, then glides to the left
  const a = Math.min(1, vis(6, t) + vis(7, t));
  if (a <= 0) return;
  const u6 = uOf(6, t), u7 = uOf(7, t), g = tw(u7, 0, 1.4);
  const [dx, dy, dr] = L.donut, [sx, sy, sr] = L.small;
  ctx.globalAlpha = a;
  signature(lerp(dx, sx, g), lerp(dy, sy, g), lerp(dr, sr, g), lerp(14, 12, g), g > 0 ? 1 : (i) => tw(u6, 0.2 + i * 0.35, 0.5), lerp(lerp(14, 22, tw(u6, 2.6, 0.6)), 18, g));
  ctx.globalAlpha = 1;
}

// ---------- the twelve steps: each draws what is its own, at u seconds into the step ----------
const show = (u, at) => tw(u, at, 0.5);
function drop(u, people, colors, failed) {             // pills fall to every patient at once, then the result shows
  const y = L.personY - L.pillUp;
  people.forEach((x, i) => {
    const fall = tw(u, 0, 1), gone = tw(u, 1.3, 0.4);
    pill(x, y - 40 + 40 * fall + 20 * gone, colors[i][0], colors[i][1], 1, tw(u, 0, 0.4) * (1 - gone));
    badge(x, L.nameY, back(clamp01((u - 1.7) / 0.5)), failed[i]);
  });
}
// On a phone, the targets are not beside their medicines: the ring is at the top, then the three targets, then the three
// medicines, one under the other. The first medicine is the one for the last target (Rituximab, for B cells), so the arcs
// that join each medicine to its target (they end in the bar of an inhibition) nest, and never cross.
function arcMid(i) {                                   // the angle (radians) at the middle of the arc of cell type i in the ring signature
  const total = COUNTS.reduce((a, b) => a + b, 0), before = COUNTS.slice(0, i).reduce((a, b) => a + b, 0);
  return (-90 + (before + COUNTS[i] / 2) / total * 360) * Math.PI / 180;
}
function stackedTargets(u, hit) {
  const S = L.stack, xc = S.x, [rx, ry, rr] = L.small;
  const targets = ['TNF-α', 'IL-6', 'B cells'], medicines = ['Rituximab', 'Sarilumab', 'Adalimumab'];
  ctx.font = FONT(15);
  const halfTarget = (t) => (ctx.measureText(t).width + 32) / 2, halfName = (m) => ctx.measureText(m).width / 2;
  // from the B cells target to the yellow arc of the ring: B cells are the yellow part of the ring signature
  const yellow = arcMid(4), edge = rr + 11, by = S.chips[2];
  bezier([[xc - halfTarget('B cells') - 5, by], [40, by], [40, ry + edge * Math.sin(yellow)], [rx + edge * Math.cos(yellow), ry + edge * Math.sin(yellow)]], tw(u, 2.6, 1), BLUE);
  targets.forEach((t, i) => chip(t, xc, S.chips[i], show(u, 0.4 + i * 0.2), i === 2 ? mixc(BG, GREEN, hit) : BG));
  medicines.forEach((m, j) => text(m, xc, S.names[j], show(u, 1 + j * 0.2), 15, j === 0 ? mixc(NAVY, BLUE, hit) : NAVY));
  [[0, 2], [1, 1], [2, 0]].forEach(([i, j]) => {       // [target, row of its medicine]: a medicine flows to its target
    const x0 = xc + halfName(medicines[j]) + 9, y0 = S.names[j], x1 = xc + halfTarget(targets[i]) + 9, y1 = S.chips[i];
    const bulge = Math.max(24, (y0 - y1) / 2) * 1.33, red = i === 2;
    const k = red ? tw(u, 3.9, 0.9) : tw(u, 1.3 + i * 0.3, 0.8), b = red ? tw(u, 4.8, 0.3) : tw(u, 2.1 + i * 0.3, 0.3), color = red ? RED : NAVY;
    bezier([[x0, y0], [x0 + bulge, y0], [x1 + bulge, y1], [x1, y1]], k, color);
    if (b > 0) line([x1, y1 - 9 * b], [x1, y1 + 9 * b], 1, color);
  });
}
const STEP_DRAW = [
  (u) => L.patients.forEach((x, i) => text('Patient ' + (i + 1), x, L.nameY, show(u, 0.6 + i * 0.4))),
  (u) => drop(u, L.patients, [[BLUE, GREEN], [BLUE, GREEN], [BLUE, GREEN]], [false, true, true]),
  (u) => L.patients.forEach((x, p) => text(L.cells[p], x, L.sampleLabelY, show(u, 1.6))),
  () => {},
  (u, t) => {
    const [bx, by] = L.biopsy;
    sample(bx, by, SPOTS.map((_, i) => COLORS[i % 6]), null, t, L.zb);
    text('Biopsy', bx, by + 32 * L.zb + 26, show(u, 0.2));
    text('Gene activity in each cell', L.geneLabel[0], L.geneLabel[1], show(u, 2));
  },
  (u, t) => {                                          // the ONITO ring is built from the data, then becomes the ring signature
    const [rx, ry, step] = L.dataRows, [mx, my] = L.model;
    WIDTHS.forEach((w, row) => [0, 1].forEach((k) => {
      const t0 = 0.8 + (row * 2 + k) * 0.12, a = clamp01((u - t0) / 0.2) * (1 - clamp01((u - t0 - 0.8) / 0.2));
      if (a <= 0) return;
      const p = lerp2([rx + (k ? 16 + w : 0), ry + row * step + 3], [mx, my], tw(u, t0, 1));
      ctx.globalAlpha = a; dot(p[0], p[1], 4, k ? BLUE : COLORS[row % 6], 1); ctx.globalAlpha = 1;
    }));
    const morph = tw(u, 4.3, 0.7), pulse = 1 + 0.08 * (tw(u, 3.8, 0.3) - tw(u, 4.1, 0.3)), breathe = 1 + 0.012 * osc(t, 0.25, 0);
    mark(mx, my, pulse * breathe, tw(u, 0.6, 0.8), tw(u, 1.2, 2.4), 1 - morph, 1 - morph);   // the ring starts once the rows have moved aside
    if (morph > 0) { ctx.save(); ctx.translate(mx, my); ctx.scale(lerp(1, 1.25, morph), lerp(1, 1.25, morph)); ctx.globalAlpha = morph; signature(0, 0, 40.5, 13, 1); ctx.restore(); }
    text('AITP', mx, my + 72, show(u, 0.9) * (1 - tw(u, 4.3, 0.4)), 24, BLUE);
    text(L.signature, mx, my + 85, show(u, 4.9));
    const out = tw(u, 5.4, 0.8);
    pill(lerp(mx, L.pillOut[0], out), lerp(my, L.pillOut[1], out), BLUE, GREEN, lerp(1, 2, out), clamp01((u - 5.4) / 0.3));
    text('Medicine', L.pillLabel[0], L.pillLabel[1], show(u, 6.1));
  },
  (u) => text('CTAP: T cell + B cell', L.ctapLabel[0], L.ctapLabel[1], show(u, 3)),
  (u) => {
    const hit = tw(u, 3.6, 0.4);
    if (L.tall) { stackedTargets(u, hit); return; }
    {                                                  // B cells are the yellow part of the ring: the link goes from the B cells target to its yellow arc, round the bottom of the ring
      const [rx, ry, rr] = L.small, a = 135 * Math.PI / 180, e = rr + 11, out = [Math.cos(a), Math.sin(a)];
      ctx.font = FONT(15);
      const start = [L.chipX - (ctx.measureText('B cells').width + 32) / 2 - 5, L.chipYs[2]], end = [rx + e * out[0], ry + e * out[1]];
      bezier([start, [start[0] - 100, start[1] + 35], [end[0] + out[0] * 70, end[1] + out[1] * 70], end], tw(u, 2.6, 1), BLUE);
    }
    const [from, to] = L.block;
    L.chipYs.forEach((y, i) => {
      line([from, y], [to, y], tw(u, 1.2 + i * 0.2, 0.5), NAVY);
      const b = tw(u, 1.6 + i * 0.2, 0.3);
      if (b > 0) line([to, y - 9 * b], [to, y + 9 * b], 1, NAVY);
    });
    ['TNF-α', 'IL-6', 'B cells'].forEach((s, i) => chip(s, L.chipX, L.chipYs[i], show(u, 0.4 + i * 0.2), i === 2 ? mixc(BG, GREEN, hit) : BG));
    ['Adalimumab', 'Sarilumab', 'Rituximab'].forEach((s, i) => text(s, L.drugX, L.chipYs[i], show(u, 1 + i * 0.2), 15, i === 2 ? mixc(NAVY, BLUE, hit) : NAVY, true));
  },
  (u) => {
    const g = L.caps, w = g.w, pick = tw(u, 2.6, 0.6), blue = tw(u, 2.2, 0.4), dim = lerp(1, 0.15, tw(u, 2.2, 0.6));
    text('14 FDA-approved RA medicines', L.drugsLabel[0], L.drugsLabel[1], show(u, 0.3));
    for (let i = 0; i < 14; i++) {
      const s = tw(u, 0.4 + i * 0.05, 0.4);
      if (s <= 0) continue;
      const row = Math.floor(i / g.cols), inRow = Math.min(g.cols, 14 - row * g.cols);      // a last row that is not full is centred
      const chosen = i === 3, home = [g.x0 + (i % g.cols + (g.cols - inRow) / 2) * g.dx, g.y0 + row * g.dy];
      const [x, y] = chosen ? lerp2(home, L.pick, pick) : home, sc = s * (chosen ? lerp(1, L.pickScale, pick) : 1);
      ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc); ctx.globalAlpha = chosen ? 1 : dim;
      ctx.beginPath(); ctx.roundRect(-w / 2, -8, w, 16, 8);
      if (chosen && blue > 0) { ctx.fillStyle = mixc(BG, BLUE, blue); ctx.fill(); }
      ctx.lineWidth = 2.5; ctx.strokeStyle = chosen ? mixc(GREY, BLUE, blue) : GREY; ctx.stroke();
      ctx.restore();
    }
    text('Rituximab', L.drug[0], L.drug[1], show(u, 3.2), 24, BLUE);
  },
  (u) => {                                             // precision medicine: a different drug for each patient, all at once
    drop(u, L.patients, [[BLUE, YELLOW], [BLUE, GREEN], [NAVY, BLUE]], [false, false, false]);
    ['Rituximab', 'Sarilumab', 'Adalimumab'].forEach((s, i) => text(s, L.patients[i], L.drugY, show(u, 0.4)));
  },
  (u) => {
    const n = L.chain;
    line(n[0], n[3], tw(u, 0.3, 3), GREY, 3);
    n.forEach((p, i) => {
      badge(p[0], p[1], back(clamp01((u - 0.4 - i * 0.9) / 0.5)), false, BG);
      text(['Cells', 'CTAP', 'B cells', 'Rituximab'][i], p[0] + L.chainLabel[0], p[1] + L.chainLabel[1], show(u, 0.5 + i * 0.9), 15, NAVY, L.tall);
    });
  },
  (u, t) => {
    mark(L.mark[0], L.mark[1], L.endScale * (1 + 0.012 * osc(t, 0.25, 0)), tw(u, 0.2, 0.9), tw(u, 0.6, 0.9));
    text('AITP', L.mark[0], L.endLabelY, show(u, 1.4), 24, BLUE);
  }
];

// ---------- the page around the scene: the captions, and the play button ----------
function captionLines(s, width) {                      // the caption broken into lines that fit the width
  ctx.font = FONT(15, 400);
  const words = s.split(' '), out = [];
  let cur = '';
  for (const w of words) { const next = cur ? cur + ' ' + w : w; if (ctx.measureText(next).width > width && cur) { out.push(cur); cur = w; } else cur = next; }
  if (cur) out.push(cur);
  return out;
}
function drawCaption(s, alpha, dy) {
  if (!s || alpha <= 0) return;
  const [bottom, width] = L.caption, lines = captionLines(s, width), lh = 22;
  const block = Math.max(...lines.map((l) => ctx.measureText(l).width));
  ctx.globalAlpha = alpha; ctx.fillStyle = NAVY; ctx.textBaseline = 'middle';
  ctx.textAlign = L.align === 'left' ? 'left' : 'center';
  const x = L.align === 'left' ? L.W / 2 - block / 2 : L.W / 2;
  lines.forEach((l, i) => ctx.fillText(l, x, bottom + dy - (lines.length - i - 0.5) * lh));
  ctx.globalAlpha = 1;
}
function sceneShift(t) {                               // on a phone: how far down the scene is moved, to put what the steps show in the middle of the room above the captions
  if (!L.tall) return 0;
  let shift = 0;
  for (let j = 0; j < STEPS.length; j++) {
    const v = vis(j, t);
    if (v <= 0) continue;                              // the weights of the steps that are there add up to 1, so the move is smooth from one step to the next
    const [top, bottom] = L.extent[j], lines = captionLines(STEPS[j][0], L.caption[1]).length;
    shift += ease(v) * ((24 + L.caption[0] - lines * 22 - 26) - (top + bottom)) / 2;
  }
  return shift;
}
function currentStep(t) {                              // the step that is most on the screen
  let best = 0, bv = -1;
  for (let j = 0; j < STEPS.length; j++) { const v = vis(j, t) * (1 + 0.001 * j); if (v > bv) { bv = v; best = j; } }
  return best;
}
function drawPlay() {                                  // a play button, when it is paused
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  const x = W / 2, y = H / 2, r = 46 * K;
  ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI); ctx.fillStyle = WHITE; ctx.globalAlpha = 0.92; ctx.fill(); ctx.globalAlpha = 1;
  ctx.lineWidth = 3 * K; ctx.strokeStyle = GREEN; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - 11 * K, y - 17 * K); ctx.lineTo(x + 19 * K, y); ctx.lineTo(x - 11 * K, y + 17 * K); ctx.closePath(); ctx.fillStyle = BLUE; ctx.fill();
  ctx.restore();
}

// ---------- one frame ----------
function render(time, opts) {
  const t = mod(time, LOOP);
  ctx = main;
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.fillStyle = BG; ctx.fillRect(0, 0, W, H);
  const SY = sceneShift(t) * SC;
  ctx.setTransform(SC, 0, 0, SC, OX, OY + SY);
  drawPersons(t); drawSamples(t); drawRows(t); drawRing(t);
  const on = [];
  for (let j = 0; j < STEPS.length; j++) if (vis(j, t) > 0) on.push(j);
  for (const j of on) {
    const tc = local(j, t), [a, b] = WIN[j], u = tc - a;
    const alpha = ease(clamp01(u / OVER)) * (1 - ease(clamp01((tc - (b - OVER)) / OVER)));
    if (alpha >= 0.999) { STEP_DRAW[j](u, t); continue; }
    ctx = layerCtx;                                    // the step is drawn alone, and put on the picture as one piece
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H);
    ctx.setTransform(SC, 0, 0, SC, OX, OY + SY);
    STEP_DRAW[j](u, t);
    ctx = main;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = alpha; ctx.drawImage(layer, 0, 0); ctx.globalAlpha = 1;
    ctx.setTransform(SC, 0, 0, SC, OX, OY + SY);
  }
  ctx.setTransform(SC, 0, 0, SC, OX, OY);              // the captions do not move
  for (const j of on) {                                // the captions take turns: the old one goes in the first half of the change, the new one comes in the second
    const tc = local(j, t), [a, b] = WIN[j], kIn = clamp01((tc - a) / OVER), kOut = clamp01((tc - (b - OVER)) / OVER);
    const into = ease(clamp01((kIn - 0.4) / 0.6)), out = ease(clamp01(kOut / 0.6));
    drawCaption(STEPS[j][0], into * (1 - out), (1 - into) * 8 - out * 6);          // it rises in, and rises out
  }
  if (opts && opts.paused) drawPlay();
  return currentStep(t);
}

return { LOOP, STEPS, STARTS, FONT, attach, setSize, render, currentStep };
})();

// ---------- on the dex page: fit the canvas, play, draw ----------
// There is no music: the animation plays by itself, and again and again. A click pauses it, and plays it again.
const FOOT = 72;                                       // pixels at the bottom for the link of the page, that sits over the scene
const STILL = AITP.STARTS[11] + 3.5;                   // the picture for a visitor who asks for less motion: the ONITO ring, and the name of the model
const reduce = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
const live = document.createElement('span');           // the caption of the step, for a screen reader
live.className = 'sr-only'; live.setAttribute('aria-live', 'polite');
cv.parentElement.appendChild(live);
cv.tabIndex = 0;
AITP.attach(cv);

const fontsReady = (() => {                            // Poppins, from the files next to this script
  try {
    const faces = [['400', 'poppins-400.woff2'], ['500', 'poppins-500.woff2']].map(([weight, file]) => {
      const face = new FontFace('Poppins', 'url(' + new URL(file, HERE).href + ')', { weight });
      document.fonts.add(face);
      return face.load();
    });
    return Promise.race([Promise.all(faces), new Promise((ok) => setTimeout(ok, 4000))]).catch(() => {});
  } catch (e) { return Promise.resolve(); }
})();

let sizeW = 0, sizeH = 0;
function fit() {                                       // as sharp as the screen, up to about 3.7 million pixels
  const box = cv.getBoundingClientRect();
  const k = Math.min(window.devicePixelRatio || 1, Math.sqrt(3.7e6 / Math.max(1, box.width * box.height)));
  const w = Math.max(16, Math.round(box.width * k)), h = Math.max(16, Math.round(box.height * k));
  if (w === sizeW && h === sizeH) return;
  sizeW = w; sizeH = h;
  AITP.setSize(w, h, FOOT * k);
}

let playing = !reduce, tNow = reduce ? STILL : 0, last = 0, raf = 0, dirty = true, shown = true, ready = false, lastStep = -1;
function draw() {
  const step = AITP.render(tNow, { paused: !playing });
  if (step !== lastStep) { lastStep = step; live.textContent = AITP.STEPS[step][0]; }
}
function frame(now) {
  raf = 0;
  if (!ready) return;
  if (dirty) { dirty = false; fit(); }
  if (shown) {
    if (playing) tNow += Math.min(0.1, Math.max(0, (now - last) / 1000));     // a tab that was hidden does not jump ahead
    last = now;
    draw();
  }
  if (playing && shown) raf = requestAnimationFrame(frame);
}
const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };
const toggle = () => { playing = !playing; wake(); };
if (window.ResizeObserver) new ResizeObserver(() => { dirty = true; wake(); }).observe(cv);
else addEventListener('resize', () => { dirty = true; wake(); });
if (window.IntersectionObserver) new IntersectionObserver((es) => { shown = es[es.length - 1].isIntersecting; wake(); }).observe(cv);
document.addEventListener('visibilitychange', wake);
cv.addEventListener('click', toggle);
cv.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); toggle(); } });
cv.loopAnim = {                                        // for tests
  loop: AITP.LOOP, steps: AITP.STEPS, starts: AITP.STARTS,
  time: () => tNow, playing: () => playing,
  pause() { playing = false; }, play() { playing = true; wake(); },
  render(t, withPlay) { tNow = t; fit(); AITP.render(t, { paused: !!withPlay }); },
};
fontsReady.then(() => { ready = true; wake(); });      // no frame with a stand-in font
})();
