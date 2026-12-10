// Adapted from Lemo-Opuscar styles/flow-field/demo (MIT): field.js.
// The demo's field was one typhoon read from a best track over ETOPO1 terrain. What is kept here is the model, cut
// into parts a flow composes: a steady stream, a Holland (1980) vortex with inflow, and ground that turns the flow
// aside. The track, the Mercator conversion and the terrain files are not here.
//
// A field is field(x, y) -> [u, v, speed] in world units (the same array every call). Parts read their numbers from
// plain objects, so a flow changes a field over time by changing those numbers from t before it draws.
import { slopeAt } from './chart.js';

const OUT = [0, 0, 0];

/** compose(part, ...): parts are applied in order; each takes (x, y, acc) and changes acc[0], acc[1]. */
export function compose(...parts) {
  return (x, y) => { OUT[0] = 0; OUT[1] = 0; for (const p of parts) p(x, y, OUT); OUT[2] = Math.hypot(OUT[0], OUT[1]); return OUT; };
}

/** A steady stream. s: { u, v } */
export const stream = (s) => (x, y, acc) => { acc[0] += s.u; acc[1] += s.v; };

/**
 * A vortex. s: { x, y, vmax, rmax, B (1..2.2, how sharp the wall is), rout (where the circulation ends),
 * inflow (degrees the flow leans inward outside the wall, 20), spin (1 anticlockwise, -1 clockwise) }.
 * V(r) = vmax * sqrt(q * exp(1 - q)), q = (rmax / r)^B: calm at the centre, strongest at rmax.
 */
export const vortex = (s) => (x, y, acc) => {
  const dx = x - s.x, dy = y - s.y, r = Math.sqrt(dx * dx + dy * dy) + 1e-6, q = Math.pow(s.rmax / r, s.B ?? 1.6), ro = r / (s.rout ?? s.rmax * 10);
  const V = s.vmax * Math.sqrt(q * Math.exp(1 - q)) / (1 + ro * ro * ro);
  const rho = r / s.rmax, lean = s.inflow ?? 20, beta = (rho < 1 ? lean / 2 : rho < 1.2 ? lean / 2 + lean * 2.5 * (rho - 1) : lean) * 0.017453;
  const cb = Math.cos(beta), sb = Math.sin(beta), k = s.spin ?? 1;
  acc[0] += V * (cb * -dy / r * k - sb * dx / r); acc[1] += V * (cb * dx / r * k - sb * dy / r);
};

/** A sink (or a source with a negative pull): flow toward a point, strongest at radius r0. s: { x, y, pull, r0 } */
export const sink = (s) => (x, y, acc) => {
  const dx = x - s.x, dy = y - s.y, r = Math.sqrt(dx * dx + dy * dy) + 1e-6, V = s.pull * (r / s.r0) / (1 + (r / s.r0) * (r / s.r0)) * 2;
  acc[0] -= V * dx / r; acc[1] -= V * dy / r;
};

/**
 * Ground acts on the flow, not on the drawing: over land (height > 0) the flow slows by `drag`, and its up-slope
 * part is removed in proportion to the slope (blocked up to 85% at `steep` metres per world unit), so lines go round
 * high ground. grid is a height grid from chart.js. Put it last.
 */
export const ground = (grid, { drag = 0.25, steep = 14 } = {}) => (x, y, acc) => {
  const T = slopeAt(grid, x, y);
  if (T[0] <= 0) return;
  const f = 1 - drag * Math.min(1, T[0] / 40); acc[0] *= f; acc[1] *= f;
  const gr = Math.hypot(T[1], T[2]); if (gr < 1e-6) return;
  const nx = T[1] / gr, ny = T[2] / gr, up = acc[0] * nx + acc[1] * ny;
  if (up > 0) { const k = Math.min(0.85, gr / steep); acc[0] -= nx * up * k; acc[1] -= ny * up * k; }
};
