/*
  THE WATCHING LOGO
  The half-black o turns to look at the pointer, and the red shutter follows it.
  When the pointer is too far away, or gone, both go back to the middle.
  Tap the logo and the shutter blinks. Centers are in the logo's own units.
*/
import { LOGO } from "../config/brand.js";
import { calm } from "./spring.js";
import { shutter } from "./sound.js";

const HALF = [896.5, 386.5], RED = [1654.9, 386.2];
export function eyes(svg) {
  const half = svg.querySelector(".half"), look = svg.querySelector(".look"), lid = svg.querySelector(".lid"), now = [0, 0, 0], want = [0, 0, 0]; // turn, then x and y
  let raf = 0, rest = 0;
  const go = () => {
    now.forEach((v, i) => (now[i] = v + (want[i] - v) * 0.18));
    half.style.transform = `rotate(${now[0]}deg)`; look.style.transform = `translate(${now[1]}px,${now[2]}px)`;
    raf = now.some((v, i) => Math.abs(want[i] - v) > 0.05) ? requestAnimationFrame(go) : 0;
  };
  const home = () => { want[0] = Math.round(now[0] / 360) * 360; want[1] = want[2] = 0; raf = raf || requestAnimationFrame(go); };
  const gone = (e) => { if (!e.relatedTarget) home(); }, lifted = (e) => { if (e.pointerType !== "mouse") rest = setTimeout(home, 900); }; // the mouse left the page, or a finger came off
  const watch = (e) => {
    const r = svg.getBoundingClientRect(); if (!r.width || calm()) return;
    clearTimeout(rest);
    const away = Math.hypot(Math.max(r.left - e.clientX, 0, e.clientX - r.right), Math.max(r.top - e.clientY, 0, e.clientY - r.bottom));
    if (away > Math.min(320, Math.max(170, r.width * 0.28))) return home(); // out of range
    const k = LOGO.w / r.width, x = (e.clientX - r.left) * k, y = (e.clientY - r.top) * k, dx = x - RED[0], dy = y - RED[1], d = Math.hypot(dx, dy) || 1, far = Math.min(11, d / 26);
    let a = (Math.atan2(y - HALF[1], x - HALF[0]) * 180) / Math.PI; a += Math.round((now[0] - a) / 360) * 360; // the short way round
    want[0] = a; want[1] = (dx / d) * far; want[2] = (dy / d) * far; raf = raf || requestAnimationFrame(go);
  };
  const blink = () => { shutter(); lid.animate?.([{ transform: "scaleY(1)" }, { transform: "scaleY(.05)", offset: 0.4 }, { transform: "scaleY(1)" }], { duration: 230, easing: "ease-in-out" }); };
  addEventListener("pointermove", watch, { passive: true }); addEventListener("pointerdown", watch, { passive: true }); svg.addEventListener("click", blink); document.addEventListener("pointerout", gone); addEventListener("pointerup", lifted, { passive: true });
  return () => { cancelAnimationFrame(raf); clearTimeout(rest); document.removeEventListener("pointerout", gone); removeEventListener("pointerup", lifted); removeEventListener("pointermove", watch); removeEventListener("pointerdown", watch); svg.removeEventListener("click", blink); };
}
