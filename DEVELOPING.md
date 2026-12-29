# Working on the photobooth

This is for changing the code. To just use the photobooth, see the [README](README.md).

It's React and Vite with no server. Everything runs in the browser, and photos never leave the person's device.

## Run it

You need [Node.js](https://nodejs.org) 22 or newer.

1. Open this folder in VS Code.
2. Open the terminal: **Terminal > New Terminal**.
3. Type `npm install` and press Enter. You only do this once.
4. Type `npm run dev` and press Enter. Hold Ctrl (Cmd on a Mac) and click the link it prints.

`npm run build` makes the finished site in `dist/`, and `npm run preview` opens it for a last look.

## Put it online

[CLOUDFLARE.md](CLOUDFLARE.md) has the steps. After that, every push to `main` updates the site.

- **Safety and caching rules** are in `public/_headers`. They only allow scripts, styles, fonts, pictures and requests from the site itself, so anything you add from another address is blocked online but still works in `npm run dev`.
- **Another host:** run `SITE_URL=https://your-address npm run build` and upload `dist/`. The camera needs an `https://` address. Copy the rules from `public/_headers` into that host's settings if it doesn't read the file.

## Make the desktop app

See [desktop/README.md](desktop/README.md).

## Add your own strip

**A new color pair:** swap a line in `src/config/colors.js`. The row fits 8 colors. Only Patterns and Plain can be recolored.

**Your own artwork:**

1. Draw it as a **transparent PNG or WebP, 600 x 1800 px**. Leave holes where the photos go. Make one for 4 photos, one for 3, or both.
2. Save it in `public/frames/`, for example `public/frames/my-strip-4.png`.
3. Open `src/config/frames.js` and add an entry to the `FRAMES` list:

```js
{
  id: "my-strip",
  name: "My strip",
  group: "Cute",              // which heading it goes under
  pattern: "gingham",         // optional: a live pattern behind it, see src/lib/patterns.js
  colors: ["#FFFFFF", "#F6A6B8"],   // background, pattern
  // paint: "two",            // optional: lets people recolor it
  strips: {
    4: {
      overlay: "/frames/my-strip-4.png",
      slots: [
        { x: 50, y: 50, w: 500, h: 375 },   // first photo: left, top, width, height
        { x: 50, y: 440, w: 500, h: 375 },
        { x: 50, y: 830, w: 500, h: 375 },
        { x: 50, y: 1220, w: 500, h: 375 },
      ],
      mark: { mid: 1699, w: 390, size: 30, pad: 19, room: 164, panel: { w: 500 } },   // the logo and the panel behind it. Leave it out for none.
    },
    // 3: even(36, true),   // the standard three-photo layout. Or write slots and mark by hand, as above.
  },
}
```

The top of `frames.js` explains every setting. If your holes are hand-drawn, make each slot a few pixels bigger than its hole so no gap shows.

**A new pattern:** copy a short function in `src/lib/patterns.js`, change it, and use its name in `frames.js`.

## Add your own sticker

1. Save a transparent PNG in `public/stickers/`.
2. Add one line to `src/config/stickers.js`, with the file name as `id`. `size` is how wide it starts on the strip, which is 600 wide. Put full-color art in `DOODLES`. Put white one-color drawings in `LINES`, and people can recolor them.

## Make your own filter

Open `src/config/filters.js`, copy an entry, and change the numbers. The top of the file explains each one. The live camera, the previews and the print all pick it up.

## Other things to change

| What | Where |
|---|---|
| Colors and fonts | top of `src/styles.css` |
| Title words and the mixed o's | `Head` and `Title` in each screen, faces in `src/lib/type.js` |
| Pose ideas (the Receipt strip prints them too) | `src/config/poses.js` |
| Strip colors | `src/config/colors.js` |
| The Grungy looks: crinkle and light leak | `art/make-crinkle.py` |
| Which way the strips come out | `src/config/motion.js` |
| Strip sizes for home printers | `src/config/paper.js` |
| Messages and faces on the top line | `src/config/hellos.js` |
| The logo | `src/config/brand.js`, drawn by `art/make-brand.py` |
| Link preview picture, icons | `public/share.jpg`, `public/icon-*.png`, `public/favicon.svg` |
| Page title and description | `index.html` |
| Background music | `src/config/sound.js` |
| The starter doodles and stickers | `art/svg/` (opens in Figma or Illustrator) |

## What it makes

- **4x6 sheet:** 1200 x 1800 px at 300 DPI, with two 2x6 strips and a dashed cut line down the middle.
- **Home printer PDF:** Letter or A4, with dotted cut lines and a short line of known length for checking the size.

  | Strip size | On one page |
  |---|---|
  | Mini, 1 x 3 in, for keychains and phone cases | 21 |
  | Standard, 2 x 6 in, the real photobooth size | 5 |

- **Video:** an upright 1080 x 1920 clip, about seven seconds long, for Reels, TikTok or Stories. Chrome and Safari make an MP4. Firefox makes a WebM, which Instagram doesn't take.

## Licenses

The fonts are under the SIL Open Font License, and React is MIT. Their licenses are in `public/licenses.txt`, which goes online with the site. If you add a font, add its license there too.
