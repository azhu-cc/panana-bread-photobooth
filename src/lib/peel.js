/*
  PEEL
  A sticker coming off its sheet in the panel. It rolls up from the lower right
  corner around a small cylinder, so you see the front bend away, then the
  white back. This only ever happens on the sheet: on the photostrip a sticker
  stays flat, so people can see exactly where it is going.
*/
import { drawItem, loadImage, makeCanvas } from "./drawStrip.js";
import { calm } from "./spring.js";

const BACK = "#f8f6f1";
/* Takes the sticker's picture once. draw() paints it with q of it rolled up: 0 is flat, 1 is all of it. */
function makePeel(it) {
  const { w, h } = it, corner = Math.atan2(h, w), D = Math.ceil(Math.hypot(w, h) / 2) * 2 + 8, mid = D / 2, front = makeCanvas(D, D), out = makeCanvas(D, D), g = out.getContext("2d");
  const f = front.getContext("2d"); f.translate(mid, mid); f.rotate(-corner); drawItem(f, { ...it, x: 0, y: 0 }); // turned, so it always rolls up from the right
  const flat = (color) => { const c = makeCanvas(D, D), x = c.getContext("2d"); x.drawImage(front, 0, 0); x.globalCompositeOperation = "source-in"; x.fillStyle = color; x.fillRect(0, 0, D, D); return c; };
  const back = flat(BACK), dark = flat("#1c1a17");
  let left = 0, right = D; // where the sticker really starts and ends, without its see-through edges
  try { const px = f.getImageData(0, 0, D, D).data, hit = (x) => { for (let y = 0; y < D; y += 2) if (px[(y * D + x) * 4 + 3] > 40) return true; }; while (left < mid && !hit(left)) left++; while (right > mid && !hit(right - 1)) right--; } catch { /* keep the whole box */ }
  const span = right - left, R = Math.max(7, span * 0.13);
  const column = (im, s, x, z, alpha) => { const tall = D * (1 + z / (D * 2.4)); g.globalAlpha = alpha; g.drawImage(im, Math.min(D - 1, s), 0, 1, D, x, (D - tall) / 2, 1, tall); };

  function roll(q) {
    const from = Math.round(right - q * span); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; g.clearRect(0, 0, D, D);
    if (from >= right) return g.drawImage(front, 0, 0);
    if (from > 0) g.drawImage(front, 0, 0, from, D, 0, 0, from, D);
    const loose = right - from, top = Math.min(R, loose >= (R * Math.PI) / 2 ? R : R * Math.sin(loose / R)); // how far right the roll reaches
    for (let x = 0; x < top; x++) { const t = Math.min(1, (x + 0.5) / R), a = Math.asin(t), z = R * (1 - Math.cos(a)); column(front, from + R * a, from + x, z, 1); column(dark, from + R * a, from + x, z, 0.04 + 0.34 * t * t); }
    if (loose <= (R * Math.PI) / 2) return;
    const over = loose - Math.PI * R, tip = over > 0 ? from - over : from + R * Math.sin(loose / R); // the free edge, folded back over the sticker
    const s = g.createLinearGradient(tip - R * 1.1, 0, tip + 2, 0); s.addColorStop(0, "rgba(20,16,12,0)"); s.addColorStop(1, "rgba(20,16,12,.34)");
    g.globalAlpha = 1; g.globalCompositeOperation = "source-atop"; g.fillStyle = s; g.fillRect(tip - R * 1.1, 0, R * 1.1 + 2, D); g.globalCompositeOperation = "source-over";
    for (let x = Math.ceil(R) - 1; x >= 0; x--) { const t = Math.min(1, (x + 0.5) / R), a = Math.PI - Math.asin(t), at = from + R * a; if (at > right) continue; const z = R * (1 - Math.cos(a)); column(back, at, from + x, z, 1); column(dark, at, from + x, z, 0.03 + 0.3 * t ** 2.2); }
    if (over > 0) for (let i = 0; i < over; i++) { const at = from + Math.PI * R + i; column(back, at, from - 1 - i, 2 * R, 1); column(dark, at, from - 1 - i, 2 * R, 0.02 + 0.07 * (i / over)); }
    g.globalAlpha = 1;
  }
  return {
    size: D,
    draw(ctx, x, y, q) {
      roll(Math.max(0, Math.min(1, q)));
      ctx.save(); ctx.translate(x, y); ctx.rotate(corner);
      ctx.shadowColor = `rgba(0,0,0,${0.3 * Math.min(1, q * 3)})`; ctx.shadowBlur = D * 0.05; ctx.shadowOffsetY = D * 0.03 * Math.min(1, q * 2);
      ctx.drawImage(out, -mid, -mid); ctx.restore();
    },
  };
}

/*
  Gives one button on the sheet its peel. art = the picture in the button.
  over(true) lifts a corner, over(false) lays it back, off() peels it away and
  puts a new one in its place.
*/
export function peelable(button, src) {
  let peel, made = "", c, raf = 0, last = 0, q = 0, v = 0, goal = 0, away = 0;
  const art = button.firstElementChild;
  const flat = () => { cancelAnimationFrame(raf); raf = 0; c?.remove(); c = null; q = v = away = goal = 0; art.style.visibility = ""; };
  const step = (now) => {
    const dt = Math.min(0.03, (now - last) / 1000); last = now;
    if (away) { away += dt / 0.34; q += (1.02 - q) * Math.min(1, dt * 13); } else for (let i = 0; i < 4; i++) { v += ((goal - q) * 260 - v * 20) * (dt / 4); q += v * (dt / 4); }
    if (away >= 1) { flat(); art.animate([{ opacity: 0, transform: "scale(.86)" }, { opacity: 1, transform: "none" }], { duration: 260, easing: "ease-out" }); return; }
    if (!goal && !away && q < 0.006 && Math.abs(v) < 0.05) return flat();
    const g = c.getContext("2d"); g.clearRect(0, 0, c.width, c.height); peel.draw(g, c.width / 2, c.height / 2, q);
    c.style.transform = `translate(-50%,-50%) translateY(${-14 * away * away}px)`; c.style.opacity = 1 - Math.max(0, away - 0.55) / 0.45;
    raf = away || Math.abs(goal - q) + Math.abs(v) > 0.004 ? requestAnimationFrame(step) : 0; // a corner that is just held up needs no more drawing
  };
  const run = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); } };
  const start = async () => {
    const im = await loadImage(src).done; if (!im || !button.isConnected || (!goal && !away)) return;
    const box = art.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1), k = Math.min(art.offsetWidth / im.naturalWidth, art.offsetHeight / im.naturalHeight) * dpr, color = art.tagName === "I" ? getComputedStyle(art).backgroundColor : undefined, key = [k, color].join();
    if (!box.width) return flat();
    if (key !== made) { made = key; peel = makePeel({ type: "sticker", src, color, w: im.naturalWidth * k, h: im.naturalHeight * k, x: 0, y: 0, s: 1, r: 0 }); }
    if (!c) { const n = Math.ceil(peel.size * 1.2); c = makeCanvas(n, n); c.style.width = c.style.height = n / dpr + "px"; c.className = "peel"; c.setAttribute("aria-hidden", "true"); button.append(c); art.style.visibility = "hidden"; }
    run();
  };
  return {
    over(on) { if (calm() || away) return; goal = on ? 0.36 : 0; if (on) start(); else if (c) run(); },
    off() { if (calm()) return; if (away) flat(); goal = 0; away = 0.001; start(); },
    stop: flat,
  };
}
