"""
  Draws the "panana bread photobooth" logo into src/config/brand.js.
  "photobooth" has four o's and "panana bread" has four a's, so each one wears
  its own typeface. Both lines share the long p on the left, and one tall
  capital B that starts "bread" and "booth".

  To change it, edit the numbers below and run:
    pip install shapely fonttools brotli
    python3 art/make-brand.py        (after npm install)
  1 em is 1000. y goes down, and 0 is the line a word stands on.
"""
import functools, math, pathlib, re
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.ttLib import TTFont
from shapely.affinity import scale, translate
from shapely.geometry import Point, Polygon, box
from shapely.ops import unary_union

ROOT = pathlib.Path(__file__).parent.parent
FONTS = {
    "jost": "jost/files/jost-latin-500-normal.woff2", "jost bold": "jost/files/jost-latin-700-normal.woff2",
    "bodoni": "bodoni-moda/files/bodoni-moda-latin-500-italic.woff2", "bodoni bold": "bodoni-moda/files/bodoni-moda-latin-700-italic.woff2",
    "deco": "limelight/files/limelight-latin-400-normal.woff2", "chunky": "bagel-fat-one/files/bagel-fat-one-latin-400-normal.woff2",
}
SMALL = 0.68      # size of "panana bread" next to "photobooth"
TOP = 655         # tall strokes of h and t stop here, so the lines can sit close
GAP = 48          # space between the lines
STEM = (65, 174)  # left and right edge of Jost's p, b and h strokes
# the o's and a's: font, size, nudge down, side gaps. "shutter" and "glitch" are drawn below.
OS = [("bodoni", 1.34, 10, -20), ("deco", 1.06, 10, 10), ("chunky", 1.14, 10, -15), ("shutter",)]
AS = [("bodoni bold", 1.16, 0, -12), ("deco", 1.02, 0, 8), ("chunky", 1.08, 0, -8), ("glitch", 1, 0, 52)]
# the B: how far the top bowl drops, extra width top and bottom, how square the bowls are
DROP, WIDER_TOP, WIDER_LOW, SQUARE = 132, 56, 38, 2.25


@functools.lru_cache(None)
def font(name):
    f = TTFont(ROOT / "node_modules/@fontsource" / FONTS[name])
    return f, f.getBestCmap(), f.getGlyphSet(), 1000 / f["head"].unitsPerEm


@functools.lru_cache(None)
def glyph(name, ch):
    """a letter as a shape, and its width"""
    f, cmap, glyphs, k = font(name)
    pen = DecomposingRecordingPen(glyphs)
    glyphs[cmap[ord(ch)]].draw(pen)
    rings, cur = [], []
    for op, a in pen.value:
        if op == "moveTo": cur = [a[0]]
        elif op == "lineTo": cur.append(a[0])
        elif op == "curveTo":
            p = (cur[-1], *a)
            cur += [tuple((1 - t) ** 3 * p[0][i] + 3 * (1 - t) ** 2 * t * p[1][i] + 3 * (1 - t) * t * t * p[2][i] + t ** 3 * p[3][i] for i in (0, 1)) for t in (n / 16 for n in range(1, 17))]
        elif op == "qCurveTo":
            for i in range(len(a) - 1):
                p, c = cur[-1], a[i]
                e = a[-1] if i == len(a) - 2 else tuple((a[i][n] + a[i + 1][n]) / 2 for n in (0, 1))
                cur += [tuple((1 - t) ** 2 * p[n] + 2 * (1 - t) * t * c[n] + t * t * e[n] for n in (0, 1)) for t in (j / 12 for j in range(1, 13))]
        elif len(cur) > 2: rings.append(cur); cur = []
    area = lambda r: sum(x1 * y2 - x2 * y1 for (x1, y1), (x2, y2) in zip(r, r[1:] + r[:1])) / 2
    side = math.copysign(1, area(max(rings, key=lambda r: abs(area(r)))))
    solid = [Polygon(r).buffer(0) for r in rings if area(r) * side > 0]
    holes = [Polygon(r).buffer(0) for r in rings if area(r) * side < 0]
    return scale(unary_union(solid).difference(unary_union(holes)), k, -k, origin=(0, 0)), f["hmtx"][cmap[ord(ch)]][0] * k


def glitch(g, n=8, slide=78):
    """cut into slices that slide along a wave"""
    x0, y0, x1, y1 = g.bounds
    h = (y1 - y0) / n
    return unary_union([translate(g.intersection(box(x0 - 10, y0 + i * h - 0.5, x1 + 10, y0 + (i + 1) * h - (0 if i == n - 1 else 7))), slide * math.sin(2 * math.pi * (i + 0.5) / n + 0.2), 0) for i in range(n)])


def oval(x0, y0, x1, y1, p=SQUARE, n=160):
    cx, cy, a, b = (x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2, (y1 - y0) / 2
    f = lambda v: math.copysign(abs(v) ** (2 / p), v)
    return Polygon([(cx + a * f(math.cos(t)), cy + b * f(math.sin(t))) for t in (2 * math.pi * i / n for i in range(n))]).buffer(0)


def photobooth():
    """[(letter, shape)], and the red dot"""
    x, out, red, left = 0, [], None, list(OS)
    for part in filter(None, re.split("(o)", "photobooth")):
        if part != "o":
            for c in part:
                g, w = glyph("jost", c)
                if c in "ht": g = g.intersection(box(-9e3, -TOP, 9e3, 9e3))
                out.append((c, translate(g, x))); x += w - (35 if len(part) > 1 else 0)
            continue
        o = left.pop(0)
        if o[0] == "shutter":
            c = Point(x + 35 + 280, -268)
            out.append(("o", c.buffer(280, 64).difference(c.buffer(230, 64)))); red = c.buffer(200, 64); x += 630
        else:
            name, k, dy, gap = o
            g, w = glyph(name, "o")
            out.append(("o", translate(scale(g, k, k, origin=(0, 0)), x + gap, dy))); x += w * k + 2 * gap
    return out, red


def small(text, first):
    """part of "panana bread". first = how many a's came before"""
    x, out, left = 0, [], AS[first:]
    for c in text:
        if c != "a":
            g, w = glyph("jost bold", c)
            out.append(translate(g, x)); x += w - 22
            continue
        name, k, dy, gap = left.pop(0)
        g, w = glyph("jost bold" if name == "glitch" else name, "a")
        out.append(translate(scale(glitch(g) if name == "glitch" else g, k, k, origin=(0, 0)), x + gap, dy)); x += w * k + 2 * gap
    return scale(unary_union(out), SMALL, SMALL, origin=(0, 0))


low = TOP + GAP  # where "photobooth" stands
letters, red = photobooth()
at = next(i for i, (c, _) in enumerate(letters) if c == "b")
stem = STEM[1] - STEM[0]
left = letters[0][1].bounds[0]
bx = letters[at][1].bounds
sx = bx[0] + stem  # right edge of the B's stem

# the long p
p_stem = glyph("jost bold", "p")[0].intersection(box(0, 120, 900, 150)).bounds
thin = (p_stem[2] - p_stem[0]) * SMALL
panana = small("panana", 0)
panana = unary_union([translate(panana, left + stem - thin - panana.bounds[0], 0), box(left, -458 * SMALL, left + stem, low - 200)])

# the tall B: a stem and two bowls that share a middle bar
b, wide_b = glyph("jost bold", "b")
o, big_o = glyph("jost bold", "o")[0].bounds, glyph("jost", "o")[0].bounds
top_right = sx - thin - b.bounds[0] * SMALL + b.bounds[2] * SMALL + WIDER_TOP
top_width = (o[2] - o[0]) * SMALL + WIDER_TOP
low_right = bx[2] + WIDER_LOW
low_width = big_o[2] - big_o[0] + WIDER_LOW
join, right_side = DROP - 88, box(sx - 20, -9e3, 9e3, 9e3)
t = (top_right - top_width, -470 * SMALL - 6, top_right, join + 92)
l = (low_right - low_width, join, low_right, low + 10)
holes = unary_union([oval(t[0] + 102, t[1] + 86, t[2] - 102, t[3] - 86), oval(l[0] + 103, l[1] + 92, l[2] - 103, l[3] - 92)]).intersection(box(sx, -9e3, 9e3, 9e3))
tall_b = unary_union([box(bx[0], -780 * SMALL, sx, low), oval(*t).intersection(right_side), oval(*l).intersection(right_side)]).difference(holes)
read = translate(small("read", 3), top_right + (wide_b - b.bounds[2] - 22) * SMALL, 0)

ink = unary_union([panana, tall_b, read] + [translate(g, WIDER_LOW if i > at else 0, low) for i, (_, g) in enumerate(letters) if i != at])
red = translate(red, WIDER_LOW, low)

x0, y0, x1, y1 = ink.bounds
K = 0.4  # smaller numbers make a smaller file
ring = lambda r: "M" + "L".join(f"{x:.1f} {y:.1f}" for x, y in list(r.coords)[:-1]) + "Z"
def path(g):
    g = scale(translate(g, -x0, -y0), K, K, origin=(0, 0)).simplify(0.12)
    return "".join(ring(p.exterior) + "".join(ring(i) for i in p.interiors) for p in getattr(g, "geoms", [g]))
out = f'/* The "panana bread photobooth" logo as two shapes. Made by art/make-brand.py. Fill them with the evenodd rule. */\nexport const LOGO = {{\n  w: {(x1 - x0) * K:.1f}, h: {(y1 - y0) * K:.1f},\n  ink: "{path(ink)}",\n  red: "{path(red)}",\n}};\n'
(ROOT / "src/config/brand.js").write_text(out)
print(f"{(x1 - x0) * K:.0f} x {(y1 - y0) * K:.0f}, {len(out)} characters")
