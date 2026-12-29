/*
  PRINT FILE
  4 x 6 inches at 300 DPI = 1200 x 1800 px: two strips side by side with a
  faint dashed cut line at x = 600.
*/
import { makeCanvas, STRIP_W, STRIP_H } from "./drawStrip.js";

export function makeSheet(strip) {
  const c = makeCanvas(STRIP_W * 2, STRIP_H), x = c.getContext("2d");
  x.drawImage(strip, 0, 0);
  x.drawImage(strip, STRIP_W, 0);
  x.save();
  x.strokeStyle = "rgba(150,150,150,.55)"; x.lineWidth = 2; x.setLineDash([14, 12]);
  x.beginPath(); x.moveTo(STRIP_W, 0); x.lineTo(STRIP_W, STRIP_H); x.stroke();
  x.restore();
  return c;
}

const CRC = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
/* Adds the "300 DPI" tag browsers leave out, so print apps get the size right. */
async function tagDpi(blob, dpi = 300) {
  const src = new Uint8Array(await blob.arrayBuffer()), chunk = new Uint8Array(21), v = new DataView(chunk.buffer);
  v.setUint32(0, 9);
  chunk.set([112, 72, 89, 115], 4); // "pHYs"
  const ppm = Math.round(dpi / 0.0254);
  v.setUint32(8, ppm); v.setUint32(12, ppm); chunk[16] = 1;
  let c = 0xffffffff;
  for (let i = 4; i < 17; i++) c = CRC[(c ^ chunk[i]) & 255] ^ (c >>> 8);
  v.setUint32(17, (c ^ 0xffffffff) >>> 0);
  return new Blob([src.slice(0, 33), chunk, src.slice(33)], { type: "image/png" }); // right after the header
}
export const toPng = (canvas) => new Promise((ok, no) => canvas.toBlob((b) => (b ? tagDpi(b).then(ok, no) : no(new Error("empty"))), "image/png"));

/* True when the page runs as a Claude artifact, which saves files its own way. */
export const inClaude = typeof window !== "undefined" && !!window.claude?.use;
/* Says "shared" if the phone's share sheet handled it, otherwise "saved". */
export async function saveFile(blob, name) {
  if (inClaude) {
    const d = await window.claude.use("downloads");
    if (!d) throw new Error("no-downloads");
    await d.save({ filename: name, data: blob });
    return "saved";
  }
  const file = new File([blob], name, { type: blob.type });
  if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return "shared"; } catch (e) { if (e.name === "AbortError") throw new Error("declined"); } // anything else: download it instead
  }
  const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: name });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 20000);
  return "saved";
}
