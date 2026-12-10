import * as THREE from 'three';
import { defineFlow, W, H } from '/core/flow.js';
import { clamp, lerp, ss, eio, seg, mulberry } from '/core/lib.js';
import { COL, BRICK, PLATE, brick, plate, mesh, roundGeo, coneGeo, plastic } from '/themes/brick-toy/bricks.js';
import { makeAstro } from '/themes/brick-toy/actors.js';
import { makeStage, baseplate, pencil, books, flyIn, twos, shake, TOP, V } from '/themes/brick-toy/stage.js';

// One job, one turn: loose parts lie on the desk (받기), fly in and click into a tower (처리),
// and with the last piece the tower turns out to be a lighthouse: its lamp comes on (결과).
const TX = 4, TZ = 0, FONT = '"Noto Sans KR", "Noto Sans CJK KR", sans-serif';
const LIT = 3.0;
const WORDS = [{ id: 'in', text: '받기', a: 0, b: 1.3, col: COL.yellow }, { id: 'work', text: '처리', a: 1.3, b: LIT, col: COL.blue }, { id: 'out', text: '결과', a: LIT, b: 9, col: COL.red }];

let stage, astro, parts, lamp, lampMat, glow;

function build() {
  stage = makeStage({ w: W, h: H });
  const { scene } = stage;
  scene.add(baseplate(20, 14));
  const pad = plate(4, 4, COL.dgray); pad.position.set(TX, TOP, TZ); scene.add(pad);
  const pen = pencil(); pen.position.set(-2, .95, -16); scene.add(pen);
  const bk = books(); bk.position.set(-34, 0, -30); bk.rotation.y = .5; scene.add(bk);

  // the tower's pieces, bottom to top, each lying among the spare parts until its turn
  const R = mulberry(4), y0 = TOP + PLATE;
  lampMat = new THREE.MeshPhongMaterial({ color: COL.yellow, specular: '#ffffff', shininess: 90, emissive: '#ffb400', emissiveIntensity: 0 });
  const list = [
    [mesh(roundGeo(1), COL.white), y0], [mesh(roundGeo(1), COL.red), y0 + BRICK], [mesh(roundGeo(1), COL.white), y0 + 2 * BRICK], [mesh(roundGeo(1), COL.red), y0 + 3 * BRICK],
    [plate(3, 3, COL.black), y0 + 4 * BRICK], [new THREE.Mesh(roundGeo(1), lampMat), y0 + 4 * BRICK + PLATE], [mesh(coneGeo(1, 1.6), COL.red), y0 + 5 * BRICK + PLATE],
  ];
  const spots = [[-1.2, 3.2], [-3.4, 5.0], [0.6, 5.4], [-5.6, 3.6], [-2.0, 6.6], [-7.4, 5.6], [-4.8, 1.6]];
  parts = list.map(([m, y], i) => {
    m.castShadow = m.receiveShadow = true; scene.add(m);
    return { m, from: V(spots[i][0], TOP, spots[i][1]), fromRy: R() * 3, slot: V(TX, y, TZ), land: .38 + i * .42, lift: 3.2 + y * .1 };
  });
  lamp = parts[5].m;
  glow = new THREE.PointLight('#ffd070', 0, 30, 2); glow.position.set(TX, y0 + 4 * BRICK + PLATE + .6, TZ + 1.4); scene.add(glow);

  // spare parts that stay where they are: the desk is played on
  const PAL = [COL.blue, COL.yellow, COL.green, COL.orange, COL.azure, COL.tan, COL.lgray, COL.red];
  const lie = [[-8.6, -3, 2, 4], [8.4, 4.6, 1, 2], [-13, 9.5, 2, 2], [12.5, -4.5, 2, 3], [-17, 2, 1, 4], [15, 8.6, 2, 2], [-9, -9.5, 2, 4], [7, -10, 1, 2], [19, -1, 2, 4], [-22, -8, 2, 2]];
  lie.forEach(([x, z, w, d], i) => {
    const on = Math.abs(x) < 10 && Math.abs(z) < 7;
    const m = brick(w, d, PAL[i % PAL.length], { h: i % 3 ? BRICK : PLATE }); m.position.set(x, on ? TOP : 0, z); m.rotation.y = R() * Math.PI; scene.add(m);
  });

  astro = makeAstro(); scene.add(astro.root);
}

// the builder: an arm swings for every piece sent off, then both arms go up in a V when the lamp lights
function act(t) {
  const P = { x: -3.6, y: TOP, z: -0.6, ry: 1.05, blink: Math.floor(t * 12) % 31 === 0 };
  let sw = 0, top = 0;
  for (const p of parts) { const u = (t - (p.land - .45)) / .3; if (u > -0.25 && u < 1) { sw = Math.sin(clamp(u + .25, 0, 1.25) / 1.25 * Math.PI); top = p.slot.y; } }
  const cheer = ss(seg(t, LIT, LIT + .25)), hop = Math.sin(seg(t, LIT + .08, LIT + .5) * Math.PI) * .9;
  P.y += hop;
  P.armR = [lerp(-.25 - sw * 2.3, -2.9, cheer), lerp(.08, .55, cheer)];
  P.armL = [lerp(-.15, -2.9, cheer), lerp(.08, .55, cheer)];
  P.look = lerp(-.25, .15, cheer); P.nod = lerp(.12 - top * .035, -.12, cheer); P.lean = sw * .06;
  astro.pose(P);
}

function pill(g, read, t) {
  const cx = W / 2, cy = H - 150, h = 92;
  g.font = `700 50px ${FONT}`; g.textBaseline = 'middle'; g.textAlign = 'left';
  for (const w of WORDS) {
    if (t < w.a || t >= w.b) continue;
    const pop = clamp((twos(t) - w.a) / .17), k = w.a === 0 ? 1 : .86 + .14 * pop;   // placed like a piece, on twos
    const tw = g.measureText(w.text).width, bw = tw + 150, x0 = cx - bw / 2;
    g.save(); g.translate(cx, cy); g.scale(k, k); g.translate(-cx, -cy);
    g.fillStyle = 'rgba(18,20,26,.62)'; g.beginPath(); g.roundRect(x0, cy - h / 2, bw, h, h / 2); g.fill();
    // a small 2×1 brick in this step's colour
    const bx = x0 + 34, by = cy - 8;
    g.fillStyle = w.col; g.beginPath(); g.roundRect(bx, by, 44, 26, 4); g.fill();
    g.beginPath(); g.roundRect(bx + 5, by - 7, 13, 8, 2); g.roundRect(bx + 26, by - 7, 13, 8, 2); g.fill();
    g.fillStyle = '#fff'; g.fillText(w.text, x0 + 104, cy + 2);
    g.restore();
    if (pop >= 1 || w.a === 0) read(w.id, w.text, x0 + 104, cy - 28, tw, 56);
  }
}

defineFlow({
  dur: 4,
  fonts: ['700 50px "Noto Sans KR"'],
  setup() { build(); },
  draw(g, t, read) {
    const ts = twos(t);
    for (const p of parts) flyIn(p.m, ts, p);
    act(ts);
    const on = ts >= LIT ? 1 : 0, flick = on * (ts < LIT + .17 ? .6 : 1);
    lampMat.emissiveIntensity = 1.5 * flick; glow.intensity = 14 * flick;

    // the camera moves on ones: low among the parts, then up and back as the tower grows, a knock when the last piece lands
    const u = eio(clamp(t / 3.5)), top = lerp(1.6, 7.2, ss(clamp(t / 2.9)));
    const [sx, sy] = shake(t, parts[6].land, .12);
    const cam = stage.camera;
    cam.position.set(lerp(-5, 3.5, u) + sx, lerp(3.4, 6.4, u) + sy, lerp(21, 25, u));
    const look = V(lerp(1.2, 1.0, u), lerp(3.5, 4.9, u), 0);
    cam.lookAt(look);
    stage.key.target.position.set(0, 0, 0);
    let piece = parts[0]; for (const p of parts) if (ts >= p.land - .45) piece = p;   // focus rides the piece in the air, then rests on the tower
    const focus = cam.position.distanceTo(ts < piece.land ? piece.m.position : V(TX, top, TZ));
    stage.shoot(g, { focus, aper: lerp(460, 380, u), maxCoc: 14 });
    pill(g, read, t);
  },
});
