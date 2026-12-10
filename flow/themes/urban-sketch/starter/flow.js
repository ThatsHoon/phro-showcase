import { defineFlow, W, H } from '/core/flow.js';
import {
  INK, PAPER, clamp, lerp, ss, TAU, rng, fbm, n2, hex, mix3, rgba, ellipse, penStroke, drawPen, rasterPen,
  wash, reserve, dab, foliage, arrivalField, compositor, drawPrims, handwrite,
} from '/themes/urban-sketch/engine.js';

// A job in three steps, told as one page of a sketchbook. The street is only ink; the parcel is the one coloured
// thing. It lands at the door (받기), winds up and bursts, and colour runs out of it across the page (처리) while
// the camera pulls back to the whole page with its title in the margin (결과).

const PW = 2560, PH = 1440;                          // the page, in world px; the last frame shows it whole
const ORIGIN = [1410, 1000];                         // the pen starts at the door
const DROP = [1412, 1095];                           // where the parcel lands
const T_BURST = 2.0;                                 // the turn
const WIN_A = [-0.5, 3.2], WIN_B = [3.3, 0.4];       // stroke-time windows: the street, then the underline
const GS = 2 / 3;                                    // WebGL draws at 2/3 of the frame and is scaled up
const FONT = '"Noto Serif CJK KR"';
const PARCEL = hex('#d0613f'), VIOLET = hex('#5a5f82'), HAZE = hex('#b9c0cc');
const C = {
  sky: hex('#9fbcd6'), skyDeep: hex('#86a6c8'), cloud: hex('#b7b3c9'), lime: hex('#d8c6a0'), ochre: hex('#cfaa72'),
  glass: hex('#98b1c8'), brick: hex('#c49a7a'), door: hex('#8a6a55'), awning: hex('#7fa6b8'), path: hex('#d8ccb1'),
  road: hex('#b9b2a6'), lamp: hex('#3c4640'), bark: hex('#8a735e'),
};
const shade = (c) => mix3(c, VIOLET, 0.45), far = (c) => mix3(c, HAZE, 0.5);
const seg = (t, a, b) => clamp((t - a) / (b - a));
const eo = (t) => 1 - (1 - clamp(t)) ** 3;
const eio = (t) => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2; };
const box = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

// ink reaches a distance d from the door at this time: fast across the close view, then on to the page edges
const tInk = (d) => (d <= 650 ? -0.4 + d * 2 / 650 : 1.6 + (d - 650) / 1300);

// rough page edge: negative outside the painted area; the lower left corner stays blank for the title
function pageMask(x, y) {
  const n = (fbm(x * 0.004, y * 0.004, 5, 3) - 0.5) * 120 + (n2(x * 0.03, y * 0.03, 8) - 0.5) * 30;
  const cx = (x - 240) / 640, cy = (y - 1440) / 330, corner = (Math.hypot(cx, cy) - 1) * 260 + n;
  return Math.min(x - 250 + n, 2400 - x + n, 1335 - y + n, y - 120 + n * 2, corner);
}

function buildWorld() {
  const cv = (fill) => { const c = document.createElement('canvas'); c.width = PW; c.height = PH; const x = c.getContext('2d', { willReadFrequently: true }); if (fill) { x.fillStyle = fill; x.fillRect(0, 0, PW, PH); } return x; };
  const cx = cv('#fff'), ia = cv(), ta = cv('#fff'), ib = cv(), tb = cv('#fff');
  ta.globalCompositeOperation = tb.globalCompositeOperation = 'darken';
  const R = rng(4242);
  let sd = 1;
  const A = (pts, o = {}) => {
    const st = penStroke(pts, { w: 2.4, wob: 1, over: 5, gap: 0.4, seed: sd++, ...o });
    if (st.P.length < 2) return;
    const m = st.P[st.P.length >> 1], d = Math.hypot(m[0] - ORIGIN[0], (m[1] - ORIGIN[1]) * 1.2);
    rasterPen(ia, ta, st, tInk(d) + R() * 0.08, clamp(st.L / 1800, 0.05, 0.35), WIN_A);
  };
  const rect = (x0, y0, x1, y1, o) => { A([[x0, y1], [x0, y0]], o); A([[x0, y0], [x1, y0]], o); A([[x1, y0], [x1, y1]], o); A([[x1, y1], [x0, y1]], o); };
  const Wsh = (poly, col, o = {}) => wash(cx, poly, col, { a: 0.5, j: 5, seed: sd++, dx: 3, dy: 1.5, ...o });

  // ---- sky: big pale washes, paler upward; clouds are reserves with a tinted belly
  for (let i = 0; i < 46; i++) {
    const x = 380 + R() * 1950, y = 170 + R() * 620, k = clamp((y - 120) / 640);
    if (R() > k * 1.25) continue;
    Wsh(ellipse(x, y, 160 + R() * 260, 60 + R() * 90, 22), R() < 0.5 ? C.sky : C.skyDeep, { a: 0.1 + 0.12 * k, j: 30, layers: 2, edge: 0.05, freq: 0.008, dx: 0, dy: 0 });
  }
  for (const [x, y, rx] of [[760, 400, 210], [1930, 360, 240], [2240, 560, 150]]) {
    reserve(cx, ellipse(x, y, rx, rx * 0.32, 26), 0.85, 18, sd++);
    Wsh(ellipse(x + 10, y + rx * 0.2, rx * 0.8, rx * 0.12, 20), C.cloud, { a: 0.25, j: 10, edge: 0.1 });
  }
  // the sky stays behind: buildings and crowns get their paper back before their own wash
  for (const b of [[420, 610, 600, 1080], [760, 470, 990, 600], [990, 520, 1150, 600], [600, 560, 1150, 1080], [1150, 382, 1650, 1080]]) reserve(cx, box(...b), 1, 0);
  reserve(cx, [[1650, 382], [1730, 408], [1730, 1080], [1650, 1080]], 1, 0);
  for (const c of [[2190, 760, 190], [2080, 840, 140], [2320, 850, 150]]) reserve(cx, ellipse(c[0], c[1], c[2] * 0.95, c[2] * 0.9, 24), 0.75, 18, sd++);
  // ---- far blocks, behind the left building
  for (const b of [[420, 610, 600, 1080], [760, 470, 990, 600], [990, 520, 1150, 600]]) Wsh(box(...b), far(C.lime), { a: 0.35 });
  // ---- left building, ochre
  Wsh(box(600, 560, 1150, 1080), C.ochre, { a: 0.45 });
  Wsh(box(600, 560, 1150, 600), shade(C.ochre), { a: 0.35 });
  // ---- the corner building, limestone, its side in shadow
  Wsh(box(1150, 382, 1650, 1080), C.lime, { a: 0.5 });
  Wsh([[1650, 382], [1730, 408], [1730, 1080], [1650, 1080]], shade(C.lime), { a: 0.55 });
  Wsh(box(1150, 410, 1650, 440), shade(C.lime), { a: 0.3 });
  const WIN = [];
  for (const y of [460, 580, 700]) for (const x of [1195, 1310, 1425, 1540]) WIN.push([x, y, x + 62, y + 80]);
  for (const w of WIN) Wsh(box(...w), C.glass, { a: 0.5, j: 2.5, dx: 4, dy: 3 });
  for (const w of [[600 + 50, 640, 720, 730], [760, 640, 830, 730], [870, 780, 940, 870], [980, 640, 1050, 730], [650, 780, 720, 870]]) Wsh(box(...w), C.glass, { a: 0.45, j: 2.5 });
  Wsh(box(1185, 905, 1345, 1045), C.glass, { a: 0.55, j: 3 });
  Wsh(box(1370, 900, 1450, 1080), C.door, { a: 0.6, j: 2.5 });
  Wsh([[1165, 830], [1640, 830], [1630, 884], [1175, 884]], C.awning, { a: 0.6, j: 3 });
  Wsh(box(1170, 886, 1630, 905), VIOLET, { a: 0.22, j: 3 });
  Wsh(box(700, 940, 770, 1080), C.door, { a: 0.45, j: 2.5 });
  // ---- lamp, tree, pavement, road
  Wsh(box(958, 720, 968, 1080), C.lamp, { a: 0.5, j: 1, dx: 2 });
  const crowns = [{ x: 2190, y: 760, r: 190 }, { x: 2080, y: 840, r: 140 }, { x: 2320, y: 850, r: 150 }, { x: 2210, y: 900, r: 130 }];
  Wsh([[2178, 1080], [2188, 880], [2212, 880], [2214, 1080]], C.bark, { a: 0.55, j: 2 });
  foliage(cx, crowns, { seed: 21 });
  Wsh(box(250, 1080, 2450, 1260), C.path, { a: 0.42, j: 14, layers: 2, edge: 0.08, dx: 0, dy: 0 });
  Wsh(box(250, 1262, 2450, 1330), C.road, { a: 0.35, j: 12, layers: 2, edge: 0.06, dx: 0, dy: 0 });
  Wsh(ellipse(1290, 1120, 300, 26, 22), VIOLET, { a: 0.18, j: 8, edge: 0 });
  // carrot people by the tree: a wash blob, two leg lines, a head dot
  for (const [x, col] of [[1880, '#b8483e'], [1932, '#7d8fae'], [2010, '#cfaa72'], [2300, '#7fa04a']]) {
    Wsh(ellipse(x, 1066, 11, 22, 12), hex(col), { a: 0.6, j: 2, dx: 1, dy: 0 });
    A([[x - 5, 1084], [x - 6, 1110]], { w: 1.6, over: 0, gap: 0 }); A([[x + 5, 1084], [x + 6, 1110]], { w: 1.6, over: 0, gap: 0 });
    A(ellipse(x, 1036, 6, 7, 10), { w: 1.5, over: 1, gap: 0 });
  }

  // ---- ink, in the order the pen reaches it from the door
  rect(1370, 900, 1450, 1080, { w: 2.6 }); A([[1436, 990], [1438, 996]], { w: 4, over: 0, gap: 0 });
  A([[1384, 918], [1436, 918], [1436, 980], [1384, 980], [1384, 918]], { w: 1.4, smooth: false });
  A([[1355, 1082], [1468, 1082]]); A([[1348, 1097], [1474, 1097]], { w: 1.8 });
  rect(1185, 905, 1345, 1045, { w: 2.2 }); A([[1265, 907], [1265, 1043]], { w: 1.6 });
  for (let k = 0; k < 4; k++) A([[1200 + k * 34, 930 + k * 8], [1222 + k * 34, 912 + k * 8]], { w: 1.2, over: 1, gap: 0 });
  A([[1165, 830], [1640, 830]]); A([[1165, 830], [1175, 882]]); A([[1640, 830], [1630, 882]]);
  const sc = []; for (let x = 1175, i = 0; x <= 1630; x += 28, i++) sc.push([x, i % 2 ? 870 : 886]);
  A(sc, { w: 1.8, smooth: false });
  for (let x = 1225; x < 1620; x += 58) A([[x, 833], [x - 4, 870]], { w: 1.2, over: 1, gap: 0 });
  A([[1150, 1080], [1150, 382]]); A([[1140, 382], [1662, 382]]); A([[1145, 410], [1655, 410]], { w: 1.8 });
  A([[1650, 382], [1650, 1080]]); A([[1650, 382], [1730, 408]]); A([[1730, 408], [1730, 1080]]);
  A([[1650, 410], [1730, 434]], { w: 1.5 });
  for (const [x0, y0, x1, y1] of WIN) {
    if (R() < 0.6) rect(x0, y0, x1, y1, { w: 1.8, gap: 0.2 });
    else for (let k = 0; k < 3; k++) A([[x0 + 10 + k * 18, y0 + 20], [x0 + 6 + k * 18, y0 + 34]], { w: 1.6, over: 1, gap: 0 });
    A([[x0 - 6, y1 + 6], [x1 + 6, y1 + 6]], { w: 1.5, gap: 0 });
  }
  for (const y of [470, 590, 710]) A([[1672, y + 6], [1676, y + 66]], { w: 1.4 }), A([[1702, y + 15], [1706, y + 72]], { w: 1.4 });
  A([[600, 1080], [600, 560]]); A([[592, 560], [1150, 560]]); A([[596, 586], [1150, 586]], { w: 1.6 });
  for (const w of [[650, 640, 720, 730], [760, 640, 830, 730], [870, 780, 940, 870], [980, 640, 1050, 730], [650, 780, 720, 870]]) rect(...w, { w: 1.6, gap: 0.3 });
  rect(700, 940, 770, 1080, { w: 2 });
  for (const [a, b] of [[[420, 1080], [420, 610]], [[420, 610], [600, 610]], [[760, 560], [760, 470]], [[760, 470], [990, 470]], [[990, 470], [990, 520]], [[990, 520], [1150, 520]]]) A([a, b], { w: 1.3, alpha: 0.7 });
  for (let k = 0; k < 6; k++) A([[800 + k * 30, 500], [797 + k * 30, 518]], { w: 1.1, alpha: 0.6, over: 0, gap: 0 });
  A([[965, 1080], [962, 762]], { w: 3 }); A([[944, 760], [986, 760], [992, 722], [938, 722], [944, 760]], { w: 2, smooth: false }); A([[934, 720], [996, 720], [965, 700], [934, 720]], { w: 2, smooth: false });
  A([[2180, 1080], [2188, 880], [2168, 790]], { w: 2.4 }); A([[2214, 1080], [2210, 890], [2240, 800]], { w: 2.4 });
  A([[2190, 880], [2100, 810]], { w: 1.6 }); A([[2210, 892], [2302, 830]], { w: 1.6 });
  for (const c of crowns) for (let k = 0; k < 2; k++) {
    const a0 = -2.4 + R() * 1.6 + (c.x > 2190 ? 0.9 : -0.3), pts = [];
    for (let i = 0; i <= 18; i++) { const a = a0 + i / 18 * 1.1, rr = c.r * (0.9 + 0.05 * Math.abs(Math.sin(i * 1.6))); pts.push([c.x + Math.cos(a) * rr, c.y + Math.sin(a) * rr]); }
    A(pts, { w: 1.5, gap: 0.5 });
  }
  A([[240, 1112], [900, 1110]], { w: 2 }); A([[920, 1111], [1340, 1112]], { w: 2 }); A([[1490, 1111], [2440, 1110]], { w: 2 });
  A([[250, 1262], [2440, 1264]], { w: 1.8, gap: 0.8 });
  for (let x = 330; x < 2400; x += 80 + R() * 40) if ((x < 1330 || x > 1640)) A([[x, 1122], [x - 26, 1250]], { w: 1.2, alpha: 0.75, over: 2, gap: 0 });
  for (let i = 0; i < 26; i++) { const x = 300 + R() * 2100, y = 1272 + R() * 50; A([[x, y], [x + 14 + R() * 20, y + R() * 3]], { w: 1.1, alpha: 0.6, over: 0, gap: 0 }); }
  A([[880, 300], [900, 290], [912, 302], [925, 288], [944, 296]], { w: 1.5, over: 2, gap: 0 }); A([[960, 336], [972, 328], [980, 338], [990, 327], [1004, 333]], { w: 1.3, over: 2, gap: 0 });

  // ---- the page edge breaks into dabs; outside it there is paper and no ink
  const mk = cv();
  mk.fillStyle = '#fff';
  for (let y = 0; y < PH; y += 2) for (let x = 0; x < PW; x += 2) if (pageMask(x, y) < 0) mk.fillRect(x, y, 2, 2);
  const Rm = rng(31);
  for (let i = 0; i < 14000; i++) { const x = Rm() * PW, y = Rm() * PH, m = pageMask(x, y); if (m > 0 && m < 60 && Rm() < (1 - m / 60) * 0.5) dab(mk, x, y, 3 + Rm() * 7, Rm() * TAU, [255, 255, 255], 0.95, i); }
  cx.drawImage(mk.canvas, 0, 0);
  for (const c of [ia, ib]) { c.save(); c.globalCompositeOperation = 'destination-out'; c.drawImage(mk.canvas, 0, 0); c.restore(); }
  cx.globalCompositeOperation = 'multiply';
  for (let i = 0; i < 5000; i++) { const x = Rm() * PW, y = 900 + Rm() * 540, m = pageMask(x, y); if (m < 0 && m > -60 && Rm() < (1 + m / 60) * 0.6) dab(cx, x, y, 4 + Rm() * 10, Rm() * TAU, Rm() < 0.5 ? C.path : hex('#aabf57'), 0.3 + Rm() * 0.3, 40000 + i); }
  cx.globalCompositeOperation = 'source-over';

  // ---- after the colour: the title's underline (second stroke window)
  rasterPen(ib, tb, penStroke([[236, 1362], [330, 1366], [470, 1358]], { w: 2.6, wob: 1, over: 6, seed: 991 }), WIN_B[0], 0.25, WIN_B);

  const pack = (r, g, alpha) => {
    const out = new Uint8Array(PW * PH * 4), a = r.getImageData(0, 0, PW, PH).data, b = g.getImageData(0, 0, PW, PH).data, k = alpha ? 3 : 0;
    for (let i = 0, n = PW * PH; i < n; i++) { out[i * 4] = a[i * 4 + k]; out[i * 4 + 1] = b[i * 4 + k]; out[i * 4 + 3] = 255; }
    return out;
  };
  const gw = 640, gh = 360;
  const arr = arrivalField(PW, PH, gw, gh, [{ x: DROP[0], y: DROP[1] - 40, t: T_BURST + 0.15, v: 1150 }], { amp: 170 });
  return { W: PW, H: PH, color: cx.canvas, ink: pack(ia, ib, true), time: pack(ta, tb, false), winA: WIN_A, winB: WIN_B, arr, gw, gh };
}

// ---- camera: a slow push on the door while the pen works, then a pull back to the whole page after the burst
function camera(t) {
  const a = ss(seg(t, 0, T_BURST)), u = eio(seg(t, T_BURST, 3.4));
  const z0 = 1.62 + 0.18 * a;
  const Z = Math.exp(lerp(Math.log(z0), Math.log(W / PW), u));
  let cx = lerp(1400 + 6 * a, PW / 2, u), cy = lerp(995 + 12 * a, PH / 2, u);
  const s = t - T_BURST;
  if (s > 0 && s < 0.35) { const k = Math.exp(-s / 0.09); cx += Math.sin(s * 90) * 6 * k; cy += Math.cos(s * 70) * 4 * k; }
  return { cx, cy, Z };
}

// ---- the parcel: flight, landing squash and hop, a wind-up that stretches it, the contact that squashes it
const bez = (a, b, c, u) => (1 - u) * (1 - u) * a + 2 * (1 - u) * u * b + u * u * c;
const FLY = [[1010, 1180, DROP[0]], [742, 600, DROP[1]]];
function parcelAt(t) {
  let x = DROP[0], y = DROP[1], r = 0, sx = 1, sy = 1;
  if (t < 0.85) {
    const u = seg(t, 0, 0.85) ** 1.5;
    x = bez(...FLY[0], u); y = bez(...FLY[1], u); r = lerp(-1.5, 0, eo(seg(t, 0, 0.85)));
  } else {
    const k = seg(t, 0.85, 0.97);
    if (k < 1) { sy = 1 - 0.24 * Math.sin(Math.PI * k); sx = 1 + 0.16 * Math.sin(Math.PI * k); }
    if (t < 1.27) y -= 26 * Math.sin(Math.PI * seg(t, 0.97, 1.27)); else if (t < 1.42) y -= 6 * Math.sin(Math.PI * seg(t, 1.27, 1.42));
    if (t < T_BURST) { const w = ss(seg(t, 1.45, T_BURST)); sy *= 1 + 0.14 * w; sx *= 1 - 0.06 * w; r = 0.05 * w * Math.sin(t * 70); }
    else { const s = t - T_BURST, sp = Math.exp(-s / 0.12) * Math.cos(s * 28); sy *= 1 - 0.18 * sp; sx *= 1 + 0.12 * sp; }
  }
  return { x, y, r, sx, sy };
}
// the parcel boils at 12 fps: its marks are rebuilt once per twelfth of a second and kept
const boilCache = new Map();
function parcelPrims(step) {
  if (boilCache.has(step)) return boilCache.get(step);
  const s = 100 + step * 7, front = box(-40, -56, 40, 0), top = [[-40, -56], [40, -56], [58, -74], [-22, -74]], side = [[40, 0], [58, -18], [58, -74], [40, -56]];
  const pen = (pts, o = {}) => ({ k: 'ink', st: penStroke(pts, { w: 2.4, wob: 0.7, over: 4, seed: s + (o.k ?? 0), smooth: false, gap: 0.3, ...o }) });
  const prims = [];
  for (const [poly, col, a, k] of [[front, PARCEL, 0.72, 1], [top, mix3(PARCEL, PAPER, 0.35), 0.6, 2], [side, mix3(PARCEL, VIOLET, 0.45), 0.7, 3]]) {
    prims.push({ k: 'knock', poly, a: 0.95 }, { k: 'wash', poly, col, a, seed: s + k, dx: 2.5, dy: 1.2, j: 2.5 });
  }
  prims.push(pen([...front, front[0], front[1]], { k: 4 }), pen([[-40, -56], [-22, -74], [58, -74], [58, -18], [40, 0]], { k: 5 }), pen([[40, -56], [58, -74]], { k: 6, w: 1.8 }));
  prims.push(pen([[-4, 0], [-4, -56], [16, -74]], { k: 7, w: 1.4, gap: 0 }), pen([[6, 0], [6, -56], [26, -74]], { k: 8, w: 1.4, gap: 0 }));
  boilCache.set(step, prims);
  return prims;
}
function drawParcel(g, t) {
  const p = parcelAt(t), h = DROP[1] - p.y, k = clamp(1 - h / 260);
  if (k > 0) wash(g, ellipse(DROP[0] + 8, DROP[1] + 3, 60 * k * p.sx, 9 * k, 16), VIOLET, { a: 0.3 * k, j: 3, layers: 1, edge: 0, seed: 5 });
  g.save();
  g.translate(p.x, p.y); g.scale(p.sx, p.sy); g.translate(0, -37); g.rotate(p.r); g.translate(0, 37);
  drawPrims(g, parcelPrims(Math.floor(t * 12)));
  g.restore();
}

// ---- drawn forces: wind curls behind the flight, ink lines at the burst
const CURLS = [0.08, 0.26, 0.44, 0.62].map((tk, i) => {
  const u = seg(tk, 0, 0.85) ** 1.5, u2 = Math.min(1, u + 0.02);
  const bx = bez(...FLY[0], u), by = bez(...FLY[1], u) - 40, dx = bez(...FLY[0], u2) - bez(...FLY[0], u), dy = bez(...FLY[1], u2) - bez(...FLY[1], u);
  const l = Math.hypot(dx, dy) || 1, d = [dx / l, dy / l], n = [-d[1], d[0]], pts = [];
  for (let j = 0; j <= 10; j++) pts.push([bx - d[0] * (150 - j * 10), by - d[1] * (150 - j * 10) + Math.sin(j * 0.7) * 6]);
  for (let j = 0; j <= 16; j++) { const a = j / 16 * TAU * 0.9; pts.push([bx - d[0] * 40 + d[0] * Math.sin(a) * 18 + n[0] * (1 - Math.cos(a)) * 18, by - d[1] * 40 + d[1] * Math.sin(a) * 18 + n[1] * (1 - Math.cos(a)) * 18]); }
  return { tk, st: penStroke(pts, { w: 2, wob: 0.6, over: 3, seed: 300 + i }) };
});
const BURST = Array.from({ length: 9 }, (_, i) => {
  const a = -Math.PI * (0.1 + 0.8 * i / 8), c = [DROP[0] + 8, DROP[1] - 44], r0 = 78 + (i % 2) * 10, r1 = r0 + 48 + (i % 3) * 10;
  return penStroke([[c[0] + Math.cos(a) * r0, c[1] + Math.sin(a) * r0 * 0.9], [c[0] + Math.cos(a) * r1, c[1] + Math.sin(a) * r1 * 0.9]], { w: 2.4, wob: 0.5, over: 2, seed: 400 + i, gap: 0 });
});
function forces(g, t) {
  for (const c of CURLS) drawPen(g, c.st, eo(seg(t, c.tk, c.tk + 0.3)), INK, 0.9, seg(t, c.tk + 0.3, c.tk + 0.7));
  for (const st of BURST) drawPen(g, st, eo(seg(t, T_BURST, T_BURST + 0.16)), INK, 0.95, seg(t, T_BURST + 0.22, T_BURST + 0.55));
}

// ---- handwriting on the page, in the world, moving with the camera
function note(g, read, cam, id, text, x, y, size, p, o = {}) {
  if (p <= 0) return;
  const w = handwrite(g, text, x, y, size, p, { font: o.font ?? FONT, weight: o.weight ?? 500, col: INK, alpha: 0.94 });
  if (id && p >= 1) read(id, text, (x - cam.cx) * cam.Z + W / 2, (y - size * 0.9 - cam.cy) * cam.Z + H / 2, w * cam.Z, size * 1.1 * cam.Z);
}

let glc, comp;
defineFlow({
  dur: 4,
  fonts: [`500 46px ${FONT}`, '400 30px "Liberation Serif"'],
  setup() {
    glc = document.createElement('canvas'); glc.width = Math.round(W * GS); glc.height = Math.round(H * GS);
    comp = compositor(glc, buildWorld());
  },
  draw(g, t, read) {
    const cam = camera(t);
    comp({ cx: cam.cx, cy: cam.cy, z: cam.Z * GS }, t);
    g.imageSmoothingQuality = 'high';
    g.drawImage(glc, 0, 0, W, H);
    g.setTransform(cam.Z, 0, 0, cam.Z, W / 2 - cam.cx * cam.Z, H / 2 - cam.cy * cam.Z);
    forces(g, t);
    drawParcel(g, t);
    note(g, read, cam, 'get', '받기', 1478, 1190, 46, seg(t, 0.95, 1.25));
    note(g, read, cam, 'work', '처리', 1768, 800, 50, seg(t, 2.15, 2.45));
    note(g, null, cam, null, 'Thu 10 Dec · 10:40, clear', 300, 236, 30, seg(t, 2.6, 3.0), { font: '"Liberation Serif"', weight: 400 });
    note(g, read, cam, 'done', '결과', 240, 1340, 104, seg(t, 3.0, 3.35));
  },
});
