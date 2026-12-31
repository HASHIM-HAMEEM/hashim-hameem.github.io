// Workbook still lifes. Keep both objects on a single plane so location is unambiguous.
const ink = "#18364a",
  blue = "#628f9e",
  amber = "#eead45",
  linen = "#fff6df",
  red = "#c35641";
const path = (d, c = linen) => `<path d="${d}" fill="${c}"/>`;
const rect = (x, y, w, h, c = linen, k = 5) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${k}" fill="${c}"/>`;
const dot = (x, y, r, c = ink) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const place = (art, x, y, s = 1, a = 0) =>
  `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})">${art}</g>`;
const motion = (art) => `<g class="arrive">${art}</g>`;
const car =
  rect(-84, -79, 168, 71, blue, 27) + rect(-71, -69, 142, 47, "#d4e7e5", 13);
const hood =
  rect(-92, -28, 184, 59, blue, 16) +
  rect(-80, 21, 25, 23, ink) +
  rect(55, 21, 25, 23, ink) +
  rect(-95, 15, 190, 12, linen) +
  dot(-64, -5, 12, amber) +
  dot(64, -5, 12, amber) +
  rect(-34, -9, 68, 15, ink);
const cat =
  path(
    "M-21 13 Q-26 -5 -22 -21 L-11 -13 Q0 -17 11 -13 L22 -21 Q28 10 15 16 L-4 20Z",
    amber,
  ) +
  dot(-10, 0, 1) +
  dot(10, 0, 1) +
  path("M-2 6h4l-2 2z M-14 7l-14 -3m14 6l-14 3m42 -6l14 -3m-14 6l14 3", ink);
const boy =
  rect(-29, -55, 58, 61, amber, 13) +
  path("M-27 -2H27L24 49H5L0 10L-5 49H-24Z", blue) +
  rect(-27, 47, 22, 9, ink) +
  rect(4, 47, 22, 9, ink) +
  dot(0, -73, 25, "#d7956c") +
  path("M-25 -72Q-31 -101 -2 -101Q28 -104 25 -73L8 -87Q-7 -72 -25 -72Z", ink) +
  dot(-9, -70, 1) +
  dot(9, -70, 1) +
  path("M-5 -60q6 5 11 0", "none") +
  path("M-20 -39v26m40-26v26", "none");
const teacher =
  boy +
  rect(-20, -76, 16, 13, "none") +
  rect(4, -76, 16, 13, "none") +
  path("M-4 -71H4M-16 -51L0 -32L16 -51M0 -32V-3", "none") +
  rect(-42, -27, 32, 38, red);
const closed =
  rect(-58, -17, 116, 36, red) +
  rect(-53, -9, 111, 19) +
  path("M40 -11v34l-6 -6 -6 6v-34Z", amber);
const phone =
  rect(-27, -49, 54, 98, ink, 9) +
  rect(-21, -39, 42, 63, blue) +
  dot(0, 36, 4, linen) +
  path("M-13 0L10 -25M-12 12L0 -1", "none");
const shirt = path(
  "M-16 -46L-43 -37L-58 -8L-37 4L-28 -10V46H28V-10L37 4L58 -8L43 -37L16 -46Q0 -17 -16 -46Z",
);
const screen =
  rect(-9, 18, 18, 24, ink) +
  rect(-30, 42, 60, 5, ink) +
  rect(-58, -46, 116, 73, ink) +
  rect(-53, -41, 106, 60, "#89bfcd") +
  path("M-38 -20L-23 -35M-39 -5L-27 -17", "none");
const pair = (right, left) =>
  place(left, 98, 128) + place(motion(right), 291, 128);
const scenes = [
  rect(99, 81, 191, 104, "#86503b", 15) +
    place(
      motion(
        rect(-61, -32, 122, 64, "#bdd4ac") +
          rect(-54, -25, 108, 50, "none") +
          dot(0, 0, 19, "#6e977a") +
          '<text x="-9" y="10" font-size="28" fill="white" stroke="none">$</text>',
      ),
      207,
      82,
      1,
      -18,
    ) +
    rect(98, 106, 192, 89, "#a46345", 11) +
    rect(239, 134, 55, 30, "#81452d", 12) +
    dot(254, 149, 6, amber),
  path("M72 114Q192 101 319 117L304 184Q198 208 80 182Z", "#ba7561") +
    path(
      "M72 112Q86 127 79 180Q160 163 304 184Q294 135 319 116Q185 85 72 112Z",
      "#f0c08e",
    ) +
    motion(
      path("M118 84Q230 112 279 111", "none") +
        path("M193 99Q227 65 244 79Q229 104 193 99Z", "#5c927b") +
        dot(123, 79, 31, red) +
        path(
          "M101 61Q103 101 136 85Q153 63 125 62Q108 62 119 75L128 69",
          "none",
        ),
    ),
  place(car + motion(cat) + hood, 194, 146, 1.2),
  place(
    rect(-97, -56, 194, 133, ink) +
      rect(-96, -57, 190, 120) +
      rect(-100, -72, 195, 123, blue) +
      rect(-70, -50, 102, 27, linen) +
      path("M-85 -70V50", "none") +
      place(
        motion(
          rect(-76, -7, 152, 14, amber) +
            path("M-76 -7L-99 0L-76 7Z") +
            rect(62, -7, 17, 14, red),
        ),
        16,
        -3,
        1,
        -23,
      ),
    185,
    126,
    1,
    -8,
  ),
  place(car + hood, 225, 124, 0.89) + place(motion(teacher), 124, 139, 1.22),
  place(
    motion(
      dot(0, 0, 24, linen) +
        path(
          "M0 -12L11 -4L7 9H-7L-11 -4Z M0 -12V-23M11 -4L23 -8M-11 -4L-23 -8M7 9L16 17M-7 9L-16 17",
          ink,
        ),
    ),
    205,
    165,
  ) + place(boy, 177, 144, 1.17),
  pair(place(phone, 0, 0, 0.73), place(phone, 0, 0, 1.29)),
  pair(place(boy, 0, 29, 0.77), place(boy, 0, 1, 1.25)),
  pair(
    rect(-58, -39, 116, 75, ink) +
      rect(-52, -34, 104, 60, blue) +
      rect(-69, 33, 138, 8, linen),
    rect(-51, -50, 103, 86, "#dbd4c3") +
      rect(-43, -42, 86, 61, ink, 10) +
      rect(-60, 38, 120, 14),
  ),
  pair(
    path(
      "M0 -18Q30 -35 62 -21V37Q36 21 0 36Q-23 21 -62 37V-21Q-31 -34 0 -18Z",
    ) +
      path("M0 -18V35M-45 -6L-13 -4M-45 4L-13 6M14 -4L49 -9M14 6L49 1", "none"),
    closed,
  ),
  pair(
    shirt,
    shirt +
      dot(10, 13, 9, "#906348") +
      dot(-15, -6, 7, "#906348") +
      dot(-6, 22, 3, "#906348") +
      dot(24, -24, 4, "#906348"),
  ),
];
export function scene(i) {
  return `<svg class="studyArt" viewBox="0 0 390 248" stroke="${ink}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><rect width="390" height="248" stroke="none" fill="#f6e9d1"/><ellipse cx="195" cy="202" rx="143" ry="9" stroke="none" fill="#b18e5a" opacity=".18"/>${scenes[i]}</svg>`;
}
