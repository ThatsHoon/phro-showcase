import { defineFlow, W, H } from '/core/flow.js';
import { seg, ss, track, monotone } from '/core/lib.js';
import { plan, wx, wz, buildWorld, sheet } from '/themes/backrooms/world.js';
import { notice } from '/themes/backrooms/tex.js';
import { camcorder, pillar, handheld, flicker, darkMem, hunt, tape, caption, CAPTION } from '/themes/backrooms/engine.js';

// One job, one turn. The operator walks up to a work order taped to the corridor wall: one line ticked (받기).
// The lights flicker, the tape tears, and the picture comes back in the identical framing: every line is ticked and
// stamped, the clock has jumped three hours and the battery is down to one bar. The work (처리) happened inside the cut.
// Move: tape tracking damage (STYLE.md §8). Camera: walking POV that turns and crouches to the page, then holds.
const DUR = 4, FLICK = 1.72, TEAR = [1.95, 2.45], AFTER = TEAR[0] + .25;

// The floor: one corridor running north (−z), partitions and pillars filled in from a seed around it.
const AW = -1.6, AE = 1.8;
[[3.2, -6.2], [-8.6, -16], [-18.4, -30], [-32, -60]].forEach(([a, b]) => wz(AW, a, b));
[[3.2, -1.6], [-4.0, -12], [-14.4, -26], [-28.8, -60]].forEach(([a, b]) => wz(AE, a, b));
wx(3.2, AW, AE);
plan({
  keep: [[AW - .3, -62, AE + .3, 3.5]],
  fill: { i: [-9, 9], j: [-26, 2] },
  pillars: { at: [[-.85, -4.6]] },   // the form is taped to a pillar standing in the corridor, so the corridor recedes beside it
  lights: { x: [-22, 22], z: [-64, 6], kind: (L) => (Math.abs(L.x - .1) < .5 && L.z > -30 ? 'ok' : undefined) },
});
const NOTE = { x: -.85, z: -4.6 + .24 + .002, y: 1.45 };

// Camera: walk in, turn to the wall and crouch so the lens is parallel to the page (pitching down would slant the words).
const POS = track([[0, [.15, 1.58, -.9]], [.6, [-.1, 1.55, -1.9]], [1.6, [-.55, 1.42, -3.05]], [DUR, [-.55, 1.42, -3.05]]]);
const YAW = monotone([[0, -.06], [.6, .0], [1.6, .13], [DUR, .13]]);
const FOV = monotone([[0, 52], [2.6, 52], [3.45, 40], [DUR, 40]]);
const WALK = (t) => 1 - ss(seg(t, 1.1, 1.6));
const DIST = (t) => 2.3 * ss(seg(t, 0, 1.6));   // metres walked, for the gait phase
const light = (t) => flicker(t, [FLICK]);

// The form, before and after the cut. Row ticks and the stamp are drawn on the paper; they are picture, not captions.
const ROWS = ['받기 — 서류 접수', '처리 — 검토 후 기록', '결과 — 회신 발송'];
function form(done) {
  return notice({
    head: ['NIGHT DESK', 'FORM WO-03 (REV. 2)'], title: ['작업 지시서'], sub: '접수 번호 0417', items: ROWS,
    footer: ['처리가 끝나면 도장을 찍으십시오.', '— 관리부'], age: .7, seed: 9,
    after(x, w) {
      ROWS.forEach((_, i) => {
        const bx = w - 150, by = 470 + i * 86;
        x.strokeStyle = '#1d1b17'; x.lineWidth = 5; x.strokeRect(bx, by, 52, 52);
        if (i < done) { x.lineWidth = 9; x.beginPath(); x.moveTo(bx + 8, by + 26); x.lineTo(bx + 22, by + 44); x.lineTo(bx + 50, by - 6); x.stroke(); }
      });
      if (done < 3) return;
      x.save(); x.translate(w * .6, 930); x.rotate(-.16); x.globalAlpha = .86;   // the stamp, in the film's one saturated colour
      x.strokeStyle = '#c8241a'; x.fillStyle = '#c8241a'; x.lineWidth = 12; x.strokeRect(-230, -118, 460, 236); x.lineWidth = 4; x.strokeRect(-212, -100, 424, 200);
      x.font = "900 128px 'Noto Sans KR'"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('완료', 0, -14);
      x.font = "700 34px 'Liberation Sans'"; x.fillText('AM 02:58', 0, 72);
      x.restore();
    },
  });
}

defineFlow({
  dur: DUR,
  fonts: [`700 42px ${CAPTION}`, "700 30px 'Liberation Sans Narrow'", "400 30px 'Liberation Sans'", "600 30px 'Liberation Sans'", "700 30px 'Liberation Sans'", "700 30px 'Noto Sans KR'", "900 30px 'Noto Sans KR'"],
  setup() {
    const cam = camcorder();
    buildWorld(cam.scene);
    const page = sheet(cam.scene, form(1), { at: [NOTE.x, NOTE.z], ry: 0, y: NOTE.y, tilt: .012 });
    return { cam, page, maps: [form(1), form(3)] };
  },
  draw(g, t, read, { cam, page, maps }) {
    const after = t >= AFTER;
    page.face.material.uniforms.map.value = maps[after ? 1 : 0];
    const [x, y, z] = POS(t);
    const pose = handheld(t, { x, y, z, yaw: YAW(t), pitch: -.02 }, { walk: WALK(t), dist: DIST(t), fear: .2 + .4 * seg(t, 1.4, 1.9), hold: 1 });
    const d = Math.hypot(pose.x - NOTE.x, pose.z - NOTE.z);
    // autofocus: hunts and locks on the page as the turn ends; after the cut it slips and locks again
    const focus = after ? hunt(t, 2.55, 3.35, d, d) : hunt(t, .9, 1.65, 4, d);
    const pic = cam.shot({
      t, pose, fov: FOV(t), focus, aper: 3, fear: .3,
      light: light(t), dark: darkMem(t, light),
      extra: (L) => (after && L.i === 0 && L.j === -5 ? 0 : 1),   // the tube over the corridor ahead has died in the missing hours
      tape: tape(t, { rollIn: -.15, tear: TEAR }),
      tint: [1 - .05 * ss(seg(t, 0, .8)), 1, .99 + .05 * (1 - ss(seg(t, 0, .8)))],
      osd: { rec: true, clock: after ? 'AM  2:58' : 'PM 11:58', date: 'NOV.14.1997', bat: after ? 1 : 3, batBlink: after },
    });
    const box = pillar(g, pic, W, H);
    // captions: the TV decodes them, so they hold through the tear
    if (t < 2.35) caption(g, read, 'in', ['[PA] 서류 한 장 받기'], box);
    else caption(g, read, 'out', ['[PA] 처리 끝. 결과 확인.'], box);
  },
});
