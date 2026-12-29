/*
  PATTERNS
  Drawn live in two colors, so people can recolor them.
  Each one gets a canvas already filled with the background color, the
  pattern color, the background color and the photo slots.
  To add one: write a function here, then use its name in config/frames.js.
  Keep it the same on the left and right edges. 600 divides by 50, 60 and 75.
*/
import { curve, ellipse, rng, roundRect, toPath, wobble } from "./ink.js";

const W = 600, H = 1800;
/* Rounded box. Browsers from before 2023 may not have it, so they get square corners. */
export const box = (g, x, y, w, h, r) => (g.roundRect && r ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h));
const shape = (pts, amp, seed) => new Path2D(toPath(wobble(pts, amp, seed, 30)));
const three = (pts, amp = 1.1) => [3, 8, 14].map((n) => shape(pts, amp, n)); // three hand-cut versions, so no two neighbors match
/* Puts little drawings in rows, every other row shifted half a step */
function rows(g, sx, sy, draw) {
  const r = rng(5);
  for (let j = 0, y = 0; y <= H + sy; y += sy, j++) for (let i = 0, x = j % 2 ? sx / 2 : 0; x <= W; x += sx, i++) {
    g.save(); g.translate(x, y); draw(i + j * 2, r, j); g.restore();
  }
}
const star = (R, q) => { const p = Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * 6.2832 - 1.5708, d = i % 2 ? q : R; return [Math.cos(a) * d, Math.sin(a) * d]; }); return p.flatMap((a, i) => { const b = p[(i + 1) % 10]; return [0, 1, 2, 3].map((k) => [a[0] + ((b[0] - a[0]) * k) / 4, a[1] + ((b[1] - a[1]) * k) / 4]); }); };
let kit; // made once, on first use
const motifs = () => (kit = kit || {
  heart: three(curve([[0, 21], [-20, 2], [-20, -13], [-10, -18], [0, -9], [10, -18], [20, -13], [20, 2]], true, 8)),
  star: three(star(20, 9.5), 0.7),
  wing: [1, -1].map((m) => three(curve([[0, 0], [m * 13, -15], [m * 31, -18], [m * 33, 9], [m * 16, 11]], true, 8), 0.8)),
  tail: [1, -1].map((m) => three(curve([[0, 2], [m * 11, 17], [m * 17, 34], [m * 8, 30], [m * 2, 33]], true, 6), 0.6)),
  cherry: three(ellipse(0, 0, 13, 12.5, 0, 26), 0.9),
  leaf: three(curve([[2, -25], [12, -33], [26, -28], [15, -20]], true, 6), 0.5),
});

/* crayon strokes across the whole strip, or one box of it */
function scribble(g, { x = 0, y = 0, w = W, h = H, gap = 20, turn = -28, line = 12, alpha = 0.5, seed = 3 }) {
  const r = rng(seed), R = Math.hypot(w, h) / 2 + 10;
  g.save();
  g.beginPath(); g.rect(x, y, w, h); g.clip();
  g.translate(x + w / 2, y + h / 2); g.rotate((turn * Math.PI) / 180);
  g.globalAlpha = alpha; g.lineWidth = line; g.lineCap = "round";
  g.beginPath();
  for (let t = -R; t < R; t += gap * (0.75 + r() * 0.5)) { g.moveTo(-R + r() * 10, t); g.quadraticCurveTo(0, t + (r() - 0.5) * gap * 0.8, R - r() * 10, t + (r() - 0.5) * gap * 0.6); }
  g.stroke();
  g.restore();
}
function bars(g, size) {
  g.globalAlpha = 0.5;
  for (let x = size / 2; x < W; x += size * 2) g.fillRect(x, 0, size, H);
  for (let y = size / 2; y < H; y += size * 2) g.fillRect(0, y, W, size);
  g.globalAlpha = 1;
}

const PATTERNS = {
  plain: () => {},
  gingham: (g) => bars(g, 30),
  checks: (g) => { for (let y = 0; y < H; y += 50) for (let x = (y / 50) % 2 ? 50 : 0; x < W; x += 100) g.fillRect(x, y, 50, 50); },
  stripes: (g) => { for (let x = 15; x < W; x += 60) g.fillRect(x, 0, 30, H); },
  dots: (g) => rows(g, 60, 46, () => { g.beginPath(); g.arc(0, 0, 12.5, 0, 7); g.fill(); }),
  waves: (g) => {
    g.lineWidth = 25;
    for (let y = -25; y < H + 50; y += 50) { g.beginPath(); for (let x = -5; x <= W + 5; x += 5) g.lineTo(x, y + Math.cos((x / 100) * 6.2832) * 13); g.stroke(); }
  },
  hearts: (g) => { const m = motifs(); rows(g, 75, 56, (n, r) => { g.rotate((r() - 0.5) * 0.4); g.fill(m.heart[n % 3]); }); },
  stars: (g) => { const m = motifs(); g.lineJoin = "round"; g.lineWidth = 5; rows(g, 75, 58, (n, r, j) => { g.rotate((r() - 0.5) * 0.7); const k = j % 2 ? 0.62 : 1.08; g.scale(k, k); g.fill(m.star[n % 3]); g.stroke(m.star[n % 3]); }); },
  bows: (g, ink, back) => {
    const m = motifs();
    rows(g, 100, 80, (n, r) => {
      g.rotate((r() - 0.5) * 0.24); g.translate(0, -6);
      for (const k of [0, 1]) { g.fill(m.tail[k][n % 3]); g.fill(m.wing[k][n % 3]); }
      g.strokeStyle = back; g.lineWidth = 2.6; g.lineCap = "round";
      g.beginPath(); for (const q of [-1, 1]) { g.moveTo(q * 9, -4); g.lineTo(q * 19, -8); g.moveTo(q * 9, 1); g.lineTo(q * 20, 2); } g.stroke();
      g.beginPath(); g.ellipse(0, 0, 6.5, 8, 0, 0, 7); g.fill(); g.stroke();
    });
  },
  cherries: (g, ink, back) => {
    const m = motifs();
    rows(g, 100, 78, (n, r) => {
      g.rotate((r() - 0.5) * 0.4); g.translate(0, 2); if (n % 2) g.scale(-1, 1);
      g.lineWidth = 3.4; g.lineCap = "round";
      g.beginPath(); g.moveTo(-13, 10); g.quadraticCurveTo(-9, -12, 3, -25); g.moveTo(15, 14); g.quadraticCurveTo(14, -8, 3, -25); g.stroke();
      g.fill(m.leaf[n % 3]);
      for (const [x, y] of [[-14, 14], [16, 18]]) { g.save(); g.translate(x, y); g.fill(m.cherry[n % 3]); g.strokeStyle = back; g.lineWidth = 2.6; g.beginPath(); g.arc(0, 0, 7.5, 3.4, 4.3); g.stroke(); g.restore(); }
    });
  },
  cow: (g) => {
    const r = rng(21);
    for (let j = 0, y = 20; y < H + 60; y += 92, j++) for (let x = j % 2 ? 10 : 72; x < W + 60; x += 124) {
      const R = 24 + r() * 24, a = r() * 6, n = 7, q = 0.75 + r() * 0.6;
      g.fill(new Path2D(toPath(curve(Array.from({ length: n }, (_, i) => { const t = a + (i / n) * 6.2832, d = R * (0.72 + r() * 0.56); return [x + (r() - 0.5) * 18 + Math.cos(t) * d * q, y + Math.sin(t) * d]; }), true, 8))));
    }
  },
  /* behind the doodles */
  crayon: (g) => scribble(g, {}),
  pen: (g) => { for (let j = 0; j < 9; j++) { const x = j % 2 ? 0 : 300; scribble(g, { x, y: j * 200, w: 300, h: 200, gap: 7, turn: 58, line: 5.4, alpha: 1, seed: j + 2 }); scribble(g, { x, y: j * 200, w: 300, h: 200, gap: 14, turn: 74, line: 4, alpha: 1, seed: j + 30 }); } },
  picnic: (g, ink, back, slots) => { bars(g, 30); g.fillStyle = back; slots.forEach((q, i) => g.fill(shape(roundRect(q.x - 17, q.y - 16, q.w + 34, q.h + 32, 16), 2.4, 20 + i))); },
  night: (g) => { const m = motifs(), r = rng(11); g.lineJoin = "round"; g.lineWidth = 4; rows(g, 100, 62, (n) => { g.translate((r() - 0.5) * 40, (r() - 0.5) * 30); const k = r(); if (k < 0.3) { g.rotate(r()); g.scale(0.42, 0.42); g.fill(m.star[n % 3]); g.stroke(m.star[n % 3]); } else { g.beginPath(); g.arc(0, 0, 2 + k * 2.6, 0, 7); g.fill(); } }); },
  film: (g) => { for (let y = 14; y < H; y += 60) for (const x of [11, 563]) { g.beginPath(); box(g, x, y, 26, 32, 6); g.fill(); } },
};

export function drawPattern(g, name, [back, ink], slots) {
  g.save();
  g.fillStyle = back; g.fillRect(0, 0, W, H);
  g.fillStyle = g.strokeStyle = ink;
  PATTERNS[name](g, ink, back, slots);
  g.restore();
}
