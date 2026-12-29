/*
  PHOTOSTRIPS
  A strip is a pattern in two colors, the photos, and sometimes doodles on top.
  To add one, copy an entry below and change it. It shows up in the app by itself.

  group    the heading it sits under in the app.
  pattern  a name from src/lib/patterns.js.
  colors   [background, pattern].
  paint    what people can recolor: "two" for both colors, "one" for just the
           background, as on Plain. Leave it out and the strip stays as designed.
  worn     optional. Softly aged, as on Grungy strips. The name of two
           pictures in public/frames/, 600 x 1800, made by art/make-crinkle.py:
           NAME-wear.webp is light added on top, NAME-tone.webp is multiplied in.
  filter   optional. The filter this strip starts with, until the person
           picks one.
  version  optional. A strip that comes in two looks, as Plain does, is two
           entries. Each has a version, its name on the switch. The second also
           has versionOf, the id of the first, so both share one picture in
           the app. The first is what people see until they switch.
  type     "receipt" prints its own words, see src/lib/receipt.js.
  strips   its versions: 4 is for four photos, 3 is for three. One is enough.
           The strip then only shows under that number.
    slots    where each photo goes, in strip pixels, top to bottom.
             x, y = top left corner. w, h = size. r = rounded corners.
    overlay  optional. Doodles: a transparent PNG or WebP, 600 x 1800, in
             public/frames/. No background and no words in it.
    mark     the logo's panel, with the caption and date under the logo once
             someone types them. Leave it out for no logo.
             w = logo width, size = caption size, pad = space around them, and
             either mid (center on that height) or bottom (stand on it).
             room = the most height it may take, so it never covers a photo.
             panel = the box behind it, in the background color:
             w = width, r = rounded corners, line = black outline.

             row = put the caption left and the date right, above the logo.
    head     optional. The line at the top: a random hello from hellos.js, which
             people can change, and the shutter. x, w = left edge and width,
             mid = the height to center it on, size = letter size,
             r = shutter size, panel = the box behind.

  Three-photo strips all use the "even" layout below, except Cute and Receipt.
*/
import { LOGO } from "./brand.js";

const col = (ys, x, w, h, r = 0) => ys.map((y) => ({ x, y, w, h, r }));
/*
  Three photos: a line on top, the logo along the bottom, and the same space
  everywhere. Each photo also gets a little more room under it, as if it had a
  tiny caption. That is what makes it look balanced, so keep it.
  x = side margin. framed = put the words in frames, so they read on a pattern.
  edge = how much further in the words and logo start, to clear the film holes.
*/
const even = (x, framed, edge = 0) => {
  const w = 600 - x * 2, h = w * 0.75, pad = framed ? x : Math.max(40, x * 0.9), inner = framed ? 22 : 0, under = framed ? 30 : 32, headH = framed ? 88 : 64;
  const logoW = w - (inner + edge) * 2, top = pad + headH, bottom = 1800 - pad - (logoW * LOGO.h) / LOGO.w - inner * 2, gap = (bottom - top - (h + under) * 3) / 4;
  return {
    slots: col([0, 1, 2].map((i) => Math.round(top + gap + i * (h + under + gap))), x, w, h),
    head: { x: x + inner + edge, w: logoW, mid: pad + headH / 2, size: framed ? 51 : 56, r: framed ? 23 : 28, panel: framed && { x, y: pad, w, h: headH } },
    mark: { row: true, bottom: 1800 - pad, w: logoW, size: 26, pad: inner, panel: framed && { w } },
  };
};
const wide = { 4: col([30, 447, 864, 1281], 30, 540, 405) };
const roomy = { 4: col([50, 440, 830, 1220], 50, 500, 375) };
const round = { 4: col([50, 440, 830, 1220], 50, 500, 375, 22), 3: col([44, 470, 896], 50, 500, 375, 22) };
const till = { 4: col([170, 532, 894, 1256], 70, 460, 318), 3: col([170, 589, 1008], 50, 500, 375) };

const four = (slots, mark) => ({ slots: slots[4], mark });
const both = (slots, m4, m3, art) => ({ 4: { slots: slots[4], mark: m4, overlay: art && `/frames/${art}-4.webp` }, 3: { slots: slots[3], mark: m3, overlay: art && `/frames/${art}-3.webp` } });
/* the panel is as wide as the photos, so it lines up like one more frame */
const room = { mid: 1699, w: 390, size: 30, pad: 19, room: 164, panel: { w: 500 } };
const pattern = (id, name, colors) => ({ id, name, group: "Patterns", pattern: id, colors, paint: "two", strips: { 4: four(roomy, room), 3: even(36, true) } });
const cute = (id, name, behind, colors) => ({ id, name, group: "Cute", pattern: behind, colors, strips: both(round, { mid: 1700, w: 270, size: 27, pad: 22, room: 164, panel: { w: 322, r: 20, line: 8 } }, { bottom: 1780, w: 306, size: 30, pad: 24, room: 176, panel: { w: 358, r: 22, line: 8 } }, id) });
const plain = { 4: four(wide, { mid: 1743, w: 300, size: 23, room: 88 }), 3: even(36) }, film = { 4: four(roomy, { ...room, panel: undefined }), 3: even(50, false, 18) };
const receipt = both(till, { mid: 62, w: 300, size: 30 }, { mid: 62, w: 300, size: 30 });

export const GROUPS = ["Classic", "Patterns", "Cute"];
/* The first one is the strip people start on. */
export const FRAMES = [
  { id: "plain", version: "Clean", name: "Plain", group: "Classic", pattern: "plain", paint: "one", colors: ["#FFFFFF", "#141414"], strips: plain },
  { id: "plain-grungy", versionOf: "plain", version: "Grungy", name: "Plain", group: "Classic", pattern: "plain", paint: "one", colors: ["#FFFFFF", "#141414"], worn: "plain", strips: plain },
  { id: "film", version: "Grungy", name: "Film", group: "Classic", pattern: "film", colors: ["#120D0B", "#F3E8D2"], worn: "film", strips: film },
  { id: "film-clean", versionOf: "film", version: "Clean", name: "Film", group: "Classic", pattern: "film", colors: ["#000000", "#FFFFFF"], strips: film },
  { id: "receipt", version: "Grungy", name: "Receipt", group: "Classic", pattern: "plain", colors: ["#FFFFFF", "#000000"], worn: "receipt", type: "receipt", filter: "receipt", strips: receipt },
  { id: "receipt-clean", versionOf: "receipt", version: "Clean", name: "Receipt", group: "Classic", pattern: "plain", colors: ["#FFFFFF", "#141414"], type: "receipt", filter: "receipt", strips: receipt },
  pattern("gingham", "Gingham", ["#FFF6F5", "#F6A6B8"]),
  pattern("checks", "Checks", ["#FFFFFF", "#141414"]),
  pattern("stripes", "Stripes", ["#FFFBEA", "#F6CB55"]),
  pattern("dots", "Dots", ["#FFF7EF", "#D42A3F"]),
  pattern("waves", "Waves", ["#F3F9FF", "#93C3EE"]),
  pattern("hearts", "Hearts", ["#FFCAD6", "#CB1F3F"]),
  pattern("stars", "Stars", ["#B9DAF6", "#FFF1AE"]),
  pattern("bows", "Bows", ["#FAF7FF", "#BBA7E6"]),
  pattern("cherries", "Cherries", ["#CBDDAE", "#CB1F3F"]),
  pattern("cow", "Cow", ["#FFF3E6", "#8C5B45"]),
  cute("cats", "Cats", "pen", ["#FFFFFF", "#141414"]),
  cute("dino", "Dino", "crayon", ["#CFE5FA", "#A6CCF0"]),
  cute("picnic", "Picnic", "picnic", ["#FFFFFF", "#F08A9B"]),
  cute("snacks", "Snacks", "crayon", ["#FFE27A", "#FFD34D"]),
  cute("night", "Night", "night", ["#28335F", "#F8E08E"]),
];
/* The strip a version belongs to, or the strip itself */
export const familyOf = (id) => FRAMES.find((f) => f.id === id)?.versionOf || id;
