import {
  $,
  $$,
  icon,
  ar,
  btn,
  animate,
  film,
  thumb,
  storage,
  time,
  shuffle,
  number,
} from "./ui.js";
import { createPlayer } from "./player.js";
import { makePractice, help } from "./practice.js?v=3";
import { opening } from "./opening.js?v=3";
import { gallery } from "./gallery.js";

const header = $("header"),
  main = $("main"),
  foot = $("footer"),
  dialog = $("dialog");
const progress = storage.get("progress", {}),
  chapters = {
    1: "Opening pages",
    10: "Preparation to Arabic",
    20: "Pronunciation",
    42: "Vocabulary and structures",
    66: "Making acquaintance",
    74: "Notes",
  };
let pages,
  idx,
  n,
  data,
  tasks,
  tab = 0,
  activity,
  loadNo = 0,
  timer;
function notify(s) {
  const box = $("#notice");
  box.textContent = s;
  box.hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => (box.hidden = true), 4000);
}
const player = createPlayer(
  (pos, len) => {
    if (!$("#timer")) return;
    const elapsed = time(Math.max(0, pos)) + " / " + time(len);
    if ($("#timer").textContent !== elapsed) $("#timer").textContent = elapsed;
    const meter = $("#meter"),
      count = Math.round((meter.children.length * pos) / len);
    if (meter.dataset.count != count) {
      meter.dataset.count = count;
      Array.from(meter.children).forEach((x, i) =>
        x.classList.toggle("elapsed", i < count),
      );
    }
  },
  () => displayPlay(false),
  notify,
);
function displayPlay(yes) {
  if ($("#halt")) $("#halt").hidden = !yes;
  const b = $("#play");
  if (b) {
    b.innerHTML =
      icon(yes ? "stop" : "play") +
      "<span>" +
      (yes ? "Stop" : b.dataset.caption) +
      "</span>";
    b.setAttribute("aria-label", yes ? "Stop" : b.dataset.caption);
  }
}
function play(seq, onTick) {
  if (!seq?.length) return;
  $("#notice").hidden = true;
  player.play(seq, onTick);
  displayPlay(true);
}
const range = (p) => p.n + (p.end !== p.n ? "–" + p.end : "");
const progressKey = () => tasks[tab]?.progressKey ?? tab;
const saved = () => progress[n]?.[progressKey()] || [];
function credit(i = 0) {
  if (!progress[n]) progress[n] = {};
  let a = (progress[n][progressKey()] ??= []);
  if (!a.includes(i)) {
    a.push(i);
    storage.set("progress", progress);
  }
  showProgress();
}
function showProgress() {
  const b = $("#stars");
  if (!b) return;
  let count = saved().length,
    limit = activity.total?.() || 1;
  b.innerHTML = icon("star") + " " + count + " / " + limit;
  b.setAttribute("aria-label", count + " of " + limit + " practiced");
  if (limit === count) $(".tabs .active")?.classList.add("complete");
}
function clear() {
  player.stop();
  $$("main video").forEach((video) => video.pause());
  activity?.destroy?.();
  activity = null;
  main.innerHTML = "";
  foot.innerHTML = "";
  header.innerHTML = "";
  $("#notice").hidden = true;
}
function go(i) {
  if (pages[i]) location.hash = pages[i].n;
}
async function json(path) {
  const r = await fetch(path + "?v=3");
  if (!r.ok) throw Error(path);
  return r.json();
}
function pageNumber(value) {
  return Number(
    value.trim().replace(/[٠-٩۰-۹]/gu, (d) => String(d.charCodeAt(0) & 15)),
  );
}
async function openPage() {
  const stamp = ++loadNo;
  if (dialog.open) dialog.close();
  clear();
  try {
    pages ||= await json("contents.json");
    let route = location.hash.slice(1);
    try {
      route = decodeURIComponent(route);
    } catch {
      route = "1";
    }
    const [page, action] = route.split("/");
    const number = pageNumber(page) || 1;
    idx = pages.findIndex((p) => number >= p.n && number <= p.end);
    if (idx < 0) idx = 0;
    n = pages[idx].n;
    const content = await json("pages/" + n + ".json");
    if (stamp !== loadNo) return;
    data = content;
    document.title = data.en + " · Starter A1 · " + range(pages[idx]);
    tasks = data.tasks || [];
    if (data.type === "gallery")
      tasks = [
        ["Explore", "اُنْظُرْ وَاسْتَمِعْ", "Look and listen."],
        [
          "Repeat",
          "اُنْظُرْ وَاسْتَمِعْ وَكَرِّرْ",
          "Look, listen and repeat.",
        ],
        ["Say", "اُنْظُرْ وَقُلْ", "Look and say."],
        [
          "Listen & find",
          "اِسْتَمِعْ وَضَعْ عَلَامَةَ (✓) فِي الْمُرَبَّعِ الْمُنَاسِبِ",
          "Listen. Put a check (✓) in the correct box.",
        ],
        ["Memory", "تَذَكَّرْ", "Find the matching pairs."],
      ].map(([title, prompt, hint]) => ({ title, prompt, hint }));
    if (data.type === "intro")
      tasks = [{ title: "Section overview", prompt: data.ar }];
    const target = tasks.findIndex((t) => t.title.toLowerCase() === action);
    setup(
      target >= 0 ? target : number > n ? data.secondTab || 0 : 0,
      number > n ? data.divide : 0,
      number > n,
    );
  } catch (e) {
    console.error(e);
    main.innerHTML =
      '<div class="loading">This page could not load. ' +
      btn("retry", "Retry", "Retry", "primary") +
      "</div>";
  }
}
function setup(t = 0, start = 0, second = false) {
  clear();
  tab = t;
  const built = data.type === "cinema",
    front = data.type === "front",
    p = pages[idx],
    task = tasks[tab];
  document.body.className = built ? "embedded" : data.type || "practice";
  header.innerHTML = `<div class="booknav">${btn("menu", "Contents", icon("book") + "<strong>Starter A1</strong>", "brand")}
 ${btn("prev", "Previous page", icon("left"), "", idx === 0 ? "disabled" : "")}
 ${btn("menu", "Go to page", "<span>" + range(p) + "</span>", "folio")}
 ${btn("next", "Next page", icon("right"), "", idx === pages.length - 1 ? "disabled" : "")}</div>
 ${front ? "" : built ? ar(data.ar, "embedded-name") : `<nav class="tabs" aria-label="Activities">${tasks.map((v, i) => btn("tab:" + i, v.title, v.title, i === tab ? "active" : "", i === tab ? 'aria-current="step"' : "")).join("")}</nav>`}
 <div class="tools">${built || front ? "" : `<span id="stars"></span>${btn("teacher", "Teacher guide", icon("teacher") + "<span>Teacher</span>")}`}${btn("fullscreen", "Full screen", icon("expand"))}</div>`;
  if (front) {
    window.scrollTo(0, 0);
    activity = opening({
      data,
      n,
      main,
      second,
      step: (delta) => go(idx + delta),
    });
    return;
  }
  if (built) {
    main.innerHTML = `<iframe src="cinema/${n}/" title="${data.en}" allow="fullscreen; autoplay"></iframe>`;
    return;
  }
  $(".tabs .active")?.scrollIntoView({ inline: "center", block: "nearest" });
  const ctx = {
    data,
    n,
    task,
    tab,
    main,
    play,
    stop: () => player.stop(),
    notify,
    credit,
    saved,
    start,
    setup,
    advance,
    modal,
    goPage: (q) => (location.hash = q),
  };
  activity =
    data.type === "intro"
      ? intro(ctx)
      : data.type === "gallery"
        ? gallery(ctx)
        : makePractice(ctx);
  const caption = activity.caption || "Play all",
    audio = data.a.length;
  foot.innerHTML = `${activity.playAll ? btn("all", caption, "", "mainplay", `id="play" data-caption="${caption}"`) : audio ? btn("all", "Stop", icon("stop"), "mainplay", 'id="halt" hidden') : ""}
 ${audio ? `<span id="meter" aria-hidden="true">${Array.from({ length: 104 }, (_, i) => `<i style="height:${13 + 64 * (Math.cos(i * 1.2) * Math.sin(i * 0.47)) ** 2}%"></i>`).join("")}</span><small id="timer">–:––</small>${btn("speed", "Change speed", player.rate + "×", "speed")}${btn("audio", "Book audio", icon("listen") + "<span>Book audio</span>", "bookaudio")}` : `<span class="quiet">${icon("book")} ${data.en}</span>`}
 ${btn("advance", tab === tasks.length - 1 ? "Next page" : "Next activity", (n === 76 ? "Contents" : tab === tasks.length - 1 ? "Next page" : "Continue") + icon("right"), "advance")}`;
  displayPlay(false);
  activity.render();
  showProgress();
  main.scrollTop = 0;
  window.scrollTo(0, 0);
}
function advance() {
  if (tab + 1 < tasks.length) setup(tab + 1);
  else if (idx + 1 < pages.length) go(idx + 1);
  else contents();
}
function modal(title, html) {
  dialog.innerHTML = `<div class="modalhead"><h2>${title}</h2>${btn("close", "Close", icon("close"))}</div><div class="modalbody">${html}</div>`;
  dialog.showModal();
  dialog.scrollTop = 0;
}
function contents() {
  player.stop();
  modal(
    "Starter A1",
    `<form><label for="jump">Go to page</label> <input id="jump" type="text" inputmode="numeric" maxlength="3" pattern="[0-9٠-٩۰-۹]+" required aria-describedby="jump-range" value="${n}"><button class="primary">Go</button></form><small id="jump-range">Pages 1–76 · ١–٧٦</small>` +
      pages
        .map(
          (p, i) =>
            (chapters[p.n] ? `<h3>${chapters[p.n]}</h3>` : "") +
            btn(
              "jump:" + p.n,
              p.en,
              `<b>${range(p)}</b><span>${p.en}</span>${ar(p.ar)}${progress[p.n] ? icon("star") : ""}`,
              "row " + (i === idx ? "selected" : ""),
            ),
        )
        .join(""),
  );
  const jump = $("#jump");
  jump.oninput = () => jump.setCustomValidity("");
  if (matchMedia("(pointer:fine)").matches) jump.select();
  $("dialog form").onsubmit = (e) => {
    e.preventDefault();
    const value = pageNumber(jump.value);
    if (!Number.isInteger(value) || value < 0 || value > pages.at(-1).end) {
      jump.setCustomValidity("Choose a page from 1 to 76.");
      jump.reportValidity();
      return;
    }
    navigate(value || 1);
  };
}
function navigate(num) {
  dialog.close();
  if (+location.hash.slice(1) === num) openPage();
  else location.hash = num;
}
function guide() {
  player.stop();
  const hint = activity.tip || help(tasks[tab], n);
  modal(
    "Teacher guide",
    `<h3>${data.en} · ${range(pages[idx])}</h3>${ar(tasks[tab].prompt, "prompt")}<p>${hint}</p>
 ${data.note ? "<p>" + data.note + "</p>" : ""}<p>Stars show practice in this activity. They stay on this browser. Speaking and handwriting are for you to check together.</p>
 <p>Use the book icon to jump to any page. The arrow buttons turn pages. Continue opens the next activity.</p>
 <a href="https://online.attakallum.com/sb1/${n}" target="_blank" rel="noopener noreferrer">Original reader · sign-in required ↗</a>`,
  );
}
function audioMenu() {
  player.stop();
  modal(
    "Book audio",
    "<p>Attakallum · Starter A1 · Student’s Book</p>" +
      data.a
        .map((id, i) => {
          const t = tasks.find((t) => t.track === id || t.example === id);
          const name =
            data.type === "gallery"
              ? ["Look and listen", "Listen and repeat", "Listening check"][i]
              : data.type === "intro"
                ? "Section opening"
                : id === 1378
                  ? "Repeat · part 2"
                  : t?.title || "Listen";
          return btn(
            "track:" + id,
            name,
            icon("play") + name + " <small>" + id + "</small>",
            "track",
          );
        })
        .join("") +
      "<p>Original recordings include instructions and pauses. Select 0.8× for slower playback.</p>",
  );
}
function intro({ data }) {
  return {
    tip: "Tap a scene or Listen to hear the section heading. Choose a topic to go to that lesson.",
    render() {
      main.innerHTML = `<section class="opening ${n === 10 ? "first-section" : ""}"><div class="opener">${data.media
        .split(" ")
        .map((m, i) =>
          btn(
            "motion:" + i,
            data.scenes?.[i] || "Play scene " + (i + 1),
            film(m) + (data.scenes && i === 0 ? icon("play") : ""),
          ),
        )
        .join(
          "",
        )}</div><div class="story"><div class="sectionline"><small>SECTION ${n === 10 ? "01" : n === 42 ? "03" : "04"}</small> ${data.section ? ar(data.section, "subheading") : ""}</div>${ar(data.ar, "prompt")}<h1>${data.en}</h1><div class="jumpers">${data.links
        .map((k) => {
          const dest = pages.find((v) => v.n === k);
          const label = ar(dest.ar);
          return btn(
            "jump:" + k,
            "Page " + k + " · " + dest.en,
            n === 10
              ? "<b>" + range(dest) + "</b>" + label + icon("right")
              : label,
          );
        })
        .join(
          "",
        )}</div>${btn("advance", "Begin", "Begin" + icon("right"), "primary")}</div></section>`;
    },
    playAll() {
      credit();
      play([data.intro]);
    },
    caption: "Listen",
    action(key, i) {
      if (key === "motion") {
        credit();
        $$(".opener video").forEach((video) => video.pause());
        animate(true, $$(".opener button")[i]);
        play([data.intro]);
      }
    },
  };
}
document.addEventListener("click", (e) => {
  const el = e.target.closest("button[data-do]");
  if (!el) return;
  const [key, v] = el.dataset.do.split(":"),
    i = Number(v);
  switch (key) {
    case "menu":
      return contents();
    case "retry":
      return openPage();
    case "prev":
      return go(idx - 1);
    case "next":
      return go(idx + 1);
    case "jump":
      return navigate(i);
    case "advance":
      return advance();
    case "teacher":
      return guide();
    case "audio":
      return audioMenu();
    case "fullscreen":
      return (
        document.fullscreenElement
          ? document.exitFullscreen()
          : document.documentElement.requestFullscreen?.()
      )?.catch(() => notify("Full screen unavailable on this device."));
    case "tab":
      return setup(i);
    case "close":
      return dialog.close();
    case "speed":
      player.toggleSpeed();
      el.textContent = player.rate + "×";
      return;
    case "track":
      dialog.close();
      return play([data.intro || [i]]);
    case "all":
      if (player.active) return player.stop();
      return activity.playAll();
    default:
      activity?.action(key, i, el);
      showProgress();
  }
});
window.addEventListener("hashchange", openPage);
window.addEventListener("pagehide", () => player.stop());
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    player.stop();
    $$("video").forEach((v) => v.pause());
  }
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") player.stop();
  if (dialog.open || /INPUT|TEXTAREA|BUTTON/.test(e.target.tagName)) return;
  if (e.key === "ArrowLeft" || e.key === "ArrowRight")
    activity?.step?.(e.key === "ArrowLeft" ? 1 : -1);
});
openPage();
