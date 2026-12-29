/*
  FILTERS
  Every filter is a list of numbers. To make a new one, copy an entry, change
  its id and name, and play with the numbers. No other file needs to change.

  look   what the filter does. Leave out anything you don't need.
  dial   the one slider people get. It slides the "from" numbers to the "to"
         numbers. "start" is where it begins (0 to 1).
  tip    optional short line under the slider.

  LIGHT    auto (0..1, how much to brighten dim rooms)
           exposure (-1..1)  contrast (0..1)  fade (0..0.3, lifts the blacks)
           warmth (-1..1)  saturation (0 = grey, 1 = normal)
           flash (0..1, booth flash from the front)  vignette (0..1)
  DREAMY   soft (0..1, misty lens)  glow (0..1.5, bright parts bloom)
           glowTint (color)  halation (0..1, red edge around bright parts)
           star (0..1.5, rays on small bright points like lamps and glitter)
  FILM     grain (0..1)  leak (0..1, light leak)  dust (0..1)
           split: [shadow color, highlight color, amount]
  INK      mono: [red, green, blue]  turns the photo grey with these weights
           tones: [dark, middle, light]  recolors a grey photo
           dots: "one" | "cmyk" | "two" | "bit"   how the ink lands
           dotSize (0.008..0.03, share of the photo's height)
           inks: [paper, ink] for "one" and "bit", [paper, ink A, ink B] for "two"
           toner (0..1, "bit" only: photocopy speckle instead of printer dots)
           paper (0..1, paper texture)
*/
export const FILTER_GROUPS = ["Booth", "Film", "Party", "Print"];

export const FILTERS = [
  {
    id: "none",
    name: "No filter",
    group: "Booth",
    look: {},
  },
  {
    id: "dreamy-booth",
    name: "Dreamy booth",
    group: "Booth",
    look: { auto: 0.7, flash: 0.65, exposure: 0.04, contrast: 0.32, fade: 0.07, warmth: 0.12, saturation: 0.94, vignette: 0.6, halation: 0.55, grain: 0.16, glowTint: "#ffc9bd", split: ["#6a2c50", "#ffe3d3", 0.5] },
    dial: { label: "Glow", start: 0.5, from: { glow: 0.15, soft: 0.1 }, to: { glow: 1.15, soft: 0.95 } },
  },
  {
    id: "old-booth",
    name: "Old booth",
    group: "Booth",
    look: { auto: 0.85, mono: [0.2, 0.52, 0.28], flash: 0.8, exposure: 0.1, contrast: 0.85, vignette: 0.7, grain: 0.34, glow: 0.3, soft: 0.14, tones: ["#120e0c", "#867d71", "#f8f0de"] },
    dial: { label: "Wear", start: 0.45, from: { dust: 0, fade: 0.0 }, to: { dust: 1, fade: 0.14 } },
  },
  {
    id: "candlelight",
    name: "Candlelight",
    group: "Booth",
    look: { auto: 0.6, flash: 0.5, exposure: 0, contrast: 0.36, fade: 0.05, saturation: 0.86, vignette: 0.9, halation: 0.9, grain: 0.24, glowTint: "#ffa95c", split: ["#4a1c22", "#ffc67a", 0.6] },
    dial: { label: "Warmth", start: 0.5, from: { warmth: 0.2, glow: 0.25 }, to: { warmth: 1, glow: 0.8 } },
  },
  {
    id: "bw-film",
    name: "B/W film",
    group: "Film",
    look: { auto: 0.85, mono: [0.34, 0.5, 0.16], exposure: 0.05, contrast: 0.5, fade: 0.02, vignette: 0.24, halation: 0, glow: 0.2, tones: ["#0d0d0e", "#7f7f7e", "#fbfaf6"] },
    dial: { label: "Grain", start: 0.45, from: { grain: 0.08 }, to: { grain: 0.85 } },
  },
  {
    id: "warm-film",
    name: "Warm film",
    group: "Film",
    look: { exposure: 0.05, contrast: 0.14, saturation: 0.9, vignette: 0.24, halation: 0.3, grain: 0.22, glow: 0.12, glowTint: "#ffd9a0", split: ["#3d5650", "#ffdca3", 0.34] },
    dial: { label: "Fade", start: 0.5, from: { fade: 0.02, warmth: 0.18 }, to: { fade: 0.26, warmth: 0.5 } },
  },
  {
    id: "light-leak",
    name: "Light leak",
    group: "Film",
    look: { exposure: 0.02, contrast: 0.2, fade: 0.08, warmth: 0.22, saturation: 0.98, vignette: 0.2, halation: 0.3, grain: 0.42, dust: 0.25, split: ["#3a4a58", "#ffd8a8", 0.24] },
    dial: { label: "Leak", start: 0.6, from: { leak: 0.1 }, to: { leak: 1 } },
  },
  {
    id: "soft-glow",
    name: "Soft glow",
    group: "Film",
    look: { exposure: 0.12, contrast: 0.02, fade: 0.1, warmth: 0.04, saturation: 0.86, vignette: 0, grain: 0.06, glowTint: "#fff0ea", split: ["#8fa3b8", "#fff1e6", 0.26] },
    dial: { label: "Haze", start: 0.5, from: { soft: 0.12, glow: 0.2 }, to: { soft: 0.85, glow: 1 } },
  },
  {
    id: "disposable",
    name: "Disposable",
    group: "Party",
    look: { auto: 0.6, contrast: 0.5, fade: 0.03, warmth: 0.05, saturation: 1.06, vignette: 0.5, halation: 0.22, grain: 0.26, glow: 0.08, split: ["#16403c", "#fff6e8", 0.32] },
    dial: { label: "Flash", start: 0.6, from: { flash: 0.2, exposure: 0 }, to: { flash: 1, exposure: 0.16 } },
  },
  {
    id: "starlight",
    name: "Starlight",
    group: "Party",
    look: { auto: 0.75, exposure: 0.06, contrast: 0.3, fade: 0.03, warmth: 0.05, saturation: 1, soft: 0.34, glow: 0.42, vignette: 0.3, grain: 0.12, glowTint: "#ffe9dc", split: ["#2b2a4a", "#fff3e8", 0.24] },
    dial: { label: "Sparkle", start: 0.5, from: { star: 0.2 }, to: { star: 1.25 } },
    tip: "Catches lamps, glasses and earrings.",
  },
  {
    id: "receipt",
    name: "Receipt",
    group: "Party",
    look: { auto: 0.9, mono: [0.36, 0.48, 0.16], contrast: 0.7, dots: "bit", dotSize: 0.0049, inks: ["#fcfcfa", "#1a1a1e"] },
    dial: { label: "Heat", start: 0.45, from: { exposure: 0.4 }, to: { exposure: -0.24 } },
  },
  {
    id: "red-ink",
    name: "Red ink",
    group: "Party",
    look: { auto: 0.9, mono: [0.34, 0.5, 0.16], contrast: 0.5, dots: "bit", toner: 0.5, inks: ["#faf9f6", "#c4001a"], paper: 0.3 },
    dial: { label: "Toner", start: 0.5, from: { exposure: 0.4 }, to: { exposure: -0.3 } },
  },
  {
    id: "halftone",
    name: "Halftone",
    group: "Print",
    look: { auto: 0.9, mono: [0.3, 0.5, 0.2], exposure: -0.02, contrast: 0.5, dots: "one", inks: ["#f8f8f6", "#0c0c0c"], paper: 0.3 },
    dial: { label: "Dot size", start: 0.3, from: { dotSize: 0.0095 }, to: { dotSize: 0.032 } },
  },
  {
    id: "comic-dots",
    name: "Comic dots",
    group: "Print",
    look: { auto: 0.9, exposure: 0.06, contrast: 0.2, saturation: 1.25, dots: "cmyk", inks: ["#fbfaf6"], paper: 0.3 },
    dial: { label: "Dot size", start: 0.24, from: { dotSize: 0.0095 }, to: { dotSize: 0.032 } },
  },
  {
    id: "two-ink",
    name: "Two-ink print",
    group: "Print",
    look: { auto: 0.9, mono: [0.3, 0.5, 0.2], exposure: 0, contrast: 0.26, dots: "two", inks: ["#faf8f4", "#2f5fa8", "#ff5a54"], paper: 0.4 },
    dial: { label: "Dot size", start: 0.26, from: { dotSize: 0.0095 }, to: { dotSize: 0.032 } },
  },
  {
    id: "cyanotype",
    name: "Cyanotype",
    group: "Print",
    look: { auto: 0.8, mono: [0.28, 0.5, 0.22], contrast: 0.46, tones: ["#081f49", "#3872a6", "#f4f2e7"], paper: 0.55, grain: 0.16, soft: 0.06 },
    dial: { label: "Sun time", start: 0.45, from: { exposure: 0.34 }, to: { exposure: -0.36 } },
  },
];

/* Switches that stack on top of any filter. */
export const EXTRAS = [
  { id: "leak", name: "Light leak", add: { leak: 0.75 } },
  { id: "dust", name: "Dust", add: { dust: 0.7 } },
];

export const getFilter = (id) => FILTERS.find((f) => f.id === id) || FILTERS[0];
