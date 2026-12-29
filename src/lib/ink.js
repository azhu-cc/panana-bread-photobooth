/*
  INK
  Turns clean shapes into wobbly, hand-inked ones. The app uses it for boxes
  and buttons, and art/make-art.mjs uses it for the drawings.
  A shape is a list of [x, y] points.
*/
export function rng(seed) {
  let a = (seed * 2654435761) >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/* Smooth 1D noise, -1..1 */
function noise(seed) {
  const r = rng(seed), v = Array.from({ length: 256 }, () => r() * 2 - 1);
  return (t) => {
    const i = Math.floor(t), f = t - i, s = f * f * (3 - 2 * f);
    return v[i & 255] * (1 - s) + v[(i + 1) & 255] * s;
  };
}
export const ellipse = (cx, cy, rx, ry = rx, rot = 0, n = 48) =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2, x = Math.cos(a) * rx, y = Math.sin(a) * ry, c = Math.cos(rot), s = Math.sin(rot);
    return [cx + x * c - y * s, cy + x * s + y * c];
  });
export function roundRect(x, y, w, h, r = 12, step = 14) {
  r = Math.min(r, w / 2, h / 2);
  const p = [];
  const line = (x1, y1, x2, y2) => {
    const n = Math.max(1, Math.round(Math.hypot(x2 - x1, y2 - y1) / step));
    for (let i = 0; i < n; i++) p.push([x1 + ((x2 - x1) * i) / n, y1 + ((y2 - y1) * i) / n]);
  };
  const arc = (cx, cy, a) => {
    for (let i = 0; i < 6; i++) { const t = a + (i / 6) * (Math.PI / 2); p.push([cx + Math.cos(t) * r, cy + Math.sin(t) * r]); }
  };
  line(x + r, y, x + w - r, y); arc(x + w - r, y + r, -Math.PI / 2);
  line(x + w, y + r, x + w, y + h - r); arc(x + w - r, y + h - r, 0);
  line(x + w - r, y + h, x + r, y + h); arc(x + r, y + h - r, Math.PI / 2);
  line(x, y + h - r, x, y + r); arc(x + r, y + r, Math.PI);
  return p;
}
/* A smooth line through a few points */
export function curve(pts, closed = false, k = 10) {
  const n = pts.length, out = [], at = (i) => (closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let j = 0; j < k; j++) {
      const t = j / k, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map((m) => 0.5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t2 + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t3)));
    }
  }
  if (!closed) out.push(pts[n - 1]);
  return out;
}
const lengths = (p) => { let s = 0; return p.map((q, i) => (s += i ? Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0)); };
/* Pushes points around a little, like an unsteady hand */
export function wobble(p, amp = 2, seed = 1, wave = 46) {
  const nx = noise(seed), ny = noise(seed + 99), L = lengths(p), T = L[L.length - 1] || 1;
  return p.map(([x, y], i) => {
    const t = L[i] / wave, e = Math.min(1, (T - L[i]) / (wave * 0.6)); // ease back so closed shapes meet
    return [x + nx(t) * amp * e, y + ny(t) * amp * e];
  });
}
export const toPath = (p, closed = true) => "M" + p.map(([x, y]) => x.toFixed(1) + " " + y.toFixed(1)).join("L") + (closed ? "Z" : "");
/* An outline whose thickness changes as it goes. Returns an SVG path to fill. */
export function inkPath(p, { w = 4, closed = true, seed = 1, vary = 0.38, taper = !closed } = {}) {
  const n = p.length, f = noise(seed + 7), L = lengths(p), T = L[n - 1] || 1, a = [], b = [];
  for (let i = 0; i < n; i++) {
    const q = closed ? p[(i - 1 + n) % n] : p[Math.max(0, i - 1)], r = closed ? p[(i + 1) % n] : p[Math.min(n - 1, i + 1)];
    const dx = r[0] - q[0], dy = r[1] - q[1], d = Math.hypot(dx, dy) || 1;
    let k = (w / 2) * (1 + vary * f(L[i] / 38));
    if (taper) k *= Math.min(1, 0.32 + Math.min(L[i], T - L[i]) / (w * 3.2));
    a.push([p[i][0] - (dy / d) * k, p[i][1] + (dx / d) * k]);
    b.push([p[i][0] + (dy / d) * k, p[i][1] - (dx / d) * k]);
  }
  return closed ? toPath(a) + toPath(b.reverse()) : toPath(a.concat(b.reverse()));
}
