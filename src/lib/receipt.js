/*
  THE RECEIPT
  Prints like a till: your poses are the items, and the barcode really scans.
  It reads as the date and time, MMDDYYYYHHMM. Every word and price can be
  changed. The total adds up the prices, unless someone types their own.
  A caption typed on another strip becomes the last line here.
*/
import { POSES } from "../config/poses.js";
import { getFilter } from "../config/filters.js";
import { rng } from "./ink.js";
import { calendar, clock } from "./words.js";

const two = (n) => String(n).padStart(2, "0");

/* Interleaved 2 of 5: digits come in pairs, one drawn in bars, one in the spaces between them. */
const DIGIT = ["nnwwn", "wnnnw", "nwnnw", "wwnnn", "nnwnw", "wnwnn", "nwwnn", "nnnww", "wnnwn", "nwnwn"];
function barcode(ctx, digits, cx, y, h, unit = 4) {
  const w = [1, 1, 1, 1];
  for (let i = 0; i < digits.length; i += 2) for (let k = 0; k < 5; k++) w.push(DIGIT[digits[i]][k] === "w" ? 3 : 1, DIGIT[digits[i + 1]][k] === "w" ? 3 : 1);
  w.push(3, 1, 1);
  let x = Math.round(cx - (w.reduce((a, b) => a + b, 0) * unit) / 2);
  w.forEach((n, i) => { if (i % 2 === 0) ctx.fillRect(x, y, n * unit, h); x += n * unit; });
}
/* heights under the last photo */
const FOOT = { 4: { rules: [1621], total: 1661, big: 52, bars: [1677, 63], thanks: 1772, small: 33 }, 3: { rules: [1430, 1518], look: 1466, extras: 1502, total: 1576, big: 64, bars: [1598, 102], thanks: 1750, small: 42 } };

/* The lines, dashes and barcode. The words come from receiptWords(). */
export function drawTill(ctx, frame, d, ink) {
  const { x, w } = frame.slots[0], f = FOOT[frame.slots.length];
  ctx.save();
  ctx.fillStyle = ink;
  for (const y of [151, ...f.rules]) for (let i = x + 2; i < x + w - 6; i += 16) ctx.fillRect(i, y, 9, 3);
  barcode(ctx, `${two(d.getMonth() + 1)}${two(d.getDate())}${d.getFullYear()}${two(d.getHours())}${two(d.getMinutes())}`, 300, ...f.bars);
  ctx.restore();
}
/* The paper's outline: torn on the till's teeth at the top and bottom. Outside it is the counter. */
let paper;
export function tearEdges(ctx) {
  if (!paper) {
    const r = rng(8), n = 26, t = 600 / n, side = (x, a, b) => { for (let y = a; Math.abs(y - b) > 30; y += Math.sign(b - a) * 26) paper.lineTo(x + (x ? -1 : 1) * (0.5 + r() * 1.3), y); };
    const teeth = (from, dir, y, out) => { for (let k = 0; k < n; k++) { paper.lineTo(from + dir * (k + 0.5) * t + (r() - 0.5) * 2, y + out * (12.5 + r() * 2.5)); paper.lineTo(from + dir * (k + 1) * t, y + out * r() * 1.5); } };
    paper = new Path2D(); paper.rect(0, 0, 600, 1800); paper.moveTo(0, 18);
    teeth(0, 1, 18, -1); side(600, 44, 1782); paper.lineTo(600, 1782); teeth(600, -1, 1782, 1); side(0, 1756, 18); paper.closePath();
  }
  ctx.fillStyle = "#D5D5D1"; ctx.fill(paper, "evenodd");
}
/* "$4" + "$2.50" = "$6.50". Words such as "free" count as nothing. */
function addUp(prices) {
  const sign = prices.map((p) => p.match(/^[^\w.\s-]+/)?.[0]).find(Boolean) || "";
  return sign + prices.reduce((a, p) => a + (parseFloat(p.replace(/[^\d.-]/g, "")) || 0), 0).toFixed(2);
}
export function receiptWords(frame, state, shots, mine, d, ink) {
  const { x, w } = frame.slots[0], left = x + 2, right = x + w - 2, f = FOOT[frame.slots.length], base = { face: "till", color: ink }, out = [], prices = [];
  const row = (id, label, text, y, size = 35, price = "0.00") => {
    out.push({ ...base, id, label, text, x: left, y, size, width: w - 130, row: id });
    out.push({ ...base, id: id + "-price", label: label + " price", text: price, x: right, y, size, width: 118, align: "right", row: id });
    return mine[id + "-price"] ?? price;
  };
  out.push({ ...base, id: "date", label: "Date", text: calendar(d), x: left, y: 137, size: 35, width: 260, row: "when" });
  out.push({ ...base, id: "time", label: "Time", text: clock(d), x: right, y: 137, size: 35, width: 190, align: "right", row: "when" });
  frame.slots.forEach((s, i) => prices.push(row(`item-${shots[i]?.id || i}`, `Item ${i + 1}`, `${i + 1} ${(shots[i]?.name || POSES[i]).toLowerCase()}`, s.y + s.h + 29)));
  if (f.look) {
    const n = (state.items || []).filter((it) => it.on == null || frame.slots[it.on]).length, look = getFilter(state.filter);
    prices.push(row("look", "Filter", look.id === "none" ? "no filter" : `${look.name.toLowerCase()} filter`, f.look));
    prices.push(row("extras", "Extras", n === 1 ? "1 decoration" : `${n} decorations`, f.extras));
  }
  row("total", "Total", "TOTAL", f.total, f.big, addUp(prices));
  out[out.length - 1].width = 230;
  out[out.length - 2].width = w - 240;
  out.push({ ...base, id: "thanks", label: "Last line", text: mine.title || "thank you, come again", x: 300, y: f.thanks, size: f.small, width: w, align: "center" });
  return out;
}
