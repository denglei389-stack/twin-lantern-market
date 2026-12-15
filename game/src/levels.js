// The three scenes of Twin Lantern Market and the pool of differences the
// painter can toggle. Panel coordinates run 0..600 across, 0..512 down; the
// same layout is repainted in three palettes, and each scene hides a
// different subset of the pool, so no two hunts are the same list.

export const PANEL_W = 600;
export const PANEL_H = 512;

// Every difference the scene painter knows how to flip. x/y/r is the
// clickable disc in panel coordinates; `label` is what the toast names
// when the player finds it.
export const DIFFERENCES = {
  moon:      { x: 512, y: 74,  r: 44, label: "The moon changed its phase" },
  star:      { x: 446, y: 52,  r: 27, label: "The bright star vanished" },
  birds:     { x: 182, y: 68,  r: 46, label: "One bird flew away" },
  clock:     { x: 82,  y: 168, r: 35, label: "The clock hands moved" },
  smoke:     { x: 352, y: 112, r: 38, label: "The chimney smoke curled the other way" },
  window:    { x: 214, y: 238, r: 29, label: "A lit window went dark" },
  lanternL:  { x: 196, y: 160, r: 42, label: "The left lantern changed colour" },
  lanternR:  { x: 408, y: 148, r: 42, label: "The right lantern changed colour" },
  bulb:      { x: 302, y: 130, r: 29, label: "One string bulb changed colour" },
  awning:    { x: 205, y: 322, r: 52, label: "The awning stripes swapped" },
  sign:      { x: 300, y: 320, r: 50, label: "The shop sign shows a different mark" },
  jars:      { x: 216, y: 378, r: 42, label: "An extra jar appeared on the counter" },
  teapot:    { x: 338, y: 380, r: 34, label: "The teapot changed colour" },
  cat:       { x: 468, y: 364, r: 44, label: "The cat's scarf changed colour" },
  crates:    { x: 458, y: 426, r: 42, label: "The crate marking changed" },
  plant:     { x: 72,  y: 446, r: 40, label: "The potted flowers changed colour" },
  rug:       { x: 300, y: 484, r: 54, label: "A diamond is missing from the rug" },
  parasol:   { x: 524, y: 304, r: 46, label: "The parasol stripes swapped" },
  bell:      { x: 108, y: 354, r: 28, label: "The hanging bell is gone" },
  puddle:    { x: 122, y: 488, r: 42, label: "The puddle reflects a different lantern" },
};

export const SCENES = [
  {
    name: "Lantern Row",
    subtitle: "Scene 1 · Lantern Row",
    seconds: 150,
    hints: 3,
    seed: 11,
    diffs: ["moon", "lanternL", "sign", "jars", "cat", "plant", "clock"],
    palette: {
      skyTop: "#241447", skyMid: "#3d2066", skyLow: "#6e3570",
      far: "#2c1b4d", building: "#3a2560", building2: "#462c6e", roof: "#1d1238",
      windowLit: "#ffd98a", windowDark: "#241743",
      ground: "#2a1a47", groundLine: "#4a2f73",
      awningA: "#ef6461", awningB: "#f6ead2",
      counter: "#5b3a2e", counterTop: "#7a4e38",
      accent: "#f2b544", accent2: "#35c4b5",
      signBoard: "#33204f", signInk: "#f2b544",
      moon: "#f8ecc8",
    },
    signWord: "TEA & STARS",
  },
  {
    name: "Harbor Dawn",
    subtitle: "Scene 2 · Harbor Dawn",
    seconds: 180,
    hints: 3,
    seed: 47,
    diffs: ["star", "birds", "window", "lanternR", "bulb", "awning", "teapot", "crates", "rug", "bell"],
    palette: {
      skyTop: "#173a5e", skyMid: "#2c6391", skyLow: "#e8906f",
      far: "#1d4266", building: "#27506f", building2: "#2f5d7d", roof: "#14304c",
      windowLit: "#ffe3a3", windowDark: "#18344e",
      ground: "#1e3c55", groundLine: "#35648a",
      awningA: "#35c4b5", awningB: "#fdf3dd",
      counter: "#4e3a30", counterTop: "#6b4c3c",
      accent: "#ffb454", accent2: "#ef6461",
      signBoard: "#173650", signInk: "#ffd98a",
      moon: "#fdf0d0",
    },
    signWord: "FISH & ROPE",
  },
  {
    name: "Glass Garden",
    subtitle: "Scene 3 · Glass Garden",
    seconds: 210,
    hints: 2,
    seed: 93,
    diffs: ["moon", "smoke", "window", "lanternL", "lanternR", "sign", "jars", "cat", "plant", "parasol", "puddle", "rug"],
    palette: {
      skyTop: "#0f3527", skyMid: "#17573c", skyLow: "#3f8a5a",
      far: "#123c2b", building: "#1b4a35", building2: "#225c41", roof: "#0b2a1e",
      windowLit: "#ffedb0", windowDark: "#123526",
      ground: "#173f2c", groundLine: "#2c6b47",
      awningA: "#f2b544", awningB: "#fdf3dd",
      counter: "#50382c", counterTop: "#6e4c38",
      accent: "#ef8fb5", accent2: "#ffd98a",
      signBoard: "#14382a", signInk: "#ffd98a",
      moon: "#f4f6d8",
    },
    signWord: "SEEDS & GLASS",
  },
];

// Score for one find before the combo multiplier; later scenes pay more
// because their differences sit in busier paint.
export function findPoints(sceneIndex) {
  return 100 + sceneIndex * 40;
}
