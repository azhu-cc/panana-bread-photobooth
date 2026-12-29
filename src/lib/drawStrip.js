/*
  Draws a photostrip, 600 x 1800. The decorate screen and the print file both
  use this, so they always match.
*/
import { renderFilter } from "./filterEngine.js";
import { FRAMES } from "../config/frames.js";
import { readable } from "../config/colors.js";
import { isFace } from "../config/hellos.js";
import { drawLogo, drawShutter, logoHeight } from "./logo.js";
import { box, drawPattern } from "./patterns.js";
import { drawTill, receiptWords, tearEdges } from "./receipt.js";
import { FACES, drawRuns, fontCss, mix, runsWidth } from "./type.js";
import { calendar, drawWords, fillWords } from "./words.js";

export const STRIP_W = 600, STRIP_H = 1800;
export const asset = (p) => import.meta.env.BASE_URL + p.replace(/^\//, "");
/* A strip in its 3 or 4 photo version */
const made = new Map();
export function getFrame(id, count = 4) {
  const key = id + count;
  if (!made.has(key)) { const f = FRAMES.find((x) => x.id === id) || FRAMES[0]; made.set(key, { ...(f.pattern ? {} : { pattern: "plain", colors: ["#FFFFFF", "#141414"] }), ...f, ...(f.strips[count] || Object.values(f.strips)[0]) }); }
  return made.get(key);
}

/* [background, pattern]: what the person picked, or the strip's own. Many strips have one look and can't be recolored. */
export const colorsOf = (state, frame = getFrame(state.frame, state.count)) => (frame.paint && state.tint[frame.paint]) || frame.colors;
/* What prints on the background: logo, captions, a receipt's lines */
const inkOf = (state, frame) => (frame.worn && !frame.paint ? frame.colors[1] : readable(colorsOf(state, frame)[0]));

const cache = new Map();
export function loadImage(path) {
  if (!path) return { done: Promise.resolve(null) };
  if (!cache.has(path)) {
    const im = new Image();
    im.src = asset(path);
    const e = { im, ready: false };
    e.done = im.decode().then(() => { e.ready = true; return im; }, () => null);
    cache.set(path, e);
  }
  return cache.get(path);
}
/* Pictures a strip needs: its doodles, or its crinkle and light leak */
const wornArt = (name) => ["wear", "tone"].map((k) => `/frames/${name}-${k}.webp`);
export const loadArt = (id, count) => { const f = getFrame(id, count); return Promise.all([f.overlay, ...(f.worn ? wornArt(f.worn) : [])].map((p) => loadImage(p).done)); };
export const makeCanvas = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h });

/*
  Which photo goes in which slot. Slots without a photo come back empty.
  fill: "picks"  only what the person picked
        "shots"  then any other photos, in the order they were taken
        "all"    then repeat, so a finished strip never has a hole
*/
export function slotShots(shots, picks, frame, fill = "all") {
  const chosen = picks.map((id) => shots.find((s) => s.id === id)).filter(Boolean);
  const list = fill === "picks" ? chosen : [...chosen, ...shots.filter((s) => !picks.includes(s.id))];
  return frame.slots.map((_, i) => list[i] || (fill === "all" && list.length ? list[i % list.length] : undefined));
}
/* An empty slot: its number, set big */
const NUMBERS = ["editorial", "tall", "gothic", "chunky"], NUMBER_K = [0.86, 0.8, 0.72, 0.74];
function drawBlank(ctx, s, i) {
  ctx.save();
  ctx.fillStyle = "#dededb"; ctx.fillRect(s.x, s.y, s.w, s.h);
  ctx.fillStyle = "#000"; ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
  ctx.font = fontCss(NUMBERS[i % 4], Math.min(s.h, s.w) * NUMBER_K[i % 4]);
  const m = ctx.measureText(i + 1);
  ctx.fillText(i + 1, s.x + s.w / 2, s.y + s.h / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
  ctx.restore();
}
export const shotLook = (shot, state) => {
  const filter = shot.filter || state.filter;
  return { filter, dial: shot.dial ?? state.dials[filter], extras: state.extras, crop: shot.crop, seed: shot.seed, leakSeed: shot.seed };
};

/* Pattern and photos. Slow, so screens keep the result and reuse it. */
export function drawPhotos(ctx, state, fill) {
  const frame = getFrame(state.frame, state.count), [back, ink] = colorsOf(state, frame);
  drawPattern(ctx, frame.pattern, [back, ink], frame.slots);
  slotShots(state.shots, state.picks, frame, fill).forEach((shot, i) => {
    const s = frame.slots[i];
    ctx.save();
    ctx.beginPath(); box(ctx, s.x, s.y, s.w, s.h, s.r); ctx.clip();
    if (!shot) drawBlank(ctx, s, i);
    else renderFilter(ctx, shot.src, s.x, s.y, s.w, s.h, shotLook(shot, state));
    ctx.restore();
  });
}

export const FONTS = [...Object.entries(FACES).filter(([, f]) => !f.off).map(([id, f]) => ({ id, ...f })), { id: "mix", name: "Mix", css: "'Jost'", weight: 500, style: "normal", line: 1.16 }];
export const loadFonts = () => Promise.all(Object.keys(FACES).map((f) => document.fonts.load(fontCss(f, 40)).catch(() => {})));
const fontOf = (it) => FONTS.find((f) => f.id === it.font) || FONTS[0];
/* One-color stickers, dyed */
const dyed = new Map();
function tinted(im, color) {
  const key = im.src + color;
  if (!dyed.has(key)) {
    const c = makeCanvas(im.naturalWidth, im.naturalHeight), g = c.getContext("2d");
    g.drawImage(im, 0, 0); g.globalCompositeOperation = "source-in"; g.fillStyle = color; g.fillRect(0, 0, c.width, c.height);
    dyed.set(key, c);
  }
  return dyed.get(key);
}
let ruler;
/* A sticker made to fit a photo knows which one it is on. Its place and size come from the strip, so it still fits after a swap. If the strip has fewer photos, it waits out of sight. */
export const settle = (items, frame) => items.flatMap((it) => {
  if (it.on == null) return [it];
  const q = frame.slots[it.on];
  return q ? [{ ...it, x: q.x + q.w / 2, y: q.y + q.h / 2, w: q.w, h: q.h }] : [];
});
export function itemSize(it) {
  if (it.type === "sticker") return { w: it.w, h: it.h };
  ruler = ruler || makeCanvas(1, 1).getContext("2d");
  const lines = (it.text || " ").split("\n"), wide = (l) => { if (it.font === "mix") return runsWidth(ruler, mix(l, it.mix), it.size); ruler.font = fontCss(fontOf(it).id, it.size); return ruler.measureText(l).width; };
  return { w: Math.max(24, ...lines.map(wide)) + 20, h: lines.length * it.size * fontOf(it).line + 8 };
}
export function drawItem(ctx, it) {
  ctx.save();
  if (it.type === "stroke") {
    ctx.strokeStyle = ctx.fillStyle = it.color; ctx.lineWidth = it.size; ctx.lineCap = ctx.lineJoin = "round";
    const p = it.pts;
    ctx.beginPath();
    if (p.length < 3) { ctx.arc(p[0][0], p[0][1], it.size / 2, 0, 7); ctx.fill(); } else {
      ctx.moveTo(p[0][0], p[0][1]);
      for (let i = 1; i < p.length - 1; i++) ctx.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2);
      ctx.lineTo(...p[p.length - 1]);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }
  ctx.translate(it.x, it.y); ctx.rotate(it.r); ctx.scale(it.s * (it.flip ? -1 : 1), it.s);
  if (it.type === "sticker") {
    const e = loadImage(it.src);
    if (e.ready) { ctx.imageSmoothingQuality = "high"; ctx.drawImage(it.color ? tinted(e.im, it.color) : e.im, -it.w / 2, -it.h / 2, it.w, it.h); }
  } else {
    const f = fontOf(it), lines = it.text.split("\n"), lh = it.size * f.line;
    ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.lineJoin = "round";
    lines.forEach((l, i) => {
      const y = (i - (lines.length - 1) / 2) * lh + it.size * 0.04;
      if (it.font === "mix") { const r = mix(l, it.mix); drawRuns(ctx, r, -runsWidth(ctx, r, it.size) / 2, y + it.size * 0.32, it.size, it.color, it.edge && { color: it.edge, width: it.size * 0.2 }); return; }
      ctx.font = fontCss(f.id, it.size);
      if (it.edge) { ctx.strokeStyle = it.edge; ctx.lineWidth = it.size * 0.24; ctx.strokeText(l, 0, y); }
      ctx.fillStyle = it.color; ctx.fillText(l, 0, y);
    });
  }
  ctx.restore();
}

/*
  The logo, the caption and the date, on a panel in the strip's free space.
  mark.mid = the height to center it on. mark.bottom = where it stands.
  frame.head adds a line at the top: a word and the shutter.
*/
const when = (state) => new Date(state.shots.at(-1)?.at || Date.now());
function layMark(state) {
  const frame = getFrame(state.frame, state.count), m = frame.mark, [back] = colorsOf(state, frame), ink = inkOf(state, frame), till = frame.type === "receipt";
  if (!m) return { panels: [], words: [] };
  if (m.row) return layRow(state, frame, back, ink);
  const typed = (id) => !till && !!state.words[id]?.trim(), cap = typed("title"), day = typed("date"), a = m.size, b = a * 0.72, pad = m.pad ?? 0;
  const text = (cap ? a : 0) + (day ? b * 1.25 : 0), full = state.logo ? logoHeight(m.w) : 0, gap = text && full ? a * 0.55 : 0;
  const w = full ? m.w * Math.min(1, ((m.room || 1e4) - pad * 2 - text - gap) / full) : 0, h = full && logoHeight(w), tall = h + gap + text; // words push the logo smaller, never into a photo
  const top = (m.mid ? m.mid - tall / 2 : m.bottom - pad - tall), y = top + h + gap + a * 0.8, base = { text: "", x: 300, width: (m.panel?.w || 500) - 60, align: "center", color: ink };
  return {
    panels: m.panel && tall > 0 ? [{ ...m.panel, x: 300 - m.panel.w / 2, y: top - pad, h: tall + pad * 2, color: back }] : [],
    logo: h > 0 && { y: top, w, ink },
    words: till ? [] : [
      { ...base, id: "title", label: "Caption", hint: "Add a caption", y, size: a },
      { ...base, id: "date", label: "Date", hint: "Add a date", today: calendar(when(state)), size: b, y: y + (cap ? b * 1.3 : -a * 0.08) },
    ],
  };
}
/* Three photos: a hello and the shutter on top, the logo along the bottom, and the caption and date on one line above it. */
function layRow(state, frame, back, ink) {
  const m = frame.mark, q = frame.head, typed = (id) => !!state.words[id]?.trim(), line = typed("title") || typed("date"), hello = state.hello || "hello beautiful!", name = state.words.name ?? hello, cute = isFace(name);
  const h = state.logo ? logoHeight(m.w) : 0, foot = m.bottom - m.pad, y = foot - h, base = h ? y - (m.panel ? 17 : 24) : foot, top = line ? base - m.size * 0.8 : y, left = 300 - m.w / 2, word = { text: "", y: base, size: m.size, color: ink };
  return {
    panels: [q.panel && (name.trim() || h) && { ...q.panel, color: back }, m.panel && (line || h) && { ...m.panel, x: 300 - m.panel.w / 2, y: top - m.pad, h: foot - top + m.pad * 2, color: back }].filter(Boolean),
    logo: h > 0 && { y, w: m.w, ink },
    dot: h > 0 && { x: q.x + q.w - q.r, y: q.mid, r: q.r, ink },
    words: [
      { id: "name", label: "Top line", shuffle: true, text: hello, x: q.x, y: q.mid + q.size * 0.29, size: q.size * (cute ? 0.86 : 1), width: q.w - (h ? q.r * 2 + 28 : 0), align: "left", face: cute ? "chunky" : "editorial", track: cute ? 0 : -0.035, color: ink },
      { ...word, id: "title", label: "Caption", hint: "Add a caption", x: left, width: m.w * 0.66, align: "left" },
      { ...word, id: "date", label: "Date", hint: "Add a date", today: calendar(when(state)), x: left + m.w, width: m.w * 0.3, align: "right" },
    ],
  };
}
/* The words this strip prints */
export function wordsOf(state, fill) {
  const frame = getFrame(state.frame, state.count), mine = state.words;
  return fillWords(frame.type === "receipt" ? receiptWords(frame, state, slotShots(state.shots, state.picks, frame, fill), mine, when(state), inkOf(state, frame)) : layMark(state).words, mine);
}
/* The red shutter button in the logo would vanish on a red strip. */
const nearRed = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)); return Math.hypot(r - 196, g, b - 26) < 110; };

/* Ages everything printed so far: faded blacks and light leaks first, then the paper. */
function wearOut(ctx, name) {
  wornArt(name).forEach((path, i) => {
    const e = loadImage(path);
    if (!e.ready) return;
    ctx.globalCompositeOperation = i ? "multiply" : "screen"; ctx.drawImage(e.im, 0, 0, STRIP_W, STRIP_H); ctx.globalCompositeOperation = "source-over";
  });
}

/* Puts the layers together: photos, doodles, the logo and its panel, words, the aged look, then decorations in order. */
export function drawStrip(ctx, photos, state, fill) {
  ctx.drawImage(photos, 0, 0);
  const frame = getFrame(state.frame, state.count), o = loadImage(frame.overlay), [back] = colorsOf(state, frame), { panels, logo, dot } = layMark(state), till = frame.type === "receipt";
  if (o.ready) ctx.drawImage(o.im, 0, 0, STRIP_W, STRIP_H);
  if (till) drawTill(ctx, frame, when(state), inkOf(state, frame));
  for (const p of panels) {
    ctx.beginPath(); box(ctx, p.x, p.y, p.w, p.h, p.r);
    ctx.fillStyle = p.color; ctx.fill();
    if (p.line) { ctx.strokeStyle = "#141414"; ctx.lineWidth = p.line; ctx.stroke(); }
  }
  const red = till || nearRed(back) ? inkOf(state, frame) : undefined; // on a red strip the shutter takes the ink color
  if (logo) drawLogo(ctx, 300, logo.y, logo.w, logo.ink, red);
  if (dot) drawShutter(ctx, dot.x, dot.y, dot.r, dot.ink, red);
  drawWords(ctx, wordsOf(state, fill));
  if (frame.worn) wearOut(ctx, frame.worn);
  if (till) tearEdges(ctx);
  for (const it of settle(state.items, frame)) drawItem(ctx, it);
}

/* A finished strip, once every picture and font has loaded. */
export async function finishStrip(state) {
  await Promise.all([loadArt(state.frame, state.count), ...state.items.filter((i) => i.type === "sticker").map((i) => loadImage(i.src).done), loadFonts()]);
  const photos = makeCanvas(STRIP_W, STRIP_H), strip = makeCanvas(STRIP_W, STRIP_H);
  drawPhotos(photos.getContext("2d"), state);
  drawStrip(strip.getContext("2d"), photos, state);
  return strip;
}
