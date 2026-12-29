/*
  Draws the doodles for the cute strips, and the stickers, as SVG files in art/svg/.
  Run: node art/make-art.mjs
  The PNGs in public/ were exported from these. The curtain and the fruit
  photos were rendered with art/studio-render.html.
*/
import fs from "node:fs";
import { rng, ellipse, roundRect, curve, wobble, toPath, inkPath } from "../src/lib/ink.js";

const C = { paper: "#ffffff", sage: "#a5d08e", sageD: "#6fa65a", rose: "#f9bcc8", roseD: "#ee8a9d", blue: "#a9d0f5", blueD: "#6fa9e0", amber: "#fbcf4a", amberD: "#e6a920", line: "#141414", white: "#ffffff", red: "#dd2438", dark: "#141414" };
let uid = 0, seed = 1;
const S = () => (seed = (seed * 16807) % 2147483647) % 9973;
const g = (s, t = "") => `<g${t ? ` transform="${t}"` : ""}>${s}</g>`;
const at = (s, x, y, k = 1, r = 0) => g(s, `translate(${x} ${y}) rotate(${r}) scale(${k})`);

/* crayon: colored fill with scribbles on top, a touch off the outline */
function shape(pts, o = {}) {
  const { fill = C.white, w = 5, line = C.line, amp = 1.6, scrib, scribOp = 0.4, ang = -35, gap = 9, off = 1.5, closed = true, shade } = o;
  const p = amp ? wobble(pts, amp, S(), o.wave || 46) : pts, id = "c" + ++uid;
  let s = "";
  if (fill !== "none") {
    s += `<path d="${toPath(p)}" fill="${fill}" transform="translate(${off} ${off})"/>`;
    if (scrib) {
      const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
      const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, R = Math.hypot(x1 - x0, y1 - y0) / 2 + 8, r = rng(S()), z = [];
      for (let y = -R, i = 0; y < R; y += gap * (0.7 + r() * 0.6), i++) { const j = () => (r() - 0.5) * gap * 1.6; z.push(i % 2 ? [R + j(), y + j()] : [-R + j(), y + j()]); }
      s += `<clipPath id="${id}"><path d="${toPath(p)}"/></clipPath><g clip-path="url(#${id})"><path transform="translate(${cx} ${cy}) rotate(${ang})" d="${toPath(z, false)}" fill="none" stroke="${scrib}" stroke-width="${gap * 0.62}" stroke-linejoin="round" opacity="${scribOp}"/>${shade ? shade : ""}</g>`;
    }
  }
  if (w) s += `<path d="${inkPath(p, { w, closed, seed: S() })}" fill="${line}" fill-rule="evenodd"/>`;
  return s;
}
const stroke = (pts, w = 4, color = C.line, amp = 1.2) => `<path d="${inkPath(wobble(curve(pts), amp, S()), { w, closed: false, seed: S() })}" fill="${color}"/>`;
const dot = (x, y, r, c = C.line) => `<path d="${toPath(wobble(ellipse(x, y, r, r * 0.94, 0, 18), r * 0.12, S(), r * 2))}" fill="${c}"/>`;
/* ---------- characters and things ---------- */
/* The cat. mood: smile, wink, oh, sleepy, happy */
function catHead(o = {}) {
  const { col = C.white, sc = "#e8e8e5", patch = C.amber, patchS = C.amberD, mood = "smile", w = 5, soft } = o;
  const head = curve([[-86, 6], [-80, -44], [-76, -96], [-40, -72], [0, -78], [40, -72], [76, -96], [80, -44], [86, 6], [60, 52], [0, 66], [-60, 52]], true);
  const id = "k" + ++uid;
  let s = shape(head, { fill: col, scrib: sc, scribOp: soft ? 0 : 0.5, w: 0, amp: 0 });
  s += `<clipPath id="${id}"><path d="${toPath(head)}"/></clipPath><g clip-path="url(#${id})">${shape(curve([[6, -110], [100, -120], [110, -30], [52, -22], [20, -48]], true), { fill: patch, scrib: patchS, w: 0, gap: 9 })}${soft || ""}</g>`;
  s += shape(curve([[-70, -78], [-64, -50], [-48, -62]], true, 6), { fill: C.rose, w: 0, amp: 0.5 }) + shape(curve([[70, -78], [64, -50], [48, -62]], true, 6), { fill: C.rose, w: 0, amp: 0.5 });
  s += `<path d="${inkPath(wobble(head, 1.6, S()), { w, seed: S() })}" fill="${C.line}" fill-rule="evenodd"/>`;
  const eye = (x) => ({ smile: dot(x, -4, 7.5) + dot(x + 2.4, -7, 2.4, "#fff"), oh: shape(ellipse(x, -6, 13, 14), { fill: "#fff", w: 4 }) + dot(x, -5, 7), sleepy: stroke([[x - 12, -4], [x, 2], [x + 12, -4]], 4.4), happy: stroke([[x - 12, 2], [x, -10], [x + 12, 2]], 4.6), wink: x < 0 ? dot(x, -4, 7.5) + dot(x + 2.4, -7, 2.4, "#fff") : stroke([[x - 12, -1], [x, -7], [x + 12, -1]], 4.6) })[mood];
  s += eye(-34) + eye(34);
  s += `<ellipse cx="-56" cy="20" rx="14" ry="9" fill="${C.roseD}" opacity=".55"/><ellipse cx="56" cy="20" rx="14" ry="9" fill="${C.roseD}" opacity=".55"/>`;
  s += dot(0, 9, 4.6, C.roseD);
  s += mood === "oh" ? shape(ellipse(0, 28, 9, 11), { fill: C.red, w: 3.6 }) : mood === "happy" ? shape(curve([[-16, 17], [0, 21], [16, 17], [8, 38], [-8, 38]], true, 6), { fill: C.red, w: 3.8 }) : stroke([[-13, 18], [-7, 24], [0, 16], [7, 24], [13, 18]], 3.6);
  for (const m of [-1, 1]) s += stroke([[m * 72, 8], [m * 104, 2]], 2.8) + stroke([[m * 72, 18], [m * 102, 22]], 2.8);
  return s;
}
const star = (R = 50, r = 24, n = 5) => { const p = []; for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * 6.283 - 1.571, q = i % 2 ? r : R; p.push([Math.cos(a) * q, Math.sin(a) * q]); } const o = []; p.forEach((a, i) => { const b = p[(i + 1) % p.length]; for (let j = 0; j < 5; j++) o.push([a[0] + ((b[0] - a[0]) * j) / 5, a[1] + ((b[1] - a[1]) * j) / 5]); }); return o; };
const T = {
  star: () => shape(star(56, 27), { fill: "#ffdb63", scrib: C.amber, gap: 9, w: 5.5, scribOp: 0.8 }),
  sparkle: () => shape(curve([[0, -56], [9, -10], [48, 0], [9, 10], [0, 56], [-9, 10], [-48, 0], [-9, -10]], true, 7), { fill: C.white, w: 5 }) + at(shape(curve([[0, -20], [4, -4], [18, 0], [4, 4], [0, 20], [-4, 4], [-18, 0], [-4, -4]], true, 5), { fill: C.white, w: 3.6 }), 46, -44),
  heart: () => shape(curve([[0, 48], [-46, 6], [-46, -30], [-22, -42], [0, -22], [22, -42], [46, -30], [46, 6]], true), { fill: "#f2566a", scrib: C.red, gap: 9, w: 5.5, scribOp: 0.6 }) + stroke([[-32, -16], [-27, -27], [-17, -30]], 4, "#fff"),
  bow: () => { const q = (m) => shape(curve([[0, 0], [m * 34, -34], [m * 72, -36], [m * 74, 20], [m * 40, 26]], true), { fill: C.rose, scrib: C.red, gap: 15, ang: 0, scribOp: 0.4, w: 5 }) + shape(curve([[0, 4], [m * 26, 40], [m * 34, 78], [m * 14, 66], [m * 2, 76]], true, 6), { fill: C.rose, scrib: C.red, gap: 14, ang: 20, scribOp: 0.4, w: 5 }) + stroke([[m * 14, -4], [m * 34, -12]], 3) + stroke([[m * 14, 5], [m * 34, 10]], 3); return q(-1) + q(1) + shape(ellipse(0, 2, 15, 17), { fill: C.roseD, scrib: C.red, w: 5 }); },
  strawberry: () => shape(curve([[0, 64], [-42, 18], [-46, -20], [-18, -34], [18, -34], [46, -20], [42, 18]], true), { fill: "#ee4b55", scrib: C.red, gap: 9, w: 5.5, scribOp: 0.7 }) + [[-22, -8], [6, -12], [28, 0], [-8, 14], [16, 24], [-24, 20], [2, 42]].map(([x, y]) => shape(ellipse(x, y, 3, 5, 0, 10), { fill: "#ffe9a8", w: 0, amp: 0.4 })).join("") + shape(curve([[0, -26], [-16, -20], [-38, -30], [-20, -44], [-8, -58], [2, -44], [16, -58], [22, -42], [40, -30], [16, -20]], true, 6), { fill: C.sage, scrib: C.sageD, w: 4.6 }),
  tomato: () => shape(curve([[0, -30], [40, -36], [58, 0], [38, 42], [0, 50], [-38, 42], [-58, 0], [-40, -36]], true), { fill: "#ee4b55", scrib: C.red, gap: 9, w: 5.5, scribOp: 0.75 }) + shape(star(30, 9, 5).map(([x, y]) => [x, y * 0.6 - 32]), { fill: C.sage, scrib: C.sageD, w: 4 }) + dot(-16, 6, 4.4) + dot(16, 6, 4.4) + stroke([[-7, 15], [0, 20], [7, 15]], 3.6),
  cat: () => catHead({ mood: "smile", w: 6 }),
  "cat-happy": () => catHead({ mood: "happy", w: 6, patch: "#2b2b2b", patchS: C.dark }),
  dino: () => { const body = curve([[-20, -92], [20, -104], [52, -86], [54, -58], [22, -46], [18, -20], [40, 8], [44, 50], [28, 84], [-22, 86], [-44, 62], [-84, 74], [-104, 52], [-70, 44], [-52, 8], [-40, -40]], true); let s = ""; for (const [x, y, r] of [[-30, -88, -40], [-48, -52, -62], [-58, -14, -70], [-72, 26, -60]]) s += at(shape([[-13, 6], [-6, -9], [0, -22], [7, -8], [13, 6]], { fill: C.amber, scrib: C.amberD, w: 4.4, amp: 0.8 }), x, y, 1, r); s += shape(body, { fill: "#a9d0f5", scrib: "#6fa9e0", gap: 10, scribOp: 0.75, w: 6 }); s += shape(curve([[14, -10], [32, 14], [34, 52], [18, 78], [2, 50], [2, 14]], true), { fill: "#fff1c9", scrib: C.amber, scribOp: 0.35, w: 0 }); s += dot(20, -80, 5.6) + dot(22, -82, 1.8, "#fff") + stroke([[30, -60], [40, -58], [48, -64]], 3.6) + `<ellipse cx="6" cy="-66" rx="9" ry="6" fill="${C.roseD}" opacity=".6"/>`; s += shape(curve([[14, -8], [36, -4], [50, -14], [56, -4], [40, 10], [16, 10]], true, 6), { fill: '#a9d0f5', scrib: '#6fa9e0', gap: 7, w: 4.4, amp: 0.8 }); s += shape(ellipse(-16, 88, 17, 9), { fill: "#a9d0f5", w: 5 }) + shape(ellipse(22, 88, 17, 9), { fill: "#a9d0f5", w: 5 }); return s; },
  bunny: () => shape(curve([[-30, -28], [-44, -84], [-26, -108], [-10, -84], [-8, -34]], true), { fill: C.white, scrib: "#e8e8e5", w: 5.5 }) + shape(curve([[30, -28], [50, -78], [36, -106], [16, -84], [8, -34]], true), { fill: C.white, scrib: "#e8e8e5", w: 5.5 }) + stroke([[-27, -46], [-28, -82]], 6, C.rose) + stroke([[27, -46], [32, -82]], 6, C.rose) + shape(curve([[-56, 8], [-40, -34], [0, -42], [40, -34], [56, 8], [36, 46], [0, 52], [-36, 46]], true), { fill: C.white, scrib: "#e8e8e5", w: 5.5 }) + dot(-22, -2, 5.6) + dot(22, -2, 5.6) + dot(0, 9, 4, C.roseD) + stroke([[-10, 17], [-5, 22], [0, 16], [5, 22], [10, 17]], 3.2) + `<ellipse cx="-36" cy="16" rx="10" ry="7" fill="${C.roseD}" opacity=".5"/><ellipse cx="36" cy="16" rx="10" ry="7" fill="${C.roseD}" opacity=".5"/>`,
  cloud: () => shape(curve([[-70, 28], [-84, 0], [-58, -22], [-36, -22], [-20, -48], [18, -50], [36, -26], [64, -26], [82, 2], [68, 28], [0, 32]], true), { fill: C.white, scrib: "#cfe1f2", gap: 11, w: 5.5, scribOp: 0.8 }) + stroke([[-34, 4], [-24, -6], [-12, 0]], 3.6) + stroke([[20, 0], [30, -10], [44, -4]], 3.6),
  sun: () => { let s = ""; for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283; s += stroke([[Math.cos(a) * 50, Math.sin(a) * 50], [Math.cos(a) * (68 + (i % 2) * 8), Math.sin(a) * (68 + (i % 2) * 8)]], 6.5, C.amberD); } return s + shape(ellipse(0, 0, 39, 38), { fill: "#ffdb63", scrib: C.amber, gap: 9, scribOp: 0.8, w: 5.5 }) + stroke([[-18, -4], [-12, -9], [-6, -4]], 3.8) + stroke([[6, -4], [12, -9], [18, -4]], 3.8) + stroke([[-9, 9], [0, 15], [9, 9]], 3.8); },
  mushroom: () => shape(curve([[-20, 0], [-24, 48], [0, 58], [24, 48], [20, 0]], true), { fill: C.paper, scrib: "#e4e4e1", w: 5.5 }) + shape(curve([[-66, 6], [-54, -38], [0, -60], [54, -38], [66, 6], [0, 16]], true), { fill: "#ee4b55", scrib: C.red, gap: 9, w: 5.5, scribOp: 0.7 }) + [[-30, -16, 9], [4, -36, 10], [34, -12, 8], [2, -4, 6]].map(([x, y, r]) => shape(ellipse(x, y, r, r * 0.85, 0, 20), { fill: C.white, w: 3 })).join("") + dot(-8, 28, 3.4) + dot(8, 28, 3.4) + stroke([[-4, 36], [0, 39], [4, 36]], 2.6),
  butterfly: () => { const q = (m) => shape(curve([[0, -4], [m * 26, -50], [m * 66, -52], [m * 62, -10], [m * 20, 4]], true), { fill: C.blue, scrib: C.blueD, gap: 8, w: 5 }) + shape(curve([[0, 4], [m * 38, 6], [m * 50, 34], [m * 24, 48], [m * 6, 26]], true), { fill: "#ffdb63", scrib: C.amber, gap: 8, w: 5 }) + dot(m * 42, -30, 6, C.white); return q(-1) + q(1) + shape(ellipse(0, 4, 5.5, 26), { fill: C.line, w: 0 }) + stroke([[-2, -20], [-10, -44], [-20, -50]], 3) + stroke([[2, -20], [10, -44], [20, -50]], 3); },
  cake: () => { let s = shape(roundRect(-58, -6, 116, 60, 12), { fill: C.paper, scrib: C.rose, gap: 11, scribOp: 0.55, w: 5.5 }); s += shape(curve([[-60, -8], [-40, 14], [-26, 2], [-8, 18], [8, 2], [28, 18], [42, 4], [60, 8], [58, -20], [0, -30], [-58, -20]], true, 7), { fill: C.white, scrib: "#ececea", w: 5 }); s += shape(roundRect(-6, -66, 12, 38, 3, 6), { fill: C.blue, scrib: C.blueD, ang: 30, gap: 8, w: 4 }); s += shape(curve([[0, -96], [9, -80], [0, -68], [-9, -80]], true, 6), { fill: "#ffdb63", scrib: C.amberD, w: 3.6 }); s += stroke([[-70, 56], [0, 62], [70, 56]], 7); for (const x of [-36, 34]) s += at(T.heart(), x, 34, 0.24); return s; },
  egg: () => shape(curve([[-60, 0], [-52, -38], [-10, -48], [30, -52], [62, -22], [52, 24], [16, 44], [-30, 44]], true), { fill: C.white, scrib: "#ececea", w: 5.5 }) + shape(ellipse(2, -4, 25, 23), { fill: "#ffdb63", scrib: C.amber, gap: 7, w: 4.6 }) + stroke([[-10, -12], [-4, -18]], 4, "#fff") + dot(-6, -4, 2.8) + dot(10, -4, 2.8) + stroke([[-1, 3], [2, 6], [5, 3]], 2.4),
  bubble: () => shape(curve([[-80, -8], [-66, -46], [0, -56], [66, -46], [80, -8], [64, 28], [4, 36], [-16, 60], [-22, 34], [-66, 26]], true), { fill: C.white, w: 5.5 }),
  "cat-ears": () => stroke([[-104, 60], [-84, 0], [0, -34], [84, 0], [104, 60]], 9, C.line, 1) + [-1, 1].map((m) => shape(curve([[m * 38, -26], [m * 74, -96], [m * 96, 6]].map((p) => p), true, 8), { fill: "#2b2b2b", scrib: C.dark, gap: 8, w: 6 }) + shape(curve([[m * 56, -24], [m * 74, -66], [m * 84, -6]], true, 6), { fill: C.rose, scrib: C.roseD, w: 0 })).join("") + at(T.bow(), 0, -36, 0.42),
  glasses: () => [-1, 1].map((m) => at(shape(curve([[0, 48], [-46, 6], [-46, -30], [-22, -42], [0, -22], [22, -42], [46, -30], [46, 6]], true), { fill: "rgba(221,36,56,.5)", w: 8, line: C.red }) + stroke([[-28, -14], [-18, -26]], 5, "#fff"), m * 58, 0)).join("") + stroke([[-14, -10], [0, -17], [14, -10]], 7, C.red),
  cherries: () => stroke([[-24, 16], [-14, -28], [14, -58]], 5, C.sageD) + stroke([[30, 22], [28, -20], [14, -58]], 5, C.sageD) + shape(curve([[14, -58], [32, -66], [54, -52], [36, -44]], true, 6), { fill: C.sage, scrib: C.sageD, gap: 6, w: 4 }) + [[-26, 38], [32, 44]].map(([x, y]) => shape(ellipse(x, y, 25, 24), { fill: "#ee4b55", scrib: C.red, gap: 8, w: 5.5, scribOp: 0.7 }) + stroke([[x - 13, y - 4], [x - 8, y - 12]], 4, "#fff")).join(""),
  "party-hat": () => shape(curve([[0, -62], [16, -24], [34, 20], [48, 50], [0, 62], [-48, 50], [-34, 20], [-16, -24]], true, 7), { fill: C.rose, scrib: C.roseD, gap: 10, w: 5.5 }) + [[-6, -18, 6], [14, 6, 7], [-20, 24, 7], [8, 38, 6], [32, 36, 5]].map(([x, y, r]) => dot(x, y, r, C.amber)).join("") + at(shape(star(20, 10), { fill: C.amber, w: 4 }), 0, -68),
  disco: () => { const R = 46, id = "d" + ++uid; let q = ""; for (let y = -40, j = 0; y <= 40; y += 16, j++) for (let x = -52, i = 0; x <= 48; x += 16, i++) q += `<rect x="${x}" y="${y}" width="16" height="16" fill="${["#dfe3ea", "#b9c1cf", "#ffffff", "#f9bcc8", "#a9d0f5"][(i * 3 + j * 2) % 5]}" stroke="${C.line}" stroke-width="1.6"/>`; return stroke([[0, -42], [0, -78]], 4) + `<clipPath id="${id}"><path d="${toPath(ellipse(0, 4, R, R))}"/></clipPath><g clip-path="url(#${id})">${q}</g>` + shape(ellipse(0, 4, R, R), { fill: "none", w: 5.5 }); },
  tape: (a, b, pat) => { const p = [[-110, -24]]; for (let x = -100; x <= 100; x += 20) p.push([x, -25]); p.push([110, -24]); for (let i = 0; i < 6; i++) p.push([i % 2 ? 110 : 103, -24 + i * 9]); for (let x = 100; x >= -100; x -= 20) p.push([x, 25]); for (let i = 5; i >= 0; i--) p.push([i % 2 ? -103 : -110, -20 + i * 8]); const id = "t" + ++uid; let q = ""; if (pat === "check") { for (let x = -108; x < 110; x += 24) q += `<rect x="${x}" y="-30" width="12" height="60" fill="${b}" opacity=".45"/>`; for (let y = -24; y < 26; y += 24) q += `<rect x="-112" y="${y}" width="224" height="12" fill="${b}" opacity=".45"/>`; } else for (let i = 0; i < 20; i++) q += `<circle cx="${-100 + (i % 10) * 22 + (i > 9 ? 11 : 0)}" cy="${i > 9 ? 11 : -11}" r="5" fill="${b}"/>`; return `<g opacity=".93"><path d="${toPath(p)}" fill="${a}"/><clipPath id="${id}"><path d="${toPath(p)}"/></clipPath><g clip-path="url(#${id})">${q}</g></g>`; },
};
T["tape-green"] = () => T.tape("#cfe8c3", C.sageD, "check");
T["tape-pink"] = () => T.tape("#fbd3db", "#ffffff", "dots");

const out = {};
const svg = (name, w, h, body, box) => (out[name] = { w, h, svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${box || `0 0 ${w} ${h}`}">${body}</svg>` });

/* ---------- the cute strips: only the doodles and the photo outlines ---------- */
/*
  Every one is drawn twice, for 4 photos and for 3: name-4 and name-3.
  No background here. The app draws it live, so people can recolor it, see
  src/lib/patterns.js. No words either. Leave the bottom middle calm: the logo
  goes there.
*/
const ROWS = { 4: [50, 440, 830, 1220].map((y) => ({ x: 50, y, w: 500, h: 375 })), 3: [44, 470, 896].map((y) => ({ x: 50, y, w: 500, h: 375 })) };
const GAPS = { 4: [432, 822, 1212], 3: [445, 871] }; // the middle of each space between photos
function frame(name, n, over, { r = 22, w = 9, line = C.line } = {}) {
  const edges = ROWS[n].map((q, i) => `<path d="${inkPath(wobble(roundRect(q.x, q.y, q.w, q.h, r), 1.8, 40 + i * 7), { w, seed: 60 + i, vary: 0.26 })}" fill="${line}" fill-rule="evenodd"/>`).join("");
  svg(`frames/${name}-${n}`, 600, 1800, edges + over);
}
/* put([[what, x, y, size, turn], ...]) */
const put = (list) => list.map(([t, x, y, k, r = 0]) => at(T[t](), x, y, k, r)).join("");
/* The big scene under three photos sits a little lower than it is drawn below, to leave room between the photos. The corners stay put. */
const low = (y) => y + 50 * Math.min(1, Math.max(0, (1700 - y) / 90));
const putLow = (list) => put(list.map(([t, x, y, ...r]) => [t, x, low(y), ...r]));
const flip = (s) => g(s, "scale(-1 1)");
const moon = () => {
  const id = "m" + ++uid, disc = ellipse(0, 0, 92, 90, 0, 60);
  return shape(disc, { fill: "#ffe48a", scrib: C.amber, gap: 13, scribOp: 0.55, w: 0 }) + `<clipPath id="${id}"><path d="${toPath(disc)}"/></clipPath><g clip-path="url(#${id})">${[[-52, -46, 15], [58, 34, 12], [34, -62, 9], [-30, 62, 10]].map(([x, y, q]) => shape(ellipse(x, y, q, q * 0.9), { fill: "#f8cf5c", w: 0 })).join("")}</g>`
    + shape(disc, { fill: "none", w: 6 }) + stroke([[-40, 0], [-28, 8], [-16, 0]], 5) + stroke([[16, 0], [28, 8], [40, 0]], 5) + stroke([[-8, 20], [0, 26], [8, 20]], 4.6)
    + `<ellipse cx="-50" cy="20" rx="13" ry="9" fill="${C.roseD}" opacity=".6"/><ellipse cx="50" cy="20" rx="13" ry="9" fill="${C.roseD}" opacity=".6"/>`;
};
/* nightcap, sits on the moon */
const cap = () => shape(curve([[-74, 10], [-46, -44], [6, -80], [62, -72], [104, -26], [96, 6], [70, -24], [66, 14], [0, -8]], true, 8), { fill: C.rose, scrib: C.roseD, gap: 12, scribOp: 0.5, w: 5.5 }) + shape(curve([[-84, 20], [-70, 0], [0, -20], [72, 2], [82, 24], [68, 34], [0, 10], [-70, 34]], true, 8), { fill: C.white, w: 5 }) + shape(ellipse(100, 8, 17, 16), { fill: C.white, w: 5 });

for (const n of [4, 3]) {
  const [a, b, c] = GAPS[n], four = n === 4;
  { // dino
    let o = put([["star", 46, 48, 0.86, -12], ["star", 556, 60, 0.42, 10], ["cloud", 516, a - 6, 0.72], ["dino", 72, a - 8, 0.72, 4], ["star", 30, b + 10, 0.6, 14], ["star", 566, b + 8, 0.72, -8]]);
    o += four
      ? put([["cloud", 86, c + 4, 0.74], ["star", 560, c + 24, 0.5, 6], ["star", 40, 1664, 0.44, -10], ["dino", 92, 1716, 0.8, 0]]) + at(flip(T.dino()), 516, 1690, 1.02) + put([["star", 420, 1632, 0.34, 12]])
      : putLow([["cloud", 108, 1318, 1.05], ["star", 230, 1288, 0.5, 10], ["star", 556, 1282, 0.74, 12], ["star", 44, 1424, 0.42, -10]]) + at(flip(T.dino()), 408, low(1468), 1.86) + putLow([["dino", 140, 1556, 1.12, -2], ["cloud", 540, 1690, 0.8], ["star", 54, 1716, 0.58, 8]]);
    frame("dino", n, o);
  }
  { // cats
    const inkCat = (m, x, y, k, r = 0, p = C.dark) => at(catHead({ mood: m, patch: p, patchS: p, sc: C.paper, col: C.paper, w: 7 }), x, y, k, r);
    const paw = (x, y, k, r) => at(shape(curve([[-24, 44], [-26, -8], [0, -30], [26, -8], [24, 44]], true), { fill: C.paper, w: 6 }) + dot(-12, -10, 5) + dot(0, -16, 5) + dot(12, -10, 5) + shape(ellipse(0, 6, 10, 8), { fill: C.line, w: 0 }), x, y, k, r);
    let o = paw(120, a + 12, 0.9, 0) + paw(178, a + 14, 0.8, 8) + paw(470, b + 12, 0.9, -4) + paw(414, b + 14, 0.8, 4) + inkCat("smile", 548, 44, 0.42, 12);
    o += four
      ? paw(130, c + 12, 0.9, 4) + inkCat("happy", 68, 1706, 0.74, -6) + inkCat("sleepy", 534, 1706, 0.74, 6, C.paper)
      : inkCat("happy", 128, low(1338), 1.08, -7) + inkCat("oh", 474, low(1336), 1.08, 7) + inkCat("smile", 300, low(1352), 1.02, 0, C.paper) + inkCat("sleepy", 178, low(1530), 1.3, -4, C.paper) + inkCat("wink", 430, low(1530), 1.3, 5);
    o += put([["sparkle", 30, 30, 0.4, 0], ["sparkle", 572, a - 8, 0.4, 20], ["sparkle", 28, b - 6, 0.4, 40]]);
    frame("cats", n, o, { r: 22, w: 10 });
  }
  { // picnic
    let o = put([["tape-green", 92, 40, 0.72, -24], ["tape-pink", 520, a + 4, 0.72, 20], ["tape-green", 80, b + 4, 0.72, -20], ["strawberry", 552, 60, 0.62, 14], ["egg", 48, a + 14, 0.62, -10], ["bow", 548, b, 0.62, 8]]);
    o += four
      ? put([["tape-pink", 518, c + 4, 0.72, 24], ["tomato", 46, c + 10, 0.6, -8], ["strawberry", 74, 1712, 1, -10], ["cake", 522, 1712, 0.9, 5]])
      : putLow([["strawberry", 104, 1364, 1.36, -14], ["tomato", 506, 1356, 1.2, 10], ["cake", 304, 1468, 2.05, 0], ["cherries", 92, 1552, 1.14, -8], ["egg", 512, 1560, 1.12, 10], ["heart", 214, 1300, 0.5, -14], ["heart", 402, 1290, 0.42, 12], ["bow", 66, 1712, 0.8, -8], ["mushroom", 536, 1714, 0.84, 8]]);
    frame("picnic", n, o, { w: 7 });
  }
  { // snacks
    let o = put([["cherries", 548, 54, 0.62, 10], ["egg", 44, a - 200, 0.56, -12], ["mushroom", 556, a - 6, 0.66, 8], ["tomato", 46, a + 8, 0.58, -8], ["cake", 550, b, 0.62, 6], ["strawberry", 44, b + 10, 0.62, -12]]);
    o += four
      ? put([["cherries", 556, c + 4, 0.56, -8], ["egg", 46, c + 6, 0.56, 10], ["mushroom", 70, 1716, 0.96, -6]]) + at(catHead({ mood: "sleepy", w: 6 }), 512, 1704, 0.82)
      : putLow([["cherries", 92, 1320, 1.1, -12], ["egg", 510, 1312, 0.98, 12], ["star", 300, 1282, 0.4, 4]]) + at(catHead({ mood: "sleepy", w: 6 }), 300, low(1482), 2.02) + putLow([["mushroom", 76, 1636, 1.16, -8], ["strawberry", 528, 1630, 1.16, 12], ["tomato", 60, 1752, 0.62, -6], ["cake", 548, 1746, 0.62, 6]]);
    frame("snacks", n, o);
  }
  { // night
    let o = put([["star", 44, 48, 0.8, -12], ["cloud", 520, 40, 0.66], ["cloud", 78, a, 0.7], ["star", 562, a - 4, 0.6, 12], ["star", 36, b + 6, 0.5, 8]]) + at(moon(), 548, b, 0.46, 12);
    o += four
      ? put([["star", 40, c + 4, 0.46, -10], ["cloud", 530, c + 2, 0.64], ["cloud", 66, 1766, 0.72], ["bunny", 72, 1700, 0.74, -4]]) + at(moon(), 540, 1712, 0.68, 8) + at(cap(), 533, 1668, 0.68, 8)
      : at(moon(), 380, low(1454), 1.64, 6) + at(cap(), 366, low(1332), 1.64, 4) + putLow([["star", 90, 1300, 0.86, -14], ["star", 210, 1282, 0.42, 10], ["star", 44, 1410, 0.4, 6], ["cloud", 170, 1622, 1.5], ["bunny", 160, 1510, 1.32, -4], ["cloud", 500, 1640, 1.24], ["star", 60, 1744, 0.5, -10], ["star", 544, 1748, 0.6, 10]]);
    frame("night", n, o);
  }
}

/* ---------- doodle stickers: crayon, black outline, white cut edge ---------- */
const BOX = { "cat-ears": [240, 220, 0, -14], glasses: [250, 130, 0, 2], "tape-green": [240, 70, 0, 0], "tape-pink": [240, 70, 0, 0], cat: [236, 200, 0, -14], "cat-happy": [236, 200, 0, -14], dino: [190, 230, -24, -6], bunny: [150, 190, 0, -26], bubble: [186, 146, 0, 0], cloud: [200, 116, 0, -8], cake: [170, 184, 0, -16], bow: [176, 150, 0, 18], sparkle: [146, 146, 8, -6], sun: [180, 180, 0, 0], cherries: [130, 160, 6, 0], "party-hat": [130, 180, 0, -14], disco: [120, 150, 0, -12] };
for (const n of ["cat", "cat-happy", "bunny", "dino", "cat-ears", "glasses", "party-hat", "bow", "heart", "star", "sparkle", "disco", "strawberry", "cherries", "tomato", "mushroom", "egg", "cake", "cloud", "sun", "butterfly", "bubble", "tape-pink", "tape-green"]) {
  const [w, h, cx, cy] = BOX[n] || [150, 150, 0, 0], plain = /tape|glasses|bubble/.test(n), W = w + 28, H = h + 28;
  const f = plain ? "" : `<filter id="cut" x="-20%" y="-20%" width="140%" height="140%"><feMorphology in="SourceAlpha" operator="dilate" radius="5"/><feGaussianBlur stdDeviation="1.6"/><feComponentTransfer><feFuncA type="linear" slope="9" intercept="-3.2"/></feComponentTransfer><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 1 0" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`;
  svg("stickers/" + n, W * 2, H * 2, f + `<g${plain ? "" : ' filter="url(#cut)"'}>${T[n]()}</g>`, `${cx - W / 2} ${cy - H / 2} ${W} ${H}`);
}

/* ---------- line stickers: white, tinted in the app ---------- */
{
const line = (pts, o = {}) => `<path fill="#fff" stroke="#fff" stroke-width="${o.closed ? 0 : 1}" stroke-linejoin="round" fill-rule="${o.closed ? "evenodd" : "nonzero"}" d="${inkPath(wobble(o.raw ? pts : curve(pts, o.closed), o.amp ?? 1.1, S(), 60), { w: o.w || 4.6, closed: !!o.closed, seed: S(), vary: 0.24 })}"/>`;
const solid = (pts) => `<path fill="#fff" d="${toPath(wobble(pts, 1, S(), 60))}"/>`;
const poly = (p, n = 7) => p.flatMap((a, i) => { const b = p[(i + 1) % p.length]; return Array.from({ length: n }, (_, j) => [a[0] + ((b[0] - a[0]) * j) / n, a[1] + ((b[1] - a[1]) * j) / n]); });
const star = (R, r) => poly(Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * 6.283 - 1.571, q = i % 2 ? r : R; return [Math.cos(a) * q, Math.sin(a) * q]; }), 5);
const heart = [[0, 48], [-46, 4], [-47, -28], [-24, -41], [0, -20], [24, -41], [47, -28], [46, 4]];
const D = {
  "star-line": [130, 130, line([[-34, 47], [0, -54], [35, 46], [-52, -14], [53, -17], [-36, 48]].reduce((o, p, i, a) => (i ? o.concat(poly([a[i - 1], p], 9).slice(0, 10)) : o), []), { raw: true, amp: 2 })],
  "heart-line": [120, 116, line([[4, 50], [-44, 6], [-47, -28], [-23, -42], [1, -18], [25, -43], [48, -27], [42, 8], [-3, 52]])],
  crown: [160, 110, line(poly([[-66, 40], [-72, -30], [-36, 6], [0, -44], [36, 6], [72, -30], [66, 40]], 8).slice(0, -7), { raw: true, w: 5 }) + line([[-66, 41], [0, 46], [68, 40]], { w: 5 })],
  halo: [210, 74, line(ellipse(0, 0, 92, 24, -0.03, 60), { raw: true, closed: true, w: 5.6 })],
  smile: [120, 120, line(ellipse(0, 0, 50, 50, 0, 54), { raw: true, closed: true, w: 5 }) + solid(ellipse(-16, -12, 4.6, 8, 0, 18)) + solid(ellipse(16, -12, 4.6, 8, 0, 18)) + line([[-24, 12], [-10, 26], [10, 26], [25, 11]], { w: 5 })],
  bolt: [90, 140, solid(poly([[12, -62], [-32, 8], [-4, 8], [-14, 62], [33, -14], [4, -14]], 6))],
  swirl: [150, 110, line(Array.from({ length: 34 }, (_, i) => { const a = i * 0.42, r = 4 + i * 1.35; return [Math.cos(a) * r * 1.25, Math.sin(a) * r * 0.92]; }), { w: 4.8 })],
  ring: [250, 170, line(Array.from({ length: 40 }, (_, i) => { const a = -2.2 + (i / 39) * 6.283 * 1.72; return [Math.cos(a) * (108 - i * 0.24), Math.sin(a) * (68 + i * 0.16) + i * 0.1]; }), { w: 4.6, amp: 2.4 })],
  underline: [240, 60, line([[-108, -8], [-20, -16], [106, -14], [20, -2], [-62, 14], [40, 8], [88, 12]], { w: 5.2 })],
  arrow: [190, 110, line([[-84, 34], [-40, -26], [8, -10], [-8, 24], [-30, 4], [22, -28], [76, -8]], { w: 5 }) + line([[52, -30], [78, -8], [50, 18]], { w: 5 })],
  corners: [320, 240, [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => `<path d="M${a * 146} ${b * 66}V${b * 106}H${a * 106}" fill="none" stroke="#fff" stroke-width="4.4"/>`).join("")],
  xo: [190, 90, line([[-80, -30], [-32, 30]], { w: 5.6 }) + line([[-34, -31], [-80, 29]], { w: 5.6 }) + line(ellipse(44, 0, 32, 32, 0, 44), { raw: true, closed: true, w: 5.6 })],
};
for (const [n, [w, h, body]] of Object.entries(D)) svg("stickers/" + n, w * 4, h * 4, body, `${-w / 2} ${-h / 2} ${w} ${h}`);
}

fs.mkdirSync(new URL("./svg/", import.meta.url), { recursive: true });
for (const [n, o] of Object.entries(out)) fs.writeFileSync(new URL("./svg/" + n.replace("/", "-") + ".svg", import.meta.url), o.svg);
fs.writeFileSync(new URL("./svg/index.json", import.meta.url), JSON.stringify(Object.fromEntries(Object.entries(out).map(([n, o]) => [n, [o.w, o.h]]))));
console.log(Object.keys(out).length, "drawings");
