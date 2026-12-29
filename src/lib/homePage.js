/*
  HOME PRINTER PAGE
  A full letter or A4 page of strips at their real size, with faint dotted
  lines to cut along. layPage() decides where everything goes, in inches. The
  preview, the Print button and the PDF all use it, so they always match.

  The PDF is written by hand: one picture of the strip, placed many times,
  plus the lines. It asks the print window for 100% size.
*/
import { makeCanvas, STRIP_W, STRIP_H } from "./drawStrip.js";
import { fontCss } from "./type.js";
import { EDGE, PAPER, SIZES } from "../config/paper.js";

const DOT = { size: 0.014, gap: 0.05, grey: 0.6, past: 0.12 }; // past = how far the lines run past the strips, to line up a ruler
const TEXT = 7 / 72;

export function layPage(paperId, sizeId) {
  const paper = PAPER[paperId], w = SIZES.find((s) => s.id === sizeId).w, h = w * 3, fit = (room, one) => Math.floor((room - EDGE * 2) / one + 1e-6);
  const [W, H] = [[paper.w, paper.h], [paper.h, paper.w]].sort((a, b) => fit(b[0], w) * fit(b[1], h) - fit(a[0], w) * fit(a[1], h))[0];
  const cols = fit(W, w), rows = fit(H, h), x = (W - cols * w) / 2, y = (H - rows * h) / 2, right = x + cols * w, foot = y + rows * h, list = (n) => Array.from({ length: n }, (_, i) => i);
  const metric = paper.unit === "cm";
  return {
    W, H, w, h, n: cols * rows,
    strips: list(rows).flatMap((r) => list(cols).map((c) => [x + c * w, y + r * h])),
    cuts: [...list(cols + 1).map((c) => [x + c * w, y - DOT.past, x + c * w, foot + DOT.past]), ...list(rows + 1).map((r) => [x - DOT.past, y + r * h, right + DOT.past, y + r * h])],
    /* a line of known length, to check the size with a ruler */
    ruler: { x: x + 0.08, y: foot + 0.2, w: metric ? 5 / 2.54 : 2, text: `This line is ${metric ? "5 cm" : "2 inches"} long when the size is right.` },
  };
}
const tick = 0.035;
const rulerLines = ({ x, y, w }) => [[x, y, x + w, y], [x, y - tick, x, y + tick], [x + w, y - tick, x + w, y + tick]];

/* The page as a picture, for the preview and the Print button */
export function drawPage(strip, page, dpi) {
  const c = makeCanvas(Math.round(page.W * dpi), Math.round(page.H * dpi)), x = c.getContext("2d"), grey = `rgb(${Array(3).fill(Math.round(DOT.grey * 255))})`;
  x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height);
  x.scale(dpi, dpi); x.imageSmoothingQuality = "high";
  page.strips.forEach(([l, t]) => x.drawImage(strip, l, t, page.w, page.h));
  x.strokeStyle = x.fillStyle = grey;
  const line = ([a, b, d, e]) => { x.beginPath(); x.moveTo(a, b); x.lineTo(d, e); x.stroke(); };
  x.lineWidth = DOT.size; x.lineCap = "round"; x.setLineDash([0, DOT.gap]); page.cuts.forEach(line);
  x.lineWidth = 0.007; x.lineCap = "butt"; x.setLineDash([]); rulerLines(page.ruler).forEach(line);
  x.setTransform(1, 0, 0, 1, 0, 0); x.font = fontCss("clean", TEXT * dpi); x.textBaseline = "middle"; x.fillText(page.ruler.text, (page.ruler.x + page.ruler.w + 0.08) * dpi, page.ruler.y * dpi);
  return c;
}

/* The page as a PDF. Points (72 to an inch), measured from the bottom left. */
export async function pagePdf(strip, page) {
  const flat = makeCanvas(STRIP_W, STRIP_H), x = flat.getContext("2d");
  x.fillStyle = "#fff"; x.fillRect(0, 0, STRIP_W, STRIP_H); x.drawImage(strip, 0, 0);
  const jpg = new Uint8Array(await (await new Promise((ok, no) => flat.toBlob((b) => (b ? ok(b) : no(new Error("empty"))), "image/jpeg", 0.96))).arrayBuffer());
  const pt = (n) => +(n * 72).toFixed(3), up = (y) => pt(page.H - y), line = ([a, b, d, e]) => `${pt(a)} ${up(b)} m ${pt(d)} ${up(e)} l S`, r = page.ruler;
  const draw = [
    ...page.strips.map(([l, t]) => `q ${pt(page.w)} 0 0 ${pt(page.h)} ${pt(l)} ${up(t + page.h)} cm /Strip Do Q`),
    `${DOT.grey} G ${DOT.grey} g 1 J ${pt(DOT.size)} w [0 ${pt(DOT.gap)}] 0 d`, ...page.cuts.map(line),
    "0 J 0.5 w [] 0 d", ...rulerLines(r).map(line),
    `BT /Text ${pt(TEXT)} Tf ${pt(r.x + r.w + 0.08)} ${pt(page.H - r.y - TEXT * 0.34)} Td (${r.text}) Tj ET`,
  ].join("\n");
  const parts = [], starts = [];
  let at = 0;
  const add = (p) => { const b = typeof p === "string" ? new TextEncoder().encode(p) : p; parts.push(b); at += b.length; };
  const obj = (head, stream) => { starts.push(at); add(`${starts.length} 0 obj\n${head}\n`); if (stream) { add("stream\n"); add(stream); add("\nendstream\n"); } add("endobj\n"); };
  add("%PDF-1.6\n"); add(new Uint8Array([37, 226, 227, 207, 211, 10])); // the second line tells mail apps it isn't plain text
  obj("<< /Type /Catalog /Pages 2 0 R /ViewerPreferences << /PrintScaling /None /PickTrayByPDFSize true >> >>");
  obj("<< /Type /Pages /Kids [3 0 R] /Count 1 >>");
  obj(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pt(page.W)} ${pt(page.H)}] /Resources << /XObject << /Strip 5 0 R >> /Font << /Text 6 0 R >> >> /Contents 4 0 R >>`);
  obj(`<< /Length ${draw.length} >>`, draw);
  obj(`<< /Type /XObject /Subtype /Image /Width ${STRIP_W} /Height ${STRIP_H} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.length} >>`, jpg);
  obj("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");
  obj("<< /Title (Photobooth strips) >>");
  const xref = at;
  add(`xref\n0 ${starts.length + 1}\n0000000000 65535 f \n${starts.map((n) => String(n).padStart(10, "0") + " 00000 n \n").join("")}trailer\n<< /Size ${starts.length + 1} /Root 1 0 R /Info 7 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return new Blob(parts, { type: "application/pdf" });
}
