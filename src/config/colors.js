/*
  STRIP COLORS
  A short list on purpose, so every pick looks good. One row in the app.
  PAIRS  for the Patterns: [name, background, pattern].
  SOLIDS for Plain.
  Cute strips, Film and Receipt come in their own colors only.
*/
export const PAIRS = [
  ["Strawberry milk", "#FFF6F5", "#F6A6B8"],
  ["Cherry", "#FFF7EF", "#D42A3F"],
  ["Butter", "#FFFBEA", "#F6CB55"],
  ["Matcha", "#F8FAEE", "#A3C27F"],
  ["Sky", "#F3F9FF", "#93C3EE"],
  ["Lilac", "#FAF7FF", "#BBA7E6"],
  ["Ink", "#FFFFFF", "#141414"],
];
export const SOLIDS = [["White", "#FFFFFF"], ["Pink", "#FFD3DC"], ["Butter", "#FFEFB0"], ["Matcha", "#D5E3BD"], ["Sky", "#CBE3F8"], ["Lilac", "#DDD2F5"], ["Black", "#000000"]];

/* Black or white, whichever reads better on this color */
export const readable = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => { const v = parseInt(hex.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.3 ? "#141414" : "#FFFFFF";
};
