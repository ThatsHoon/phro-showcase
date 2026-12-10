import * as THREE from 'three';
import { defineFlow, W, H } from '/core/flow.js';
import { track, mulberry } from '/core/lib.js';
import { Pipe, Present, RW, RH } from '/themes/one-bit-dither/pipe.js';
import { V, grey, add, box, rod, canvasTex, printMat, paperCanvas, grayOf, atkinson, bitsCanvas, screenBox } from '/themes/one-bit-dither/kit.js';

// One job, one turn, in two inks. A sheet lies under a desk lamp with its header already in: 받기. The print head
// rides down the page and a picture arrives line by line in error-diffusion dots (처리), slowly at first, then
// faster. The head parks, the stamp lands with one inverted frame (결과), and the camera pulls back from the stamp
// to the whole sheet on the dark desk. Every word is printed on an object and dithered with it.
const INK = '#16161a', PAPER = '#e9e6d6', DUR = 4, STAMP = 2.45;
const PW = 2.1, PH = 2.8, CW = 480, CH = 640, B0 = 124, B1 = 476, ROWS = 88, LIP = 0.18;   // LIP: the stylus sits at the head's back edge   // paper in world units and in texels; the picture's rows
const zOf = (v) => (v / CH - 0.5) * PH;
// print head z: anticipation under the header, slow start, then the fast run and a glide into its park
const HEAD = track([[0, [zOf(B0) + LIP + 0.05]], [0.25, [zOf(B0) + LIP + 0.01]], [1.0, [zOf(B0) + LIP + 0.32]], [1.6, [0.2]], [2.0, [zOf(B1) + LIP]], [2.4, [1.62]], [DUR, [1.62]]]);
// camera: [target x, target z, log distance, elevation°, azimuth°]; pull-back keyed on log distance
const CAM = track([
  [0, [-0.25, -0.95, Math.log(2.3), 62, -6]],
  [1.0, [-0.2, -0.78, Math.log(2.35), 61, -7]],
  [1.7, [0.0, 0.0, Math.log(2.4), 59, -8]],
  [2.3, [0.3, 0.92, Math.log(2.4), 58, -9]],
  [2.6, [0.28, 0.9, Math.log(2.6), 58, -10]],
  [3.6, [0.0, 0.28, Math.log(6.5), 62, -13]],
  [DUR, [0.0, 0.28, Math.log(6.55), 62.2, -13.3]],
]);

function picture() {
  // the received picture, continuous tone: a lit sphere on a floor with a check cut into it; then error diffusion at a 2-texel pitch
  const w = 216, h = 246, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  let gr = g.createLinearGradient(0, 0, 0, h * 0.62); gr.addColorStop(0, '#202020'); gr.addColorStop(1, '#8a8a8a'); g.fillStyle = gr; g.fillRect(0, 0, w, h * 0.62);
  gr = g.createLinearGradient(0, h * 0.62, 0, h); gr.addColorStop(0, '#d8d8d8'); gr.addColorStop(1, '#9a9a9a'); g.fillStyle = gr; g.fillRect(0, h * 0.62, w, h);
  g.save(); g.filter = 'blur(6px)'; g.fillStyle = 'rgba(0,0,0,.8)'; g.beginPath(); g.ellipse(w * 0.62, h * 0.8, w * 0.33, h * 0.07, 0, 0, 7); g.fill(); g.restore();
  gr = g.createRadialGradient(w * 0.36, h * 0.36, 4, w * 0.48, h * 0.5, w * 0.32); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.55, '#9c9c9c'); gr.addColorStop(1, '#141414');
  g.fillStyle = gr; g.beginPath(); g.arc(w * 0.48, h * 0.5, w * 0.31, 0, 7); g.fill();
  g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#000'; g.lineWidth = 26; g.beginPath(); g.moveTo(w * 0.34, h * 0.5); g.lineTo(w * 0.45, h * 0.61); g.lineTo(w * 0.64, h * 0.38); g.stroke();
  g.strokeStyle = '#fff'; g.lineWidth = 14; g.stroke();
  return bitsCanvas(atkinson(grayOf(c, w, h), w, h), w, h);
}

function build() {
  const scene = new THREE.Scene(), texts = [];
  const camera = new THREE.PerspectiveCamera(35, W / H, 0.05, 60);
  const reg = (mesh, cw, ch, pw, ph, l, when) => texts.push({ id: l.id, text: l.text, mesh, when,
    corners: [[l.x0, l.y0], [l.x1, l.y0], [l.x1, l.y1], [l.x0, l.y1]].map(([x, y]) => V((x / cw - 0.5) * pw, (0.5 - y / ch) * ph, 0.001)) });

  // desk: a large plain plane, so it sits on the screen-locked layer (no octave rings)
  add(scene, new THREE.PlaneGeometry(16, 16).rotateX(-Math.PI / 2), grey(0.2), { screen: true, cast: false });
  // the sheet: header (받기) printed, the picture area filled row by row through uRow
  const pic = picture();
  const sheet = paperCanvas(CW, CH, (g, put) => {
    put('in', '받기', 28, 92, 'sans', 80, { weight: 900 });
    put(null, 'RX 01   04:00', 300, 50, 'type', 22, { weight: 700, stroke: 0.04 });
    put(null, 'PAGE 1/1', 300, 84, 'type', 22, { weight: 700, stroke: 0.04 });
    g.fillRect(24, 106, CW - 48, 5);
    g.imageSmoothingEnabled = false; g.drawImage(pic, 24, B0, CW - 48, B1 - B0);
    g.fillRect(24, B1 + 8, CW - 48, 3); g.fillRect(24, CH - 30, CW - 48, 3);
  });
  const U = { uRow: { value: 0 } };
  const paperMat = printMat(canvasTex(sheet.canvas), { text: true, key: 'sheet', uniforms: U, decl: 'uniform float uRow;\n',
    hook: `{ float yy = 1.0 - vMapUv.y; float r = floor((yy - ${(B0 / CH).toFixed(5)}) / ${((B1 - B0) / CH).toFixed(5)} * ${ROWS}.0);
            if (yy > ${(B0 / CH).toFixed(5)} && yy < ${(B1 / CH).toFixed(5)} && r >= floor(uRow * ${ROWS}.0)) v = 1.0; }` });
  const paper = add(scene, new THREE.PlaneGeometry(PW, PH), paperMat, { cast: false });
  paper.rotation.x = -Math.PI / 2; paper.position.y = 0.004;
  sheet.lines.forEach((l) => reg(paper, CW, CH, PW, PH, l, () => true));

  // the machine the sheet comes out of, two rails, the print head with its card (처리)
  const DARK = grey(0.18), METAL = grey(0.62, { r: 0.5 }), HEADM = grey(0.5);
  box(scene, 2.9, 0.5, 0.62, 0, 0.25, -1.78, DARK);
  box(scene, 2.3, 0.05, 0.04, 0, 0.05, -1.46, grey(0.05));
  [-1.27, 1.27].forEach((x) => rod(scene, V(x, 0.06, -1.5), V(x, 0.06, 1.95), 0.04, METAL, 10));
  const head = new THREE.Group(); scene.add(head);
  box(head, 2.62, 0.16, 0.36, 0, 0.12, 0, HEADM);
  box(head, 2.4, 0.03, 0.02, 0, 0.06, 0.19, grey(0.06));
  const card = paperCanvas(320, 100, (g, put) => { put('head', '처리', 24, 80, 'sans', 76, { weight: 900 }); put(null, 'HEAD', 214, 72, 'type', 30, { weight: 700, stroke: 0.05 }); });
  const label = add(head, new THREE.PlaneGeometry(0.96, 0.3), printMat(canvasTex(card.canvas), { text: true, key: 'card' }), { cast: false });
  label.rotation.x = -Math.PI / 2; label.position.set(-0.45, 0.202, 0);
  card.lines.forEach((l) => reg(label, 320, 100, 0.96, 0.3, l, () => true));

  // the stamp: ink only where the rubber touched (alpha map), worn with a few seeded holes
  const rnd = mulberry(7);
  const st = paperCanvas(300, 180, (g, put) => {
    g.strokeStyle = '#fff'; g.lineWidth = 12; g.strokeRect(10, 10, 280, 160); g.lineWidth = 4; g.strokeRect(26, 26, 248, 128);
    put('out', '결과', 150, 128, 'sans', 92, { weight: 900, color: '#fff', align: 'center' });
    g.fillStyle = '#000'; for (let i = 0; i < 90; i++) { g.beginPath(); g.arc(rnd() * 300, rnd() * 180, 0.8 + rnd() * 2.2, 0, 7); g.fill(); }
  }, '#000');
  const stamp = add(scene, new THREE.PlaneGeometry(0.95, 0.57), new THREE.MeshLambertMaterial({ color: 0x050505, alphaMap: canvasTex(st.canvas), alphaTest: 0.5 }), { cast: false });
  stamp.rotation.set(-Math.PI / 2, 0, 0.1); stamp.position.set(0.3, 0.008, zOf(552));
  st.lines.forEach((l) => reg(stamp, 300, 180, 0.95, 0.57, l, (t) => t >= STAMP + 0.1));

  // one hard key light (the desk lamp) and almost no fill: the pool on the sheet, ink at the edges
  const key = new THREE.SpotLight(0xffffff, 4.4, 0, 0.36, 0.55, 0);
  key.position.set(-1.8, 5.4, 2.0); key.target.position.set(0.1, 0, 0.0); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -0.0008;
  scene.add(key, key.target, new THREE.HemisphereLight(0xffffff, 0x222222, 0.18));

  function update(t) {
    const z = HEAD(t)[0];
    head.position.z = z;
    U.uRow.value = Math.max(0, Math.min(1, (z - LIP - zOf(B0)) / (zOf(B1) - zOf(B0))));
    stamp.visible = t >= STAMP;
    const pop = t < STAMP + 2 / 30 ? 1.35 : 1; stamp.scale.set(pop, pop, 1);   // two-frame scale pop as it lands
    const [tx, tz, ld, el, az] = CAM(t), d = Math.exp(ld), e = el * Math.PI / 180, a = az * Math.PI / 180;
    camera.position.set(tx + d * Math.cos(e) * Math.sin(a), d * Math.sin(e), tz + d * Math.cos(e) * Math.cos(a));
    camera.lookAt(tx, 0, tz); camera.updateMatrixWorld();
  }
  const textsAt = (t) => texts.filter((x) => x.when(t)).map((x) => ({ x, b: screenBox(x.mesh, x.corners, camera, W, H) }))
    .filter(({ b }) => b && b.x0 >= 0 && b.y0 >= 0 && b.x1 <= W && b.y1 <= H);
  return { scene, camera, update, textsAt };
}

defineFlow({
  dur: DUR,
  fonts: ['900 80px "Noto Sans CJK KR"', '700 22px "Courier 10 Pitch"'],
  setup() {
    const gl = document.createElement('canvas'); gl.width = RW; gl.height = RH;
    const renderer = new THREE.WebGLRenderer({ canvas: gl, antialias: false, preserveDrawingBuffer: true });
    renderer.setPixelRatio(1); renderer.setSize(RW, RH, false);
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping;
    const pipe = new Pipe(renderer), present = new Present(renderer, INK, PAPER), rt = pipe.target();
    return { gl, pipe, present, rt, set: build(), kept: new Map() };
  },
  draw(g, t, read, { gl, pipe, present, rt, set, kept }) {
    set.update(t);
    // ponytail: a rendered frame is kept by its time, because `check` asks for the same times more than once; at most 64 small frames
    const key = Math.round(t * 1000);
    if (!kept.has(key)) {
      pipe.render(set.scene, set.camera, rt, { lo: 0.1, hi: 0.8 });
      present.draw(rt, null, 0, t >= STAMP && t < STAMP + 1 / 30 + 1e-4);   // inversion strike: one frame as the stamp lands
      const k = document.createElement('canvas'); k.width = RW; k.height = RH; k.getContext('2d').drawImage(gl, 0, 0);
      if (kept.size >= 64) kept.delete(kept.keys().next().value);
      kept.set(key, k);
    }
    g.imageSmoothingEnabled = false; g.drawImage(kept.get(key), 0, 0, W, H);   // 960×540 to the frame, nearest neighbour
    for (const { x, b } of set.textsAt(t)) read(x.id, x.text, b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0);
  },
});
