/*
  THE TOP LINE
  Strips with three photos open with one of these, picked at random for each
  visit and again after "Start over". People can shuffle it or type their own.

  To add one, add a line. Keep it short: about 18 letters fit at full size, and
  longer ones shrink. For FACES, use only keys found on a plain keyboard, so
  they look the same on every device. Words print in the serif, faces in the
  chunky type.
*/
export const MESSAGES = [
  "hello beautiful!",
  "say cheese!",
  "hey, cutie",
  "hi, gorgeous",
  "oh, hi there",
  "wow, look at you",
  "looking good!",
  "smile, it's you",
  "strike a pose",
  "too cute",
  "that's the one",
  "your good side",
  "caught being cute",
  "main character",
  "best day ever",
  "keep this one",
  "one for the fridge",
  "fresh out the oven",
];
export const FACES = ["(^_^)", "(^.^)", "=^.^=", "(>_<)", "(o_o)", "(^_-)", "(u_u)", "{^_^}", "(*^_^*)", "(o^.^o)", "d(^_^)b", "\\(^o^)/", ":3", "<3"];

/* A random one, never the same twice in a row */
export function pickHello(last) {
  const list = (Math.random() < 0.6 ? MESSAGES : FACES).filter((x) => x !== last);
  return list[Math.floor(Math.random() * list.length)];
}
/* A face has no two letters side by side */
export const isFace = (text) => !!text.trim() && !/\p{L}{2}/u.test(text);
