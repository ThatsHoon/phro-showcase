import * as THREE from 'three';
import { defineFlow, W, H } from '/core/flow.js';
import { seg, ss, eo, lerp, track, mulberry } from '/core/lib.js';
import { C, U, skyMat, carveMat, groundMat, waterMat, woodMat, concreteMat, paperMat, hullMat, billboardMat } from '/themes/printed-long-take/look.js';
import * as P from '/themes/printed-long-take/engine.js';

// One job, one turn, one take. Night over a spring river: a paper boat with the one red lamp comes in to the pier
// (받기: the job arrives). The sky is then carved open from the horizon up, row by row, the newest row still running,
// while the camera rises (처리). Day: the boat lies moored under a cut sky and the result is cut into it as a plate (결과).
const DUR = 4, DEG = P.DEG;
const centre = (z) => 4 * Math.sin(z * .011), half = () => 13;
const BOAT_Z = -100, BOAT_X0 = -6, BOAT_X1 = .5;

// camera: [eye x, y, z, target x, y, z]; the pitch stays near 4° up so the horizon keeps its place on the lower third
const aim = (x, y, z, tx = -1.5) => [x, y, z, tx, y + .07 * (z + 460), -460];
const CAM = track([[0, aim(1.5, 1.3, 30, -2)], [1.6, aim(.8, 2.6, 5, -2)], [2.6, aim(0, 6.2, -20)], [3.5, aim(0, 8.4, -34)], [DUR, aim(0, 8.5, -34.7)]]);

function build() {
  const scene = new THREE.Scene(); scene.background = C.ink;
  const sky = new THREE.Mesh(new THREE.SphereGeometry(8000, 64, 32), skyMat); sky.renderOrder = -10; scene.add(sky);
  const sun = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), new THREE.MeshBasicMaterial({ map: P.canvasTex(P.sunCanvas()), transparent: true, depthWrite: false }));
  sun.renderOrder = -9; scene.add(sun);
  const moon = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), new THREE.MeshBasicMaterial({ map: P.canvasTex(P.moonCanvas()), transparent: true, depthWrite: false }));
  moon.renderOrder = -9; scene.add(moon);

  // snow with the river cut out of it, and the open water under it
  const [mask, rect] = P.riverMask(centre, half, [-400, -1400, 800, 1500]);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(24000, 24000), groundMat(mask, rect)); ground.rotation.x = -Math.PI / 2; scene.add(ground);
  scene.add(new THREE.Mesh(P.riverPlane(centre, half, 100, -1400), waterMat));

  // layers: the volcano row far off, a forest band of ink in the middle distance, posts along both banks in front
  const mtn = carveMat(.16);   // cuts spaced for the distance, so far flanks stay ink or paper instead of grey
  scene.add(P.volcano(-800, -2600, 340, 1050, 11, 0, mtn), P.volcano(-1700, -2900, 360, 1350, 12, 1, mtn), P.volcano(1000, -2800, 250, 900, 14, .6, mtn));
  const R = mulberry(5);
  for (let i = 0; i < 8; i++) { const h = 60 + R() * 40; scene.add(P.volcano(-2600 + i * 700 + (R() - .5) * 200, -1750 - R() * 100, h, h * 3.4, 200 + i, .8, mtn)); }
  const inkDS = new THREE.MeshBasicMaterial({ color: C.ink, side: THREE.DoubleSide });
  scene.add(P.ridge(-1400, -40, -520, 18, 34, 3, inkDS), P.ridge(40, 1400, -560, 18, 30, 4, inkDS), P.ridge(-700, -30, -300, 10, 16, 6, inkDS));
  const post = new THREE.BoxGeometry(.22, 1.7, .22);
  for (let z = 44; z > -320; z -= 7.5) for (const s of [-1, 1]) {
    const m = new THREE.Mesh(post, woodMat); m.position.set(centre(z) + s * (half() + 2.4), .85, z + (s > 0 ? 3.7 : 0)); scene.add(m);
  }
  // the pier the boat comes in to, on the right bank
  const pier = new THREE.Mesh(new THREE.BoxGeometry(9, 1.8, 3.2), concreteMat); pier.position.set(centre(BOAT_Z) + half() - 1.5, .3, BOAT_Z - 4.6); scene.add(pier);
  // steam on the river: paper wisps
  const mist = P.billboards(12, billboardMat(P.canvasTex(P.mistAtlas()), 1), false);
  const RM = mulberry(9);
  P.fillBoards(mist, Array.from({ length: 12 }, (_, i) => { const z = -30 - i * 28 - RM() * 10; return [centre(z) + (RM() - .5) * 14, .6 + RM() * 1.5, z, 30, 7.5, i % 4]; }), 1, 4);
  scene.add(mist);
  // the boat: paper hull on the ink water, an ink hull line, an ink mast; its lamp is the one red
  const boat = new THREE.Group();
  const hull = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.1, 1.6), paperMat); hull.position.y = -.1;
  const line = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.1, 1.6), hullMat); line.position.y = -.1; line.scale.setScalar(1.06);
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.4, .8, 1.1), woodMat); cabin.position.set(-.6, .55, 0);
  // a paper sail with a few ink cuts down it, so the boat reads as a boat from far off
  const sc = document.createElement('canvas'); sc.width = 256; sc.height = 512;
  { const sg = sc.getContext('2d'), RS = mulberry(21);
    sg.fillStyle = P.PAPER; sg.beginPath(); sg.moveTo(8, 500); sg.lineTo(8, 10); sg.lineTo(250, 500); sg.closePath(); sg.fill();
    sg.save(); sg.clip(); for (let i = 0; i < 9; i++) { const y = 120 + i * 44; P.cut(sg, 8, y, 8 + (y - 10) * .5 * (.5 + RS() * .4), y + 6, 7, RS, P.INK); } sg.restore();
    sg.strokeStyle = P.INK; sg.lineWidth = 6; sg.beginPath(); sg.moveTo(8, 500); sg.lineTo(8, 10); sg.lineTo(250, 500); sg.closePath(); sg.stroke(); }
  const sail = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 2.8), new THREE.MeshBasicMaterial({ map: P.canvasTex(sc), alphaTest: .5, side: THREE.DoubleSide }));
  sail.position.set(.6 + .9, 1.55, .02);
  const mast = new THREE.Mesh(new THREE.BoxGeometry(.12, 3.2, .12), new THREE.MeshBasicMaterial({ color: C.ink })); mast.position.set(.6, 1.4, 0);
  boat.add(hull, line, cabin, sail, mast); boat.scale.setScalar(2.6); scene.add(boat);   // a printmaker's scale: drawn larger than life so it reads far off
  const camera = new THREE.PerspectiveCamera(34, W / H, .3, 9000);
  return { scene, camera, sky, sun, moon, boat };
}

function setTime(w, t) {
  const { camera, sky, sun, moon, boat } = w;
  const c = CAM(t);
  camera.position.set(c[0], c[1], c[2]); camera.lookAt(c[3], c[4], c[5]); camera.updateMatrixWorld();
  // 받기: the boat comes in fast and slows to the pier, then rides the water
  const k = eo(seg(t, 0, 1.7)), bob = Math.sin(t * 2.3) * .06;
  boat.position.set(lerp(BOAT_X0, BOAT_X1, k), -.1 + bob, BOAT_Z + lerp(6, 0, k));
  boat.rotation.set(0, lerp(-.5, 0, k), Math.sin(t * 1.7) * .025);
  boat.updateMatrixWorld();
  // 처리: the sky carved open from the horizon up; the stars go, the light turns from moon to sun
  const night = 1 - ss(seg(t, 1.4, 2.8));
  skyMat.uniforms.uFront.value = lerp(-.02, .62, ss(seg(t, 1.35, 3.3)));
  skyMat.uniforms.uStars.value = night;
  skyMat.uniforms.uDense.value = ss(seg(t, 1.9, 3.5)) * .8;
  U.uWarm.value = ss(seg(t, 1.5, 2.6));
  const sd = P.sunDir(lerp(-3, 2.6, ss(seg(t, 1.5, 3.6))) * DEG, 13 * DEG);
  U.uSun.value.copy(sd);
  U.uL.value.set(-.92, .36, .3).normalize().lerp(new THREE.Vector3(.9, .32, -.2).normalize(), 1 - night).normalize();
  U.uCam.value.copy(camera.position);
  waterMat.uniforms.uT.value = t;
  sky.position.copy(camera.position);
  sun.position.copy(camera.position).addScaledVector(sd, 7000); sun.lookAt(camera.position); sun.scale.setScalar(2.2); sun.visible = t > 1.4;
  moon.position.copy(camera.position).addScaledVector(P.sunDir(19 * DEG, 19 * DEG), 7000); moon.lookAt(camera.position);
  moon.material.opacity = night; moon.visible = night > .02;
}

// a plate hung in the sky at (az, el): its top-left rides with the sky
function skyPlate(g, read, cam, id, text, az, el, px, amt, seed) {
  const [x, y] = P.toScreen(cam, P.skyPoint(cam, az * DEG, el * DEG), W, H);
  return P.plate(g, read, id, text, x, y, px, amt, seed);
}
const cutIn = (t, a, b) => ss(seg(t, a, b)), takeBack = (t, a, b) => 1 + ss(seg(t, a, b));

defineFlow({
  dur: DUR,
  fonts: ['700 80px "Noto Serif CJK KR"'],
  setup() {
    // ponytail: the print renders at 2/3 size and is scaled up; software WebGL at full size took over 3 min per check
    return { world: build(), printer: P.makePrinter(Math.round(W * 2 / 3), Math.round(H * 2 / 3)) };
  },
  draw(g, t, read, { world, printer }) {
    setTime(world, t);
    g.imageSmoothingQuality = 'high'; g.drawImage(printer.frame(world.scene, world.camera, { t }), 0, 0, W, H);
    const cam = world.camera;
    // the red lamp at the masthead, drawn over the print at a printmaker's scale
    const top = new THREE.Vector3(.6, 3.05, 0).applyMatrix4(world.boat.matrixWorld);
    const [lx, ly] = P.toScreen(cam, top, W, H);
    P.stab(g, lx, ly, .5 * H / (2 * Math.tan(17 * DEG)) / top.distanceTo(cam.position), 12);
    // the words, cut into the sky
    skyPlate(g, read, cam, 'in', '작업 받기', -25, 15, 80, t < 2.15 ? lerp(.55, 1, cutIn(t, 0, .15)) : takeBack(t, 2.15, 2.4), 1);
    skyPlate(g, read, cam, 'do', '처리', 9, 7.5, 64, t < 2.95 ? cutIn(t, 1.45, 1.7) : takeBack(t, 2.95, 3.15), 2);
    skyPlate(g, read, cam, 'out', '결과 · 한 건 완료', -25, 15, 88, cutIn(t, 2.45, 2.8), 3);
  },
});
