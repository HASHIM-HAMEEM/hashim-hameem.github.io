const icons = {
  book: "M12 6C8 3 5 4 2 4v15q6-1 10 2 4-3 10-2V4q-6-1-10 2v15",
  left: "M15 5l-7 7 7 7",
  right: "M9 5l7 7-7 7",
  expand: "M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6",
  play: "M6 3v18l15-9Z",
  pause: "M7 5v14M17 5v14",
  stop: "M5 5h14v14H5Z",
  replay: "M3 12a9 9 0 1 0 2-6L3 9m0-6v6h6",
  teacher: "M1 9l11-6 11 6-11 6zM5 12v5q7 6 14 0v-5m3-2v8",
  close: "M5 5l14 14M19 5L5 19",
  star: "M12 2l3 6 7 1-5 5 1.2 7L12 18l-6.2 3L7 14 2 9l7-1z",
  check: "M4 12l5 5L20 6",
  listen: "M3 17v-5a9 9 0 0 1 18 0v5M3 14h5v7H5q-2 0-2-2zm18 0h-5v7h3q2 0 2-2z",
  download: "M12 3v12m-5-5 5 5 5-5M3 16v5h18v-5",
  menu: "M4 5h16M4 12h16M4 19h16",
  sound: "M3 9h4l6-5v16l-6-5H3zM16 8q4 4 0 8M19 5q7 7 0 14",
};
export const icon = (name) =>
  `<svg width="23" height="23" viewBox="0 0 24 24" fill="${["star", "play", "stop"].includes(name) ? "currentColor" : "none"}" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${icons[name]}"/></svg>`;
export const $ = (s) => document.querySelector(s),
  $$ = (s) => [...document.querySelectorAll(s)];
export const ar = (s, cl = "") =>
  `<span dir="rtl" lang="ar" class="${cl}">${s}</span>`;
export const btn = (action, label, html, cl = "", attrs = "") =>
  `<button data-do="${action}" aria-label="${label}" title="${label}" class="${cl}" ${attrs}>${html}</button>`;
export const thumb = (name, alt = "") =>
  `<img alt="${alt}" src="pictures/${name}.jpg">`;
export const number = (i) => i.toLocaleString("ar-EG");
export function shuffle(a) {
  let b = [...a];
  for (let k = b.length - 1; k > 0; k--) {
    let j = Math.floor(Math.random() * (k + 1));
    [b[k], b[j]] = [b[j], b[k]];
  }
  return b;
}
export const unique = (a) => [...new Set(a)];
export const clean = (s) => s.replace(/[ً-ْ]/g, "");
export const time = (t) =>
  Math.floor(t / 60) + ":" + String(Math.floor(t % 60)).padStart(2, "0");
export function film(name, extra = "") {
  return `<video muted playsinline preload="none" poster="pictures/${name}.jpg" data-film="${name}" class="${extra}"></video>`;
}
export function animate(explicit = false, root = document) {
  if (!explicit && matchMedia("(prefers-reduced-motion: reduce)").matches)
    return;
  for (let video of root.querySelectorAll("video")) {
    if (!video.getAttribute("src"))
      video.src = "films/" + video.dataset.film + ".mp4";
    video.muted = true;
    video.currentTime = 0;
    video.play().catch(() => {
      if (video.error) {
        video.removeAttribute("src");
        video.load();
      }
    });
  }
}
export const storage = {
  get(key, fallback) {
    try {
      return (
        JSON.parse(localStorage.getItem("cinema.a1.workbook." + key)) ??
        fallback
      );
    } catch {
      return fallback;
    }
  },
  set(key, val) {
    try {
      localStorage.setItem("cinema.a1.workbook." + key, JSON.stringify(val));
      return true;
    } catch {
      return false;
    }
  },
};
