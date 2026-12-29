/*
  STICKERS
  To add your own: drop a transparent PNG in public/stickers/, then add one
  line here. size is how wide it starts on the strip (the strip is 600 wide).
  LINES are one-color drawings people can dye. DOODLES keep their own colors.
  fit: "photo" makes a sticker cover one photo exactly, and follow it when the
  strip changes. Draw it 4:3, like the photos.
*/
export const LINES = [
  { id: "star-line", name: "Scribbled star", size: 130 },
  { id: "heart-line", name: "Heart outline", size: 130 },
  { id: "crown", name: "Crown", size: 190 },
  { id: "halo", name: "Halo", size: 220 },
  { id: "smile", name: "Smile", size: 110 },
  { id: "bolt", name: "Bolt", size: 70 },
  { id: "swirl", name: "Swirl", size: 150 },
  { id: "xo", name: "XO", size: 170 },
  { id: "ring", name: "Circle it", size: 300 },
  { id: "underline", name: "Underline", size: 260 },
  { id: "arrow", name: "Arrow", size: 200 },
  { id: "corners", name: "Photo frame", fit: "photo" },
];
export const DOODLES = [
  { id: "cat", name: "Cat", size: 180 },
  { id: "cat-happy", name: "Happy cat", size: 180 },
  { id: "bunny", name: "Bunny", size: 140 },
  { id: "dino", name: "Dino", size: 170 },
  { id: "cat-ears", name: "Cat ears", size: 240 },
  { id: "glasses", name: "Heart glasses", size: 220 },
  { id: "party-hat", name: "Party hat", size: 150 },
  { id: "bow", name: "Bow", size: 160 },
  { id: "heart", name: "Heart", size: 110 },
  { id: "star", name: "Star", size: 120 },
  { id: "sparkle", name: "Sparkle", size: 110 },
  { id: "disco", name: "Disco ball", size: 130 },
  { id: "strawberry", name: "Strawberry", size: 120 },
  { id: "cherries", name: "Cherries", size: 120 },
  { id: "tomato", name: "Tomato", size: 120 },
  { id: "mushroom", name: "Mushroom", size: 130 },
  { id: "egg", name: "Egg", size: 130 },
  { id: "cake", name: "Cake", size: 150 },
  { id: "cloud", name: "Cloud", size: 170 },
  { id: "sun", name: "Sun", size: 150 },
  { id: "butterfly", name: "Butterfly", size: 140 },
  { id: "bubble", name: "Speech bubble", size: 240 },
  { id: "tape-pink", name: "Pink tape", size: 230 },
  { id: "tape-green", name: "Green tape", size: 230 },
];
export const stickerSrc = (st) => `/stickers/${st.id}.png`;
