/*
  THE LOGO
  Draws the "panana bread photobooth" logo on a strip. The shapes come from
  src/config/brand.js. On screen, use <Logo /> from Ui.jsx instead.
*/
import { LOGO } from "../config/brand.js";

export const logoHeight = (w) => (LOGO.h * w) / LOGO.w;

let ink, red;
/* x = middle, y = top, w = width */
export function drawLogo(ctx, x, y, w, color = "#000000", shutter = "#c4001a") {
  ink = ink || new Path2D(LOGO.ink); red = red || new Path2D(LOGO.red);
  ctx.save();
  ctx.translate(x - w / 2, y); ctx.scale(w / LOGO.w, w / LOGO.w);
  ctx.fillStyle = color; ctx.fill(ink, "evenodd");
  ctx.fillStyle = shutter; ctx.fill(red);
  ctx.restore();
}
/* The shutter on its own. x, y = middle, r = radius */
export function drawShutter(ctx, x, y, r, color = "#000000", shutter = "#c4001a") {
  ctx.save();
  ctx.strokeStyle = color; ctx.lineWidth = r * 0.17;
  ctx.beginPath(); ctx.arc(x, y, r * 0.915, 0, 7); ctx.stroke();
  ctx.fillStyle = shutter; ctx.beginPath(); ctx.arc(x, y, r * 0.68, 0, 7); ctx.fill();
  ctx.restore();
}
