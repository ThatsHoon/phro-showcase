// Adapted from Lemo-Opuscar styles/pip-simulation/demo (MIT).
// Cut out of the film's film.js: the lab set-up (board, floor, crowd, fluff, beans), the camera set-ups and their
// spherical blend, the world → screen projection, the drawn-position relax, the hop-by-distance gait, the breathing,
// the verdict rings, the mint wave band, the fluff puff, and the 2D type and tag helpers. The film's simulation
// (filmsim.js), its story, cues, voice, subtitles, sound events, histogram and end card are not here: a flow brings
// its own run (any deterministic rule over a seeded population) and places the Pips from that record every frame.
import * as THREE from 'three';
import { clamp, lerp, seg, ss, eo, back, hash } from '/core/lib.js';
import { PALETTE, RAMP_STOPS, TEAMS } from './palette.js';
import { Crowd, makeMats, geneColor, PAL, setDetail } from './blob.js';
import { makeStage, makeBoard, makeFloor, decal } from './stage.js';

export { PALETTE, RAMP_STOPS, TEAMS, PAL, geneColor, Crowd, makeMats, decal };

/** The Pip's scale in the film; one Pip is then about 0.66 wide and 0.56 tall on the board (1 grid square = 1 unit). */
export const SC = .62;
/** Drawn body radius used by relax() (times a Pip's size). */
export const RB = .54;
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
/** The warm grey a Pip out of energy (or on its way out) fades towards. */
export const SPENT = new THREE.Color(PALETTE.spent);
export const hex = (c) => '#' + c.getHexString(THREE.SRGBColorSpace);

/**
 * makeLab(w, h, { frame: [W, H], board: [bw, bd], cap, beans, shadow, ssaa, fog, bg, dof, detail, post })
 * The lab bench: renderer and post at w × h, the board (bw × bd units, centred on 0, 0), the floor, the flock crowd
 * (cap Pips; detail < 1 lowers their polygon count), cream fluff, mint beans (instanced, `beans` of them) and a ring pool.
 * → { canvas, scene, camera, post, crowd, fluff, beanMesh, look(c), proj(x, y, z), ring(color), ringAt, puff, band, begin(), render() }
 */
export function makeLab(w, h, o = {}) {
  const [FW, FH] = o.frame ?? [w, h], [bw, bd] = o.board ?? [16, 10];
  const S = makeStage(w, h, { fov: 30, ssaa: o.ssaa ?? 1, ao: false, bg: o.bg ?? PALETTE.haze, fog: o.fog ?? [30, 70], shadow: o.shadow ?? 2048 });
  const { scene, camera, post } = S;
  makeBoard(scene, { w: bw, d: bd, thick: .5, radius: .5, minor: 1, major: 5 });
  makeFloor(scene, PALETTE.floor, -.5);
  S.setSun([-.5, .9, .45], V(0, 0, 0), Math.max(bw, bd) / 2 + 1);
  setDetail(o.detail ?? 1);
  const mats = makeMats('C');
  const crowd = new Crowd(scene, mats, o.cap ?? 200);
  // small parts cast no shadow (their contact blobs carry them): fewer vertices in the shadow pass
  crowd.P.foot.castShadow = false; crowd.P.tuft.castShadow = false;
  const fluff = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), mats.body, 600);
  fluff.receiveShadow = true; fluff.frustumCulled = false; fluff.count = 0; scene.add(fluff);
  const nb = o.beans ?? 0, beanMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(.1, 20, 14), mats.body, Math.max(1, nb));
  beanMesh.castShadow = true; beanMesh.receiveShadow = true; beanMesh.frustumCulled = false; beanMesh.count = nb; scene.add(beanMesh);
  for (let i = 0; i < nb; i++) beanMesh.setColorAt(i, new THREE.Color(PALETTE.mint).offsetHSL(0, 0, (hash(i + 2) - .5) * .06));

  /** Apply a camera set-up (from `shot` or `blend`). shift moves the picture down by that many frame pixels, leaving haze on top for type. */
  function look(c) {
    camera.position.copy(c.look).addScaledVector(c.dir, c.dist); camera.fov = c.fov;
    camera.setViewOffset(w, h, 0, -c.shift * h / FH, w, h); camera.updateProjectionMatrix(); camera.lookAt(c.look); camera.updateMatrixWorld();
    post.dof.maxCoc = (o.dof === false ? 0 : 9) * w / 1920; post.dof.aper = c.aper * w / 1920; post.dof.focus = c.dist;
    // close shots use dense fog so the far crowd melts away; board-wide shots almost none
    const high = clamp((c.dist - 3) / 14, 0, 1);
    scene.fog.near = lerp(5, 40, high); scene.fog.far = lerp(22, 95, high);
  }
  /** A point on the board (x right, y up, z towards the default camera) → [x, y, depth] in the flow's frame. */
  const proj = (x, y, z) => { const v = V(x, y, z).project(camera); return [(v.x + 1) / 2 * FW, (1 - v.y) / 2 * FH, v.z]; };

  // verdict rings: printed on the board, they open and fade in 0.6 s (grey for one that goes, mint for one that arrives)
  const ringGeo = new THREE.RingGeometry(.86, 1, 64); ringGeo.rotateX(-Math.PI / 2);
  const rings = [];
  function ring(col) {
    const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0, depthWrite: false, toneMapped: false, fog: false, polygonOffset: true, polygonOffsetFactor: -3 }));
    m.renderOrder = 3; m.visible = false; scene.add(m); rings.push(m); return m;
  }
  const ringAt = (m, x, z, t0, t, size = 1) => {
    const u = seg(t, t0, t0 + .6); m.visible = u > 0 && u < 1; if (!m.visible) return;
    const r = SC * (.55 + .9 * eo(u)) * size; m.position.set(x, .006, z); m.scale.set(r, 1, r); m.material.opacity = .85 * Math.pow(1 - u, 1.3);
  };

  // the mint band: a soft line of light printed on the board, swept along a direction (the morning wave, a line of judgement)
  const bandMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false,
    uniforms: { uCol: { value: new THREE.Color(PALETTE.mint) }, uA: { value: 0 }, uHalf: { value: new THREE.Vector2(bw / 2 - .55, bd / 2 - .55) } },
    vertexShader: 'varying vec3 vW; varying vec2 vUv; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: 'uniform vec3 uCol; uniform float uA; uniform vec2 uHalf; varying vec3 vW; varying vec2 vUv; void main(){ if (abs(vW.x) > uHalf.x || abs(vW.z) > uHalf.y) discard; float k = exp(-pow((vUv.y - .5) * 5., 2.)); gl_FragColor = vec4(uCol, uA * k); }' });
  const bandMesh = new THREE.Mesh(new THREE.PlaneGeometry(90, 1.6), bandMat); bandMesh.renderOrder = 4; bandMesh.visible = false; scene.add(bandMesh);
  /** band(p, a, [dx, dz]): the band's centre at distance p from the board centre along unit direction [dx, dz], alpha a (0 hides it). */
  function band(p, a, [dx, dz] = [1, 0]) {
    bandMesh.visible = a > 0; if (!bandMesh.visible) return;
    bandMesh.position.set(dx * p, .012, dz * p); bandMesh.rotation.set(-Math.PI / 2, Math.atan2(dx, dz), 0, 'YXZ'); bandMat.uniforms.uA.value = a;
  }

  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3(), cf = new THREE.Color(PALETTE.fluff);
  /** A cream fluff ball (kicked up by a fast Pip; it stays where it lands and shrinks). */
  const fluffBall = (x, y, z, r) => { if (r <= .002 || fluff.count >= fluff.instanceMatrix.count) return; m4.compose(v3.set(x, y, z), q4.identity(), s3.set(r, r * .85, r)); fluff.setMatrixAt(fluff.count, m4); fluff.setColorAt(fluff.count++, cf); };
  /** The poof of a Pip that goes: four cream balls opening around x, z while u runs 0 → 1. */
  const puff = (x, z, u, seed, size = 1) => {
    if (u <= 0 || u >= 1) return;
    for (let k = 0; k < 4; k++) { const a = k * 1.57 + hash(seed + k) * 1.2, r = SC * (.25 + .5 * ss(u)) * size, rr = SC * .13 * Math.sin(Math.PI * u) * (1 - .15 * k) * size; fluffBall(x + Math.cos(a) * r, rr * .9 + .02 + u * .12 * SC, z + Math.sin(a) * r, rr); }
  };
  /** A bean at x, z: scale sc (0 hides it), popped with a small upward offset. */
  const bean = (i, x, z, sc, y = .08) => { m4.compose(v3.set(x, y * Math.min(1, sc), z), q4.setFromAxisAngle(V(0, 1, 0), hash(i) * 6), s3.set(sc, sc * .8, sc * 1.15)); beanMesh.setMatrixAt(i, m4); };

  /** Start a frame: empty the crowd and the fluff. */
  function begin() { crowd.reset(); fluff.count = 0; for (const r of rings) r.visible = false; bandMesh.visible = false; }
  /** Finish the frame and draw it; returns the WebGL canvas (w × h) to print into the flow's frame. */
  function render() {
    crowd.done(); fluff.instanceMatrix.needsUpdate = true; if (fluff.instanceColor) fluff.instanceColor.needsUpdate = true;
    beanMesh.instanceMatrix.needsUpdate = true; if (beanMesh.instanceColor) beanMesh.instanceColor.needsUpdate = true;
    // o.post false: draw straight to the canvas (no MSAA, depth of field or bloom, whose strength is 0 here anyway);
    // the renderer still tone-maps. ponytail: software rendering pays most for the post passes; vignette() redraws the vignette in 2D
    if (o.post === false) { S.renderer.setRenderTarget(null); S.renderer.render(scene, camera); } else post.composer.render();
    return S.canvas;
  }
  // compile the programs now (setup), so the first frame does not pay for it
  S.renderer.compile(scene, camera);
  return { canvas: S.canvas, scene, camera, post, crowd, fluff, beanMesh, look, proj, ring, ringAt, band, puff, fluffBall, bean, begin, render };
}

// ———————— camera ————————
/** A camera set-up: look point, direction from the look point to the camera, distance, fov, picture shift (px down), aperture. */
export const shot = (look, dir, dist, fov = 30, shift = 0, aper = 40) => ({ look, dir: dir.clone().normalize(), dist, fov, shift, aper });
/** Direction on the sphere: azimuth (0 = from +z), elevation (radians). */
export const sph = (az, el) => V(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
/** Spherical blend of two set-ups: direction slerped, distance in log space, look point on its own easing uL. Never pans over bare board. */
export function blend(a, b, u, uL = u) {
  const q = new THREE.Quaternion().setFromUnitVectors(a.dir, b.dir), dir = a.dir.clone().applyQuaternion(new THREE.Quaternion().slerp(q, u));
  return { look: a.look.clone().lerp(b.look, uL), dir, dist: Math.exp(lerp(Math.log(a.dist), Math.log(b.dist), u)), fov: lerp(a.fov, b.fov, u), shift: lerp(a.shift, b.shift, u), aper: lerp(a.aper, b.aper, u) };
}

// ———————— acting ————————
/** Pips are points in a simulation; their drawn positions are pushed apart (3 passes) so bodies touch but never merge. pts: [{ x, z, r }]. */
export function relax(pts) {
  for (let it = 0; it < 3; it++) for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
    const a = pts[i], b = pts[j], dx = b.x - a.x, dz = b.z - a.z, need = a.r + b.r;
    if (Math.abs(dx) > need || Math.abs(dz) > need) continue;
    const d = Math.hypot(dx, dz); if (d >= need) continue;
    const nx = d > 1e-6 ? dx / d : 1, nz = d > 1e-6 ? dz / d : 0, push = (need - d) / 2;
    a.x -= nx * push; a.z -= nz * push; b.x += nx * push; b.z += nz * push;
  }
}
/**
 * Hop by distance: phase = distance travelled ÷ stride (stride = .2 + .1 × speed); m is the smoothed "moving" factor 0..1,
 * so a stopping Pip lands instead of freezing in the air. → { hop, squash, lean, phase }.
 */
export function gait(dist, speed, m) {
  const ph = dist / (.2 + .1 * speed);
  return { hop: m * Math.pow(Math.abs(Math.sin(Math.PI * ph)), 1.5) * .17 * SC, squash: 1 + m * .08 * Math.cos(2 * Math.PI * ph), lean: m * (.12 + .1 * clamp(speed - .8, 0, 1)), phase: ph };
}
/** Idle breathing: ±2.2% squash on each Pip's own phase; pass still = 1 for the final hold, which is perfectly still. */
export const breathe = (t, id, still = 0) => 1 + .022 * (1 - still) * Math.sin(2 * Math.PI * (t * .85 + hash(id + 21)));
/** Blink factor for an expression change at time te (closed for about 0.15 s): multiply into faceK. */
export const blink = (t, te) => clamp(Math.abs(t - te) / .075, 0, 1);
/** A Pip popping up out of the board (newborn, arrival): scale with one overshoot over 0.38 s, and its hop. */
export const popUp = (t, t0, d = .38) => { const u = seg(t, t0, t0 + d); return { s: Math.max(.001, back(u, 2.2)), hop: .12 * SC * Math.sin(Math.PI * u), u }; };
/** A Pip that goes at the verdict: it stretches up once, then shrinks away over 0.42 s (never squashed into a puddle). → { s, squash, u } */
export const goAway = (t, t0) => { const u = seg(t, t0, t0 + .42); return { s: 1 - Math.pow(seg(u, .2, 1), 1.6), squash: 1 + .16 * Math.sin(Math.PI * seg(u, 0, .35)), u }; };

// ———————— type on the 2D frame ————————
// Fredoka is not installed: Quicksand (rounded, the same friendly geometry) carries the numbers and titles; Noto Sans KR the Korean.
export const FONT = { num: (px) => `700 ${px}px Quicksand`, ko: (px, wt = 500) => `${wt} ${px}px "Noto Sans KR"`, label: (px) => `600 ${px}px "Noto Sans KR"` };
/** Type rises 14 px and fades in over 0.4 s. → { a, dy } */
export const fadeIn = (t, t0, d = .4) => { const u = seg(t, t0, t0 + d); return { a: ss(u), dy: (1 - eo(u)) * 14 }; };
/** Draw a line of type in ink (or col) with letter spacing ls; returns its width. Registers nothing: use say() for must-read text. */
export function text(g, str, x, y, font, alpha = 1, { ls = 0, align = 'left', col = PALETTE.ink } = {}) {
  g.save(); g.font = font; g.letterSpacing = ls + 'px'; g.textAlign = align; g.globalAlpha *= alpha; g.fillStyle = col; g.fillText(str, x, y);
  const w = g.measureText(str).width; g.restore(); return w;
}
/** A faint board-coloured plate fading to nothing (an ellipse centred on cx, cy with radii rx, ry), behind type where the frame has no clean margin. */
export function plate(g, cx, cy, rx, ry, a = 1) {
  if (a <= 0) return;
  g.save(); g.globalAlpha *= a; g.translate(cx, cy); g.scale(1, ry / rx);
  const gr = g.createRadialGradient(0, 0, rx * .06, 0, 0, rx); gr.addColorStop(0, 'rgba(236,230,218,.85)'); gr.addColorStop(.55, 'rgba(236,230,218,.6)'); gr.addColorStop(1, 'rgba(236,230,218,0)');
  g.fillStyle = gr; g.fillRect(-rx, -rx, rx * 2, rx * 2); g.restore();
}
/** The light vignette of the film's grade (0.12), for a lab drawn without post. */
export function vignette(g, W, H, amt = .12) {
  const gr = g.createRadialGradient(W / 2, H / 2, H * .3, W / 2, H / 2, W * .62); gr.addColorStop(0, 'rgba(60,45,30,0)'); gr.addColorStop(1, `rgba(60,45,30,${amt * 1.6})`);
  g.save(); g.fillStyle = gr; g.fillRect(0, 0, W, H); g.restore();
}
/** The mint underline under a result, drawn from the left as k runs 0 → 1. */
export function underline(g, x, y, w, k) { if (k <= 0) return; g.save(); g.fillStyle = PALETTE.mint; g.beginPath(); g.roundRect(x, y, Math.max(7, w * k), 7, 3.5); g.fill(); g.restore(); }
/**
 * The tag that travels with a Pip, beside its head: a value bar (mint, spent grey when empty) under a short label.
 * head and foot are the projected [x, y] of the Pip's crown and feet; k is the bar's fill 0..1.
 */
export function tag(g, head, foot, k, a = 1) {
  if (a <= 0) return null;
  const hp = Math.hypot(head[0] - foot[0], head[1] - foot[1]), sx = head[0] + hp * .62, sy = head[1] + hp * .18;
  g.save(); g.globalAlpha *= a * .25; g.fillStyle = PALETTE.ink; g.beginPath(); g.roundRect(sx - 2, sy - 20, 150, 9, 4.5); g.fill(); g.restore();
  g.save(); g.globalAlpha *= a; g.fillStyle = k > .05 ? PALETTE.mint : PALETTE.spent; g.beginPath(); g.roundRect(sx - 2, sy - 20, Math.max(9, 150 * clamp(k)), 9, 4.5); g.fill(); g.restore();
  return [sx, sy];
}
