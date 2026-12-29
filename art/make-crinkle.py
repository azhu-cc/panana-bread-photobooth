"""
  Draws the soft, aged look of the Grungy strips, into public/frames/.
    receipt-tone.webp   warm white paper with a little crinkle, multiplied in
    receipt-wear.webp   slightly faded ink, and light catching the creases
    plain-tone.webp     the same crinkle on bigger creases, with no color of its own
    plain-wear.webp     soft blacks, light on the creases, and edges a little rubbed
    film-tone.webp      a slight warm cast, multiplied in
    film-wear.webp      soft blacks, a light leak, a few hairlines, edge numbers
  Keep it light and clean. Stains, dirt, burns and rubbed-off ink were tried
  and looked grimy.

  To change it, edit the numbers below and run:
    pip install numpy opencv-python-headless pillow fonttools brotli
    python3 art/make-crinkle.py      (after npm install)
"""
import io, pathlib
import cv2, numpy as np
from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont

ROOT = pathlib.Path(__file__).parent.parent
OUT = ROOT / "public/frames"
W, H = 600, 1800
PAPER, INK = (1.0, 0.985, 0.950), (0.150, 0.130, 0.140)     # warm white, and what black fades to
CRINKLE = 0.095                                               # how deep the creases look
FOLD = 950                                                    # one soft fold, between photos or over hair
Y, X = np.mgrid[0:H, 0:W].astype(np.float32)


def clouds(size, octaves=3, seed=0):
    """Soft random noise from 0 to 1. size = how wide the biggest blobs are."""
    r, out, amp, total = np.random.default_rng(seed), 0, 1, 0
    for o in range(octaves):
        s = size / 2 ** o; g = r.random((int(H / s) + 3, int(W / s) + 3)).astype(np.float32)
        out = out + amp * cv2.resize(g, (W, H), interpolation=cv2.INTER_CUBIC); total += amp; amp *= 0.5
    return np.clip(out / total, 0, 1)

def step(a, lo, hi):
    t = np.clip((a - lo) / (hi - lo), 0, 1); return t * t * (3 - 2 * t)

def crinkle(n, reach, seed, bend=0.05):
    """Paper scrunched up, then smoothed flat. Returns the shading (-1 to 1) and the crease lines (0 to 1)."""
    r, shade, lines = np.random.default_rng(seed), 0, 0
    for _ in range(n):
        a, cx, cy, far, t = r.uniform(0, 3.14), r.uniform(0, W), r.uniform(0, H), r.uniform(*reach), r.normal()
        dx, dy = X - cx, Y - cy; along = -dx * np.sin(a) + dy * np.cos(a)
        d = dx * np.cos(a) + dy * np.sin(a) + far * bend * np.sin(along / far * r.uniform(2, 5) + r.uniform(0, 6))   # creases bend a little
        near = np.exp(-(along / far) ** 2)
        shade = shade + np.tanh(d / 1.3) * np.exp(-np.abs(d) / (far * 0.34)) * near * t * np.cos(a - 0.7)
        lines = np.maximum(lines, np.exp(-(d / 1.0) ** 2) * near * min(1, abs(t)))
    return shade / np.percentile(np.abs(shade), 99.5), lines

def save(name, a, q):
    Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8)).save(OUT / f"{name}.webp", "WEBP", quality=q, method=6)
    print(name, (OUT / f"{name}.webp").stat().st_size // 1024, "KB")


def receipt():
    bars = step(Y, 1560, 1592) * step(Y, 1780, 1748)      # the barcode: darker ink and flatter paper, so it scans
    big, l1 = crinkle(70, (90, 260), 4); small, l2 = crinkle(170, (24, 80), 9)
    lines = np.maximum(l1, l2 * 0.7)
    d = Y - FOLD - (clouds(300, 2, 5) - 0.5) * 5
    fold = np.where(d < 0, 0.35, -1.0) * np.exp(-np.abs(d) / 26)
    shade = 1 - CRINKLE * 0.45 + CRINKLE * (big * 0.75 + small * 0.45 + fold * 0.55) - 0.035 * lines - 0.05 * np.exp(-(d / 1.1) ** 2)
    shade = shade + (0.985 - shade) * bars * 0.7
    edge = np.exp(-np.minimum(X, W - 1 - X) / 26) * 0.035 + np.exp(-np.minimum(Y, H - 1 - Y) / 40) * 0.03
    tone = np.array(PAPER, np.float32) * (shade - edge)[..., None] * (1 - np.array([0.0, 0.012, 0.035], np.float32) * clouds(420, 3, 6)[..., None])
    save("receipt-tone", tone, 84)
    glint = np.clip(lines * 0.16 + np.clip(big, 0, 1) * 0.05 + 0.10 * np.exp(-((d + 1.5) / 1.3) ** 2), 0, 1) * (1 - 0.9 * bars)
    ink = np.array(INK, np.float32) * (0.85 + 0.3 * clouds(380, 3, 7))[..., None] * (1 - 0.6 * bars)[..., None]
    save("receipt-wear", 1 - (1 - ink) * (1 - glint[..., None]), 82)


def plain():                                              # has to work on every paper color, black included
    big, l1 = crinkle(44, (110, 300), 21, 0.012); small, l2 = crinkle(80, (30, 90), 22, 0.02)
    lines = np.maximum(l1, l2 * 0.6); face = np.exp(-(((X - 300) / 120) ** 2))
    grain = np.random.default_rng(3).standard_normal((H // 2, W // 2)).astype(np.float32); grain = cv2.resize(grain, (W, H), interpolation=cv2.INTER_CUBIC)
    shade = 1 - CRINKLE * 0.5 + CRINKLE * (big * 0.85 + small * 0.4) * (1 - 0.3 * face) - 0.05 * lines * (1 - 0.4 * face) + 0.008 * grain
    save("plain-tone", np.array([1.0, 0.994, 0.98], np.float32) * shade[..., None], 84)
    side = np.minimum.reduce([X, W - 1 - X, Y, H - 1 - Y]); corner = np.minimum.reduce([np.hypot(X - x, Y - y) for x in (0, W) for y in (0, H)])
    rub = step(clouds(40, 2, 23) * 0.5 + clouds(4, 2, 24) * 0.3 + 0.30 * np.exp(-side / 2.5) + 0.25 * np.exp(-corner / 14), 0.52, 0.86) * np.exp(-side / 4.5)
    light = np.clip(lines * 0.13 * (0.35 + 0.65 * clouds(60, 2, 25)) * (1 - 0.45 * face) + np.clip(big, 0, 1) * 0.085, 0, 1)
    lift = np.array([0.085, 0.075, 0.072], np.float32) * np.ones((H, W, 1), np.float32)
    save("plain-wear", 1 - (1 - lift) * (1 - light[..., None]) * (1 - 0.42 * rub[..., None]), 93)


def film():
    rng = np.random.default_rng(5)
    save("film-tone", np.array([1.0, 0.978, 0.925], np.float32) * np.ones((H, W, 1), np.float32), 90)
    screen = lambda a, b: 1 - (1 - a) * (1 - np.clip(b, 0, 1))
    w = np.array([0.090, 0.064, 0.054], np.float32) * np.ones((H, W, 1), np.float32)
    def leak(x, y, rx, ry, k, seed):                # rose far out, then warm orange
        d = np.hypot((X - x) / rx, (Y - y) / ry) + (clouds(420, 2, seed) - 0.5) * 0.45
        return screen(np.array([0.74, 0.19, 0.14], np.float32) * (step(d, 1.15, 0.1) * k)[..., None], np.array([0.96, 0.50, 0.22], np.float32) * (step(d, 0.72, 0.0) * k)[..., None])
    for a in ((655, 1010, 175, 520, 0.62, 31), (650, 1810, 240, 190, 0.45, 33), (-55, 40, 160, 240, 0.36, 34)): w = screen(w, leak(*a))
    k = 4; c = np.zeros((H * k, W * k), np.uint8)
    for x, y, L, v in ((118, 210, 620, 70), (124, 260, 380, 48), (487, 900, 700, 72), (481, 1040, 330, 46), (402, 60, 260, 34), (196, 1180, 420, 38)):    # hairlines
        p = [((x + np.sin(i / 7) * 0.8) * k, (y + L * i / 30) * k) for i in range(31)]
        for (x0, y0), (x1, y1), f in zip(p, p[1:], np.sin(np.linspace(0.12, 3.02, 30))): cv2.line(c, (round(x0), round(y0)), (round(x1), round(y1)), int(v * f), 3, cv2.LINE_AA)
    for _ in range(46): cv2.circle(c, (int(rng.uniform(0, W) * k), int(rng.uniform(0, H) * k)), int(k * (0.4 + 0.9 * rng.random() ** 3)), int(rng.uniform(60, 150)), -1, cv2.LINE_AA)
    w = screen(w, np.array([1, 0.96, 0.88], np.float32) * (cv2.resize(c, (W, H), interpolation=cv2.INTER_AREA).astype(np.float32) / 255)[..., None])
    # the frame numbers film prints along its edge, between the holes
    f = TTFont(ROOT / "node_modules/@fontsource/jost/files/jost-latin-500-normal.woff2"); f.flavor = None; b = io.BytesIO(); f.save(b)
    im = Image.new("L", (W * k, H * k)); draw = ImageDraw.Draw(im)
    def put(txt, gap, size):
        b.seek(0); font = ImageFont.truetype(b, size * k); l, t, r, bt = font.getbbox(txt); g = Image.new("L", (r - l, bt - t)); ImageDraw.Draw(g).text((-l, -t), txt, font=font, fill=255); g = g.rotate(-90, expand=True)
        im.paste(g, (int(24 * k - g.width / 2), int((60 + gap * 60) * k - g.height / 2)))
    for i in range(5):
        put(str(i + 21), 2 + i * 6, 16); put(f"{i + 21}A", 5 + i * 6, 12)
        y = (60 + (4 + i * 6) * 60) * k; draw.polygon([(569 * k, y - 26), (583 * k, y - 26), (576 * k, y + 24)], fill=255)
    w = screen(w, np.array([0.90, 0.56, 0.20], np.float32) * (np.asarray(im.resize((W, H), Image.LANCZOS), np.float32) / 255)[..., None] * 0.8)
    save("film-wear", w, 86)

receipt(); plain(); film()
