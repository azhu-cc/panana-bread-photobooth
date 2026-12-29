/*
  TYPE
  The booth's one joke: "photobooth" has four o's, and a strip has four
  photos. So titles are set in Jost, and every o wears its own typeface.
  The logo does the same, but it is a drawing: see src/config/brand.js.
*/
export const FACES = {
  clean: { name: "Clean", css: "'Jost'", weight: 500, style: "normal", line: 1.12 },
  editorial: { name: "Editorial", css: "'Bodoni Moda'", weight: 500, style: "italic", line: 1.12 },
  tall: { name: "Tall", css: "'Six Caps'", weight: 400, style: "normal", line: 1.1 },
  chunky: { name: "Chunky", css: "'Bagel Fat One'", weight: 400, style: "normal", line: 1.12 },
  deco: { name: "Deco", css: "'Limelight'", weight: 400, style: "normal", line: 1.14 },
  gothic: { name: "Gothic", css: "'UnifrakturCook'", weight: 700, style: "normal", line: 1.12 },
  /* off = only for the receipt, not in the text tool */
  till: { name: "Till", css: "'VT323'", weight: 400, style: "normal", line: 1.1, off: true },
  written: { name: "Written", css: "'Nothing You Could Do'", weight: 400, style: "normal", line: 1.3 },
};
/* The o's: which letter, how big next to Jost, how far to nudge it down, and side gaps. All in em. */
const O = {
  e: { t: "o", face: "editorial", k: 1.34, dy: 0.01, gap: -0.02 },
  d: { t: "o", face: "deco", k: 1.06, dy: 0.01, gap: 0.01 },
  c: { t: "o", face: "chunky", k: 1.14, dy: 0.01, gap: -0.015 },
  g: { t: "o", face: "gothic", k: 1.26, dy: 0, gap: 0.01 },
  w: { t: "o", face: "written", k: 1.5, dy: 0, gap: 0.02 },
};

/* runs("look", "de") -> l, o, o, k with a typeface each */
export function runs(text, seq = "e") {
  let n = 0;
  return text.split(/(o)/i).filter(Boolean).map((t) => (t.toLowerCase() === "o" ? { ...O[seq[n++ % seq.length]], t } : { t, face: "clean", k: 1, dy: 0, gap: 0 }));
}

/* "Mix" for people's own words: a new typeface for every letter. */
const MIX = [["clean", 1], ["editorial", 1.14], ["tall", 1.16], ["chunky", 1], ["deco", 1], ["gothic", 1.12], ["editorial", 1.24], ["clean", 1.08]];
export function mix(text, seed = 1) {
  let last = -1, a = seed * 7919 + 13;
  return [...text].map((t) => {
    a = (a * 48271) % 2147483647;
    if (t === " ") return { t, face: "clean", k: 1, dy: 0, gap: 0 };
    let i = a % MIX.length;
    while (MIX[i][0] === MIX[last]?.[0]) i = (i + 1) % MIX.length;
    last = i;
    return { t, face: MIX[i][0], k: MIX[i][1], dy: 0, gap: 0.012 };
  });
}

export const fontCss = (face, size) => { const f = FACES[face]; return `${f.style} ${f.weight} ${size}px ${f.css}, sans-serif`; };
/* The "Mix" style on a canvas: each letter in its own face */
export function runsWidth(ctx, list, size) {
  return list.reduce((w, r) => { ctx.font = fontCss(r.face, size * r.k); return w + ctx.measureText(r.t).width + r.gap * 2 * size; }, 0);
}
/* x = left, y = baseline, edge = {color, width} for an outline */
export function drawRuns(ctx, list, x, y, size, color, edge) {
  ctx.save();
  ctx.textAlign = "left"; ctx.textBaseline = "alphabetic"; ctx.lineJoin = "round";
  for (const r of list) {
    ctx.font = fontCss(r.face, size * r.k);
    x += r.gap * size;
    if (edge) { ctx.strokeStyle = edge.color; ctx.lineWidth = edge.width; ctx.strokeText(r.t, x, y); }
    ctx.fillStyle = color; ctx.fillText(r.t, x, y);
    x += ctx.measureText(r.t).width + r.gap * size;
  }
  ctx.restore();
}
