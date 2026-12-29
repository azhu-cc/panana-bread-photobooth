/*
  WORDS ON THE STRIP
  Every word a strip prints is one entry in a list, so people can change it.
  Captions start empty. The receipt builds its own list, see receipt.js.

    id      what the word is. Words with the same id share what people type,
            so a caption stays when they swap strips.
    label   its name in the Text tab.  hint  what the empty box says
    text    what it says at first
    x, y    where it sits, in strip pixels. y is the line the letters stand on.
    align   "left", "center" or "right" of x
    size    as big as it gets. width shrinks long text to fit.
    face    a name from type.js.  track  space between letters, in em. Older
            browsers skip it.
*/
import { fontCss } from "./type.js";

const two = (n) => String(n).padStart(2, "0");
export const clock = (d) => `${d.getHours() % 12 || 12}:${two(d.getMinutes())} ${d.getHours() < 12 ? "AM" : "PM"}`;
export const calendar = (d) => `${two(d.getMonth() + 1)}/${two(d.getDate())}/${d.getFullYear()}`;

/* mine = what the person typed, by id */
export const fillWords = (list, mine) => list.map((w) => ({ ...w, first: w.text, text: mine[w.id] ?? w.text }));
/* What to measure: the word, or what stands in for it while it's empty */
export const shown = (w) => (w.text.trim() ? w.text : w.first || w.hint || " ");

export function place(ctx, w, text = shown(w)) {
  const face = w.face || "clean";
  ctx.font = fontCss(face, w.size); ctx.letterSpacing = (w.track || 0) * w.size + "px";
  const full = ctx.measureText(text).width || 1, size = Math.min(w.size, (w.size * (w.width || 1e4)) / full), wide = (full * size) / w.size;
  const x = w.align === "right" ? w.x - wide : w.align === "center" ? w.x - wide / 2 : w.x;
  return { font: fontCss(face, size), size, x, box: { l: x, r: x + wide, t: w.y - size * 0.78, b: w.y + size * 0.24 } };
}
export function drawWords(ctx, list) {
  ctx.save();
  ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
  for (const w of list) if (w.text.trim()) { const p = place(ctx, w); ctx.font = p.font; ctx.letterSpacing = (w.track || 0) * p.size + "px"; ctx.fillStyle = w.color || "#000000"; ctx.fillText(w.text, p.x, w.y); }
  ctx.restore();
}
/* The word under a point, or nothing. Empty ones only count when blanks is on. */
let ruler;
export const measureCtx = () => (ruler = ruler || document.createElement("canvas").getContext("2d"));
export const wordAt = (list, [x, y], blanks) => [...list].reverse().find((w) => {
  if (!w.text.trim() && !blanks) return false;
  const { box } = place(measureCtx(), w), pad = 8;
  return x > box.l - pad && x < box.r + pad && y > box.t - pad && y < box.b + pad;
});
