/* Springy little movements for things on the page. All of them do nothing when someone has asked for less motion. */
export const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/* A spring as a list of steps: starts at 0, goes a bit past 1, rests at 1 */
const curve = (stiff, damp, secs, n = 40) => {
  const out = [0]; let x = 0, v = 0;
  for (let i = 1; i <= n; i++) { for (let k = 0; k < 8; k++) { const d = secs / n / 8; v += ((1 - x) * stiff - v * damp) * d; x += v * d; } out.push(x); }
  out[n] = 1;
  return out;
};
/* draw(p) gives the style at each step */
export const spring = (el, draw, { stiff = 300, damp = 12, secs = 0.8 } = {}) => { if (el?.animate && !calm()) el.animate(curve(stiff, damp, secs).map(draw), { duration: secs * 1000 }); };

/*
  Flips a picture over like a card. Call it just before the picture is redrawn.
  A copy of the old one turns away, then the new one turns in once it is ready.
*/
export function flipOver(canvas, ready) {
  if (calm() || !canvas?.animate || !canvas.offsetParent) return;
  canvas.parentElement.querySelectorAll(".flipping").forEach((x) => x.remove());
  const old = Object.assign(document.createElement("canvas"), { width: canvas.width, height: canvas.height, className: canvas.className + " flipping" }), me = (canvas.flip = {}), depth = "perspective(1100px)";
  old.getContext("2d").drawImage(canvas, 0, 0); old.setAttribute("aria-hidden", "true");
  old.style.cssText = `position:absolute;margin:0;left:${canvas.offsetLeft}px;top:${canvas.offsetTop}px;width:${canvas.offsetWidth}px;height:${canvas.offsetHeight}px`;
  canvas.after(old); canvas.style.opacity = 0;
  const away = old.animate([{ transform: `${depth} rotateY(0)` }, { transform: `${depth} translateY(-10px) rotateY(90deg)` }], { duration: 130, easing: "ease-in", fill: "forwards" }).finished.catch(() => {});
  Promise.all([away, Promise.race([ready, new Promise((r) => setTimeout(r, 900))])]).then(() => {
    old.remove(); if (canvas.flip !== me) return; // someone picked another one meanwhile
    canvas.style.opacity = ""; spring(canvas, (p) => ({ transform: `${depth} translateY(${-10 * (1 - p)}px) rotateY(${-90 * (1 - p)}deg)` }), { stiff: 170, damp: 15, secs: 0.75 });
  });
}
