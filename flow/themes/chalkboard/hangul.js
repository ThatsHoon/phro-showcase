// Written for this port (not in the Lemo-Opuscar demo, whose stroke data is Chinese only): Hangul for the chalk engine.
// A syllable is taken apart into its jamo, each jamo is a few centre-line strokes in a unit box, and the boxes are laid
// out by the vowel's shape. The result has the same form as an entry of hz.js ("type x,y x,y …" in a 100 × 100 box,
// strokes in writing order), so `writeChar` and `writeLine` of hand.js write it like any other character.
// Call `addHangul(text)` before writing: it adds every syllable of the text to HZ.
import { HZ } from './hz.js';

const ring = (cx, cy, rx, ry) => ['c', ...Array.from({ length: 15 }, (_, i) => { const a = -Math.PI / 2 - i / 14 * Math.PI * 2; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; })];
const C = {
  ㄱ: [['z', [.08, .14], [.88, .14], [.74, .92]]],
  ㄴ: [['z', [.14, .1], [.14, .86], [.92, .86]]],
  ㄷ: [['h', [.1, .14], [.9, .14]], ['z', [.14, .14], [.14, .86], [.92, .86]]],
  ㄹ: [['z', [.1, .12], [.88, .12], [.88, .48]], ['h', [.88, .48], [.12, .48]], ['z', [.12, .48], [.12, .88], [.92, .88]]],
  ㅁ: [['s', [.14, .12], [.14, .88]], ['z', [.14, .12], [.86, .12], [.86, .88]], ['h', [.14, .88], [.86, .88]]],
  ㅂ: [['s', [.16, .08], [.16, .9]], ['s', [.84, .08], [.84, .9]], ['h', [.16, .48], [.84, .48]], ['h', [.16, .9], [.84, .9]]],
  ㅅ: [['p', [.5, .08], [.42, .5], [.08, .92]], ['d', [.48, .4], [.92, .92]]],
  ㅇ: [ring(.5, .5, .4, .4)],
  ㅈ: [['zp', [.1, .14], [.9, .14], [.1, .92]], ['d', [.5, .5], [.92, .92]]],
  ㅊ: [['h', [.34, .04], [.66, .04]], ['zp', [.1, .28], [.9, .28], [.1, .94]], ['d', [.5, .58], [.92, .94]]],
  ㅋ: [['z', [.08, .14], [.88, .14], [.74, .92]], ['h', [.1, .5], [.8, .5]]],
  ㅌ: [['h', [.1, .12], [.9, .12]], ['h', [.14, .48], [.86, .48]], ['z', [.14, .12], [.14, .88], [.92, .88]]],
  ㅍ: [['h', [.08, .14], [.92, .14]], ['s', [.32, .14], [.32, .86]], ['s', [.68, .14], [.68, .86]], ['h', [.06, .86], [.94, .86]]],
  ㅎ: [['h', [.36, .04], [.64, .04]], ['h', [.1, .27], [.9, .27]], ring(.5, .68, .3, .27)],
};
const V = {   // the upright part of a vowel, in its own box to the right
  ㅏ: [['s', [.4, 0], [.4, 1]], ['h', [.4, .5], [.96, .5]]],
  ㅑ: [['s', [.4, 0], [.4, 1]], ['h', [.4, .36], [.96, .36]], ['h', [.4, .64], [.96, .64]]],
  ㅓ: [['h', [.04, .5], [.62, .5]], ['s', [.62, 0], [.62, 1]]],
  ㅕ: [['h', [.04, .36], [.62, .36]], ['h', [.04, .64], [.62, .64]], ['s', [.62, 0], [.62, 1]]],
  ㅣ: [['s', [.55, 0], [.55, 1]]],
  ㅐ: [['s', [.2, .05], [.2, .95]], ['h', [.2, .5], [.7, .5]], ['s', [.7, 0], [.7, 1]]],
  ㅒ: [['s', [.2, .05], [.2, .95]], ['h', [.2, .36], [.7, .36]], ['h', [.2, .64], [.7, .64]], ['s', [.7, 0], [.7, 1]]],
  ㅔ: [['h', [0, .5], [.35, .5]], ['s', [.35, .05], [.35, .95]], ['s', [.8, 0], [.8, 1]]],
  ㅖ: [['h', [0, .36], [.35, .36]], ['h', [0, .64], [.35, .64]], ['s', [.35, .05], [.35, .95]], ['s', [.8, 0], [.8, 1]]],
};
const Hz = {  // the lying part of a vowel, in its own box under the initial
  ㅗ: [['s', [.5, 0], [.5, .62]], ['h', [.02, .62], [.98, .62]]],
  ㅛ: [['s', [.34, 0], [.34, .62]], ['s', [.66, 0], [.66, .62]], ['h', [.02, .62], [.98, .62]]],
  ㅜ: [['h', [.02, .3], [.98, .3]], ['s', [.5, .3], [.5, 1]]],
  ㅠ: [['h', [.02, .3], [.98, .3]], ['s', [.34, .3], [.34, 1]], ['s', [.66, .3], [.66, 1]]],
  ㅡ: [['h', [.02, .5], [.98, .5]]],
};
const INITIAL = [...'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'];
const FINAL = ['', 'ㄱ', 'ㄱㄱ', 'ㄱㅅ', 'ㄴ', 'ㄴㅈ', 'ㄴㅎ', 'ㄷ', 'ㄹ', 'ㄹㄱ', 'ㄹㅁ', 'ㄹㅂ', 'ㄹㅅ', 'ㄹㅌ', 'ㄹㅍ', 'ㄹㅎ', 'ㅁ', 'ㅂ', 'ㅂㅅ', 'ㅅ', 'ㅅㅅ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
const DOUBLE = { ㄲ: 'ㄱㄱ', ㄸ: 'ㄷㄷ', ㅃ: 'ㅂㅂ', ㅆ: 'ㅅㅅ', ㅉ: 'ㅈㅈ' };
const VOWEL = [['', 'ㅏ'], ['', 'ㅐ'], ['', 'ㅑ'], ['', 'ㅒ'], ['', 'ㅓ'], ['', 'ㅔ'], ['', 'ㅕ'], ['', 'ㅖ'], ['ㅗ', ''], ['ㅗ', 'ㅏ'], ['ㅗ', 'ㅐ'], ['ㅗ', 'ㅣ'], ['ㅛ', ''],
  ['ㅜ', ''], ['ㅜ', 'ㅓ'], ['ㅜ', 'ㅔ'], ['ㅜ', 'ㅣ'], ['ㅠ', ''], ['ㅡ', ''], ['ㅡ', 'ㅣ'], ['', 'ㅣ']];

const put = (strokes, [x0, y0, x1, y1]) => strokes.map(([type, ...pts]) => `${type} ${pts.map(([u, v]) => `${(x0 + u * (x1 - x0)).toFixed(1)},${(y0 + v * (y1 - y0)).toFixed(1)}`).join(' ')}`);
// one or two consonants side by side in a box
function cons(keys, box) {
  const list = [...keys];
  if (list.length === 1) return put(C[list[0]], box);
  const [x0, y0, x1, y1] = box, mid = (x0 + x1) / 2;
  return [...put(C[list[0]], [x0, y0, mid - 1.5, y1]), ...put(C[list[1]], [mid + 1.5, y0, x1, y1])];
}

/** The strokes of one Hangul syllable (U+AC00..U+D7A3), or null for anything else. */
export function hangul(ch) {
  const code = ch.codePointAt(0) - 0xAC00;
  if (code < 0 || code > 11171) return null;
  const ini = INITIAL[Math.floor(code / 588)], [h, v] = VOWEL[Math.floor(code / 28) % 21], fin = FINAL[code % 28];
  const lead = DOUBLE[ini] || ini, f = fin !== '';
  let L;       // boxes: initial, lying vowel, upright vowel, final
  if (!h) L = f ? [[8, 8, 52, 52], null, [54, 4, 96, 58], [18, 64, 90, 94]] : [[8, 16, 52, 84], null, [54, 6, 96, 94], null];
  else if (!v) L = f ? [[20, 6, 80, 34], [6, 36, 94, 60], null, [18, 66, 82, 94]] : [[18, 8, 82, 50], [6, 50, 94, 92], null, null];
  else L = f ? [[8, 6, 56, 34], [6, 36, 62, 60], [60, 4, 96, 60], [18, 66, 90, 94]] : [[8, 8, 56, 50], [6, 50, 62, 88], [60, 6, 96, 94], null];
  return [...cons(lead, L[0]), ...(h ? put(Hz[h], L[1]) : []), ...(v ? put(V[v], L[2]) : []), ...(f ? cons(fin, L[3]) : [])];
}

/** Add every Hangul syllable of `text` to the stroke table, so hand.js can write it. Returns the text. */
export function addHangul(text) {
  for (const ch of text) if (!HZ[ch]) { const s = hangul(ch); if (s) HZ[ch] = s; }
  return text;
}
