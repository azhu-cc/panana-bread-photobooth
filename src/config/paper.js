/*
  HOME PRINTER PAGES
  The strip sizes and paper people can pick when they print at home. All in
  inches. A strip is always three times as tall as it is wide, so a size only
  needs its width. The page turns sideways by itself when more strips fit.

  Only the two real sizes, on purpose: 1 x 3 is what keychain holders and mini
  strip cutters are made for, and 2 x 6 is what photobooths print.
*/
export const SIZES = [
  { id: "mini", name: "Mini", w: 1, note: "For keychains, phone cases and journals" },
  { id: "standard", name: "Standard", w: 2, note: "The real photobooth size" },
];
export const PAPER = {
  letter: { name: "Letter", w: 8.5, h: 11, unit: "in" },
  a4: { name: "A4", w: 210 / 25.4, h: 297 / 25.4, unit: "cm" },
};
/* White edge around the strips, because home printers can't reach the edge of the paper */
export const EDGE = 0.35;

/* Letter in the countries that use it, A4 everywhere else */
export const usualPaper = () => { const l = navigator.language || ""; return !l.includes("-") || /-(US|CA|MX|PH|CL|CO)\b/i.test(l) ? "letter" : "a4"; };
