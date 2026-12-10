import { defineFlow, W, H } from '/core/flow.js';
import { seg, ss, eo, eio, lerp } from '/core/lib.js';
import * as X from '/themes/security-xray/engine.js';

// One job, one turn, told as box, zoom, read: a sealed parcel crosses the scan curtain (grey preview turning into
// material colour column by column), the belt brakes to a stop, the operator drags a box over one dense object and
// zooms into it (the turn: four steel-cased cells inside a light-metal case), then the verdict stamps.
// Every object is built in code at real sizes; this parcel is a stand-in, as a real flow builds what its story holds.
const DUR = 4, STOP = 1.2, MARK = 1.55, ZOOM0 = 1.7, ZOOM1 = 2.4, LABEL = 1.95, VERDICT = 2.7;

// ———— the parcel: cardboard, paper filler, a book, a cable, coins and a power bank (metres) ————
const { THREE, ORG, MET, ALU, PVC, CELL, PCB, V } = X;
const parcel = X.item('parcel');
X.boxShell(.44, .15, .30, .012, .004, ORG, .9, parcel).forEach((m) => m.position.set(0, .075, 0));
const rnd = X.mulberry(3);
for (let i = 0; i < 7; i++) X.X(X.rbox(.07 + rnd() * .05, .05, .06 + rnd() * .05, .02, 4), ORG, .35, parcel, { lump: .8, seed: i * 3.1 }).position.set(-.17 + rnd() * .34, .05, -.11 + rnd() * .22);   // crumpled paper
X.X(X.rbox(.19, .028, .13, .003), ORG, 1.15, parcel, { weave: .3, seed: 2 }).position.set(-.1, .03, -.06);   // a paperback
{ const pts = []; for (let i = 0; i <= 120; i++) { const a = i / 40 * Math.PI * 2, r = .045 * (.9 + .15 * Math.sin(a * .5)); pts.push(V(-.1 + Math.cos(a) * r * 1.25, .02 + Math.sin(i * .37) * .003, .075 + Math.sin(a) * r)); }
  X.tube(pts, .0028, PVC, .9, parcel, 360, false, 8); X.tube(pts, .0008, MET, 1.6, parcel, 360, false, 5); }   // a charging cable
for (const [x, z, r] of [[.15, .1, .012], [.175, .085, .0105], [.16, .115, .0125]]) X.X(new THREE.CylinderGeometry(r, r, .0019, 32), MET, 1.0, parcel).position.set(x, .012, z);   // coins
const bank = new THREE.Group(); bank.position.set(.075, .03, -.045); parcel.add(bank);
X.boxShell(.15, .024, .075, .008, .0012, ALU, 1.3, bank);                                    // light-metal case
for (let i = 0; i < 4; i++) { const c = X.X(new THREE.CylinderGeometry(.0092, .0092, .065, 24), CELL, 1.6, bank); c.geometry.rotateZ(Math.PI / 2); c.position.set(-.025, 0, -.028 + i * .0187); }   // 18650 cells
X.X(X.rbox(.035, .0016, .06, .001), PCB, 1.2, bank).position.set(.045, 0, 0);                // charging board
const BANK = { x: .075, z: -.045, hw: .082, hd: .045 };

const con = X.makeConsole(W, H, { main: [64, 124, 1356, 790], halfW: .5 });
X.ctx.item = null;
const beltX = (t) => (t < STOP ? .58 - .38 * t : X.decel(.58 - .38 * STOP, .38, t - STOP, .4));

defineFlow({
  dur: DUR,
  fonts: ['700 40px "Noto Sans KR"', '500 36px "Noto Sans KR"', '500 20px "DejaVu Sans Mono"'],
  draw(g, t, read) {
    const px = beltX(t); parcel.position.set(px, 0, 0); parcel.updateMatrixWorld(true);
    // the operator's zoom: eased in, then a slow push until the hold
    const zk = eio(seg(t, ZOOM0, ZOOM1)), Z = lerp(1, 2.4, zk) + .12 * ss(seg(t, ZOOM1, 3.5)), bx = px + BANK.x;
    con.zoom(lerp(0, bx + .02, zk), lerp(0, BANK.z, zk), Z);
    const scanning = t < 1.5, a = con.toU(bx - BANK.hw, .05, BANK.z - BANK.hd), b = con.toU(bx + BANK.hw, .05, BANK.z + BANK.hd);
    const hk = seg(t, MARK + .1, MARK + .4);
    con.draw([parcel], { split: scanning ? .8 : 2, belt: (t < STOP ? .38 * t : .38 * STOP + .38 * .2 * ss(seg(t, STOP, STOP + .4))) / (2 * con.HALFW) * Z, hot: hk > 0 ? [a[0], a[1], (b[0] - a[0]) * hk, b[1] - a[1]] : null });

    X.ground(g, W, H);
    con.print(g);
    const clock = X.clockStr(14 * 3600 + 32 * 60 + 7 + t);
    X.chrome(g, con, {
      t, clock, zoom: Z, bag: 412, count: t < 1.45 ? 411 : 412, countFlash: 1 - seg(t, 1.45, 1.75), split: .8, scanning,
      belt: t < STOP ? .2 : .2 * (1 - seg(t, STOP, STOP + .4)), keys: { 'MARK': t > MARK && t < 2.1, 'Z+': t > ZOOM0 && t < ZOOM1 + .1 },
      status: t < 1.5 ? ['SCANNING', X.C.scan, ''] : t < VERDICT ? ['REVIEW', X.C.amber, '1 battery pack'] : ['CLEAR', X.C.green, 'li-ion 4 cells'], warn: t >= 1.5 && t < VERDICT,
    });
    // the operator's marks, clipped to the view
    const [mx, my, mw, mh] = con.MAIN;
    g.save(); g.beginPath(); g.rect(mx, my, mw, mh); g.clip();
    const A = con.toD(bx - BANK.hw, .05, BANK.z - BANK.hd), B = con.toD(bx + BANK.hw, .05, BANK.z + BANK.hd);
    X.markBox(g, A[0], A[1], B[0], B[1], seg(t, MARK, MARK + .3), X.C.amber);
    const LX = A[0], LY = Math.max(A[1] - 84, my + 60);   // the label sits above the operator's box, never on the object
    g.globalAlpha = ss(seg(t, LABEL, LABEL + .25));
    if (g.globalAlpha > 0) X.bi(g, read, 'bank', '보조배터리', 'LI-ION CELLS ×4', LX, LY, 40, 20, X.C.amber, X.C.amber);
    g.globalAlpha = 1;
    X.stamp(g, read, 'verdict', mx + mw - 470, my + mh - 84, true, seg(t, VERDICT, VERDICT + .4), '통과', 'CLEAR · OK TO SHIP', 440);
    g.restore();
    X.logPlate(g, read, 'log', '받기 · 소포 1개 스캔', 'INBOUND · 1 PARCEL', 64, 1000);
    X.glass(g, W, H);
  },
});
