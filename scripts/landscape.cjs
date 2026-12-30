// Original panoramic illustration. Draw the ridges and tree silhouettes at double resolution.
const sharp = require("sharp");
const W = 3000,
  H = 630,
  pixels = Buffer.alloc(W * H * 3);
let seed = 31415926;
function rand() {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
}
const field = Array.from({ length: 65536 }, rand);
function noise(x, y) {
  const ix = Math.floor(x),
    iy = Math.floor(y),
    a = x - ix,
    b = y - iy,
    k = ix + iy * 317;
  return (
    (field[k & 65535] * (1 - a) + field[(k + 1) & 65535] * a) * (1 - b) +
    (field[(k + 317) & 65535] * (1 - a) + field[(k + 318) & 65535] * a) * b
  );
}
function fbm(x, y) {
  return (
    noise(x, y) * 0.46 +
    noise(x * 2, y * 2) * 0.26 +
    noise(x * 5, y * 5) * 0.15 +
    noise(x * 12, y * 12) * 0.08 +
    noise(x * 31, y * 31) * 0.05
  );
}
const clamp = (v) => Math.min(1, Math.max(0, v));
function mix(a, b, t) {
  return a.map((v, i) => v + (b[i] - v) * clamp(t));
}
const lines = [
  [
    0.79, 0.8, 0.77, 0.77, 0.75, 0.68, 0.64, 0.6, 0.56, 0.47, 0.52, 0.39, 0.45,
    0.39, 0.47, 0.45, 0.36, 0.38, 0.24, 0.29, 0.22,
  ],
  [
    0.92, 0.86, 0.81, 0.8, 0.78, 0.68, 0.74, 0.67, 0.58, 0.63, 0.5, 0.51, 0.56,
    0.51, 0.58, 0.48, 0.44, 0.46, 0.4, 0.36, 0.28,
  ],
  [
    0.96, 0.88, 0.87, 0.84, 0.82, 0.76, 0.7, 0.66, 0.72, 0.67, 0.64, 0.57, 0.62,
    0.69, 0.67, 0.6, 0.56, 0.5, 0.54, 0.45, 0.41,
  ],
  [
    1, 1, 0.94, 0.93, 0.89, 0.86, 0.78, 0.8, 0.75, 0.71, 0.74, 0.77, 0.8, 0.74,
    0.71, 0.63, 0.6, 0.62, 0.54, 0.56, 0.52,
  ],
  [
    1, 1, 1, 1, 1, 0.92, 0.91, 0.85, 0.79, 0.77, 0.78, 0.72, 0.73, 0.78, 0.83,
    0.87, 0.78, 0.74, 0.71, 0.63, 0.58,
  ],
  [
    1, 1, 1, 1, 1, 1, 1, 0.95, 0.92, 0.89, 0.83, 0.88, 0.92, 0.93, 0.89, 0.84,
    0.79, 0.74, 0.67, 0.61, 0.54,
  ],
  [
    1, 1, 1, 1, 1, 1, 1, 1.08, 1.05, 0.98, 0.98, 0.94, 0.98, 1.03, 0.98, 0.94,
    0.86, 0.83, 0.74, 0.7, 0.62,
  ],
  [
    1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.1, 1.1, 1.13, 1.11, 1.1, 1.05, 0.99, 0.92,
    0.87, 0.79, 0.7,
  ],
];
const colors = [
  [205, 177, 229],
  [179, 153, 226],
  [155, 130, 212],
  [133, 105, 202],
  [115, 91, 192],
  [93, 73, 163],
  [73, 56, 146],
  [48, 37, 108],
];
const ridges = lines.map((l, i) =>
  Array.from({ length: W }, (_, x) => {
    const a = (x / W) * 20,
      j = Math.floor(a);
    return (
      H *
      (l[j] +
        (a - j) * (l[j + 1] - l[j]) +
        (fbm(x / 85, 77 * i) - 0.5) * (i < 3 ? 0.155 : 0.081))
    );
  }),
);
const trees = ridges.map((l) => l.slice());
for (let i = 3; i < 8; i++) {
  for (let x = 0; x < W; x += 1 + Math.floor(rand() * Math.pow(1.75, i - 2))) {
    let h =
      [0, 0, 0, 9, 17, 32, 62, 130][i] *
      (rand() ** 2 + 0.19) *
      (0.44 + 0.65 * noise(x / 76, i * 19));
    if (i === 7 && x > W * 0.88) h *= 1.55;
    for (let y = 0; y < h; y++) {
      let r = Math.floor(h * 0.169 * (y / h) ** 0.82 * (0.48 + 0.52 * rand()));
      for (let j = Math.max(0, x - r); j <= Math.min(W - 1, x + r); j++)
        trees[i][j] = Math.min(
          trees[i][j],
          ridges[i][x] - h + y + rand() * h * 0.079,
        );
    }
  }
}
for (let x = 0; x < W; x++)
  for (let y = 0; y < H; y++) {
    let u = x / W,
      v = y / H,
      d = Math.hypot(x - W * 0.745, y - H * 0.37);
    let c = mix([176, 161, 244], [255, 226, 226], v * 1.75);
    let light = Math.exp(-d / 560);
    let cloud = fbm(u * 9, v * 16 + u * 1.4);
    c = mix(c, [255, 240, 249], (cloud - 0.46) * 1.48);
    c = mix(c, [255, 206, 157], light * 1.26);
    c = mix(c, [255, 246, 202], Math.exp(-d / 173));
    c = mix(c, [255, 253, 232], clamp(53 - d));
    for (let i = 0; i < 8; i++) {
      if (y < trees[i][x]) continue;
      let a = (y - ridges[i][x]) / H;
      c = mix(colors[i], [255, 217, 200], light * Math.max(0, 1 - i * 0.188));
      let mist = fbm(u * 10, v * 8 + 7 * i) - 0.45;
      c = mix(
        c,
        [232, 210, 255],
        (a * 1.23 + mist * 0.45) * (i === 7 ? 0.19 : 1),
      );
    }
    c = mix(
      c,
      mix([237, 234, 255], [244, 240, 255], v),
      1 / (1 + Math.exp((u - 0.411) * 14)),
    );
    let grain =
      (rand() + rand() + rand() - 1.5) * (3 + clamp(u * 2 - 0.5) * 14);
    for (let i = 0; i < 3; i++)
      pixels[(y * W + x) * 3 + i] = Math.min(255, Math.max(0, c[i] + grain));
  }
const birds = [
  [1850, 164, 1],
  [1896, 142, 0.63],
  [1964, 122, 0.94],
  [2010, 143, 0.46],
  [1928, 184, 0.69],
  [1798, 184, 0.56],
  [2040, 98, 0.53],
];
let svg =
  '<svg width="3000" height="630" xmlns="http://www.w3.org/2000/svg">' +
  birds
    .map(
      ([x, y, s]) =>
        '<path transform="translate(' +
        x +
        " " +
        y +
        ") scale(" +
        s +
        ') rotate(-10)" fill="#574686" d="M-19 -6Q-6 -6 0 0Q7 -8 18 -8Q5 -3 0 5Q-7 -2 -19 -6"/>',
    )
    .join("") +
  "</svg>";
sharp(pixels, { raw: { width: W, height: H, channels: 3 } })
  .composite([{ input: Buffer.from(svg) }])
  .webp({ quality: 92 })
  .toFile("public/dawn.webp");
