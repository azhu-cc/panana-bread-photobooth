/*
  HOW THE STRIPS COME OUT
  Every print picks one of these at random, never the same one three times in
  a row. To always use one, delete the other.

  drop   two strips feed out of a slot under the logo, let go, fall and bounce
  toast  they pop up from below like toast, turn once in the air, and land
*/
export const PRINTS = ["drop", "toast"];

let past = [];
export function pickPrint() {
  const stuck = past.length === 2 && past[0] === past[1], list = PRINTS.filter((x) => !stuck || x !== past[0] || PRINTS.length === 1);
  const one = list[Math.floor(Math.random() * list.length)];
  past = [...past, one].slice(-2);
  return one;
}
