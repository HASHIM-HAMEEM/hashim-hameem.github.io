import { $, $$, icon, ar, btn, animate, film, storage, time } from "./ui.js";
import { createPlayer } from "./player.js";
import { workbook } from "./work.js";
import { opening } from "./opening.js?v=3";

const header = $("header"),
  main = $("main"),
  foot = $("footer"),
  dialog = $("dialog");
const progress = storage.get("progress", {}),
  chapters = {
    1: "Opening pages",
    10: "Preparation to Arabic",
    20: "Pronunciation",
    36: "Vocabulary and structures",
    56: "Making acquaintance",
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
function studentPage() {
  if (n <= 19) return n - (n % 2);
  if (n <= 35)
    return (
      {
        22: 22,
        23: tab ? 24 : 23,
        24: 25,
        25: tab ? 26 : 24,
        26: tab >= 2 ? 28 : 27,
        27: tab ? 30 : 29,
        28: tab === 3 ? 32 : 31,
        29: 33,
        30: 34,
        31: tab ? 36 : 35,
        32: 36,
        33: tab === 2 ? 38 : 36,
        34: tab === 2 ? 40 : 39,
        35: 40,
      }[n] || 20
    );
  return (
    {
      50: tab ? 57 : 56,
      52: 58,
      53: 60,
      54: tab === 3 ? 64 : 62,
      55: tab ? 65 : 64,
      56: 66,
      58: 68,
      59: 70,
      60: 72,
    }[n] || n + 6
  );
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
  $(".soundbtn")?.classList.toggle("running", yes);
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
  delete main.dataset.ready;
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
    document.title = data.en + " · Starter A1 Workbook · " + range(pages[idx]);
    tasks = data.tasks || [];
    if (data.type === "intro")
      tasks = [{ title: "Section overview", prompt: data.ar }];
    const target =
      action && tasks[Number(action) - 1] ? Number(action) - 1 : -1;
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
  const front = data.type === "front",
    p = pages[idx],
    task = tasks[tab];
  document.body.className = data.type || "practice";
  header.innerHTML = `<div class="booknav">${btn("menu", "Contents", icon("book") + "<strong>A1 Workbook</strong>", "brand")}
 ${btn("prev", "Previous page", icon("left"), "", idx === 0 ? "disabled" : "")}
 ${btn("menu", "Go to page", "<span>" + range(p) + "</span>", "folio")}
 ${btn("next", "Next page", icon("right"), "", idx === pages.length - 1 ? "disabled" : "")}</div>
 ${front ? "" : `<nav class="tabs" aria-label="Activities">${tasks.map((v, i) => btn("tab:" + i, v.title, v.title, i === tab ? "active" : "", i === tab ? 'aria-current="step"' : "")).join("")}</nav>`}
 <div class="tools">${front ? "" : `<span id="stars"></span>${btn("teacher", "Teacher guide", icon("teacher") + "<span>Teacher</span>")}`}${btn("fullscreen", "Full screen", icon("expand"))}</div>`;
  if (front) {
    window.scrollTo(0, 0);
    activity = opening({
      data,
      n,
      main,
      second,
      step: (delta) => go(idx + delta),
    });
    main.dataset.ready = String(n);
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
  activity = data.type === "intro" ? intro(ctx) : workbook(ctx);
  const caption = activity.caption || "Play all",
    audio = task.track;
  foot.innerHTML = `${activity.playAll ? btn("all", caption, "", "mainplay", `id="play" data-caption="${caption}"`) : audio ? btn("all", "Stop", icon("stop"), "mainplay", 'id="halt" hidden') : ""}
 ${audio ? `<span id="meter" aria-hidden="true">${Array.from({ length: 104 }, (_, i) => `<i style="height:${13 + 64 * (Math.cos(i * 1.2) * Math.sin(i * 0.47)) ** 2}%"></i>`).join("")}</span><small id="timer">–:––</small>${btn("speed", "Change speed", player.rate + "×", "speed")}${btn("audio", "Book audio", icon("listen") + "<span>Book audio</span>", "bookaudio")}` : `<span class="quiet">${icon("book")} ${data.en}</span>`}
 ${btn("advance", tab === tasks.length - 1 ? (n === 60 ? "Contents" : "Next page") : "Next activity", (n === 60 && tab === tasks.length - 1 ? "Contents" : tab === tasks.length - 1 ? "Next page" : "Continue") + icon("right"), "advance")}`;
  displayPlay(false);
  activity.render();
  showProgress();
  main.dataset.ready = String(n) + (tab ? "/" + (tab + 1) : "");
  main.scrollTop = 0;
  window.scrollTo(0, 0);
}
function routeTab(i) {
  history.replaceState(null, "", "#" + n + (i ? "/" + (i + 1) : ""));
  setup(i);
}
function advance() {
  if (tab + 1 < tasks.length) routeTab(tab + 1);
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
    "Starter A1 Workbook",
    `<form><label for="jump">Go to page</label> <input id="jump" type="text" inputmode="numeric" maxlength="3" pattern="[0-9٠-٩۰-۹]+" required aria-describedby="jump-range" value="${n}"><button class="primary">Go</button></form><small id="jump-range">Pages 1–60 · ١–٦٠</small><p><a href="https://hashim-hameem.github.io/starter-a1/" target="_blank" rel="noopener">Student’s Book ↗</a></p>` +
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
      jump.setCustomValidity("Choose a page from 1 to 60.");
      jump.reportValidity();
      return;
    }
    navigate(value || 1);
  };
}
function navigate(num) {
  dialog.close();
  if (location.hash.slice(1) === String(num)) openPage();
  else location.hash = num;
}
function guide() {
  player.stop();
  const hint = activity.tip || tasks[tab].hint;
  modal(
    "Teacher guide",
    `<h3>${data.en} · ${range(pages[idx])}</h3>${ar(tasks[tab].prompt, "prompt")}<p>${hint}</p>
 ${data.note ? "<p>" + data.note + "</p>" : ""}<p>Stars show practice in this activity. They stay on this browser. Speaking and handwriting are for you to check together.</p>
 <p>Use the book icon to jump to any page. The arrow buttons turn pages. Continue opens the next activity.</p>
 <p><a href="https://hashim-hameem.github.io/starter-a1/#${studentPage()}" target="_blank" rel="noopener">Student’s Book ↗</a></p><a href="https://online.attakallum.com/wb1/${n}" target="_blank" rel="noopener noreferrer">Original reader · sign-in required ↗</a>`,
  );
}
function audioMenu() {
  player.stop();
  modal(
    "Book audio",
    "<p>Attakallum · Starter A1 · Workbook</p>" +
      data.a
        .map((id, i) => {
          const t = tasks.find((t) => t.track === id || t.example === id);
          const name = t.title;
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
    tip: "Tap any still to play the silent film. Choose a topic to open the corresponding exercise.",
    render() {
      main.innerHTML = `<section class="opening first-section"><div class="opener">${data.media
        .split(" ")
        .map((v, i) =>
          btn(
            "motion:" + i,
            "Play scene " + (i + 1),
            film(v) + (i === 0 ? icon("play") : ""),
          ),
        )
        .join(
          "",
        )}</div><div class="story"><div class="sectionline"><small>SECTION 0${[10, 20, 36, 56].indexOf(n) + 1}</small>${ar(data.section, "subheading")}</div>${ar(data.ar, "prompt")}<h1>${data.en}</h1><div class="jumpers">${data.links.map(([k, label, seq, dest]) => btn("jump:" + (dest || k), "Page " + k + " · " + label, "<b>" + k + "</b>" + ar(label) + icon("right"))).join("")}</div>${btn("advance", "Begin", "Begin" + icon("right"), "primary")}</div></section>`;
    },
    action(key, i) {
      if (key === "motion") {
        credit();
        $$(".opener video").forEach((v) => v.pause());
        animate(true, $$(".opener button")[i]);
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
      return navigate(v);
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
      return routeTab(i);
    case "close":
      return dialog.close();
    case "speed":
      player.toggleSpeed();
      el.textContent = player.rate + "×";
      return;
    case "track":
      dialog.close();
      if (tasks[tab].track !== i)
        routeTab(tasks.findIndex((t) => t.track === i));
      return activity.playAll();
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
