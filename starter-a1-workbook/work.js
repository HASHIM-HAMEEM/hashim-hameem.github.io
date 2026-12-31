import {
  $,
  $$,
  btn,
  ar,
  icon,
  number,
  film,
  animate,
  thumb,
  storage,
} from "./ui.js";
import { scene } from "./scenes.js";

const escape = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const normal = (s) =>
  s
    .normalize("NFC")
    .replace(/[ـً-ْٰ،.؟؛!\s]/gu, "")
    .replace(/[٠-٩۰-۹]/gu, (d) => String(d.charCodeAt(0) & 15));
const isSame = (s, t) => normal(s) === normal(t);
const keyRows = ["ضصثقفغعهخحجد", "شسيبلاتنمكط", "ئءؤرلىةوزظ", "أإآًٌٍَُِّْ"];
const tap = (key, label, cl = "", attrs = "") =>
  btn(key, label, label, cl, attrs);
const tile = (key, label, cl = "", attrs = "") =>
  btn(key, label, ar(label), cl, attrs);
const symbols = [
  "One dot above",
  "One below",
  "Two above",
  "Two below",
  "Three above",
  "No dots",
];

const dotSign = (i) =>
  `<span class="dotSample d${i}" aria-hidden="true"><i></i></span><small>${symbols[i]}</small>`;
function attachPad(canvas, state, touch) {
  const c = canvas.getContext("2d");
  let path;
  function paint() {
    c.clearRect(0, 0, canvas.width, canvas.height);
    c.lineCap = "round";
    c.lineJoin = "round";
    c.strokeStyle = "#08273d";
    c.lineWidth = 9;
    for (const line of state.lines) {
      c.beginPath();
      c.moveTo(...line[0]);
      for (const p of line) c.lineTo(...p);
      c.lineTo(line.at(-1)[0] + 0.25, line.at(-1)[1]);
      c.stroke();
    }
  }
  function add(e) {
    const box = canvas.getBoundingClientRect();
    path.push([
      ((e.clientX - box.left) * canvas.width) / box.width,
      ((e.clientY - box.top) * canvas.height) / box.height,
    ]);
    paint();
  }
  canvas.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    path = [];
    state.lines.push(path);
    add(e);
    touch();
  };
  canvas.onpointermove = (e) => {
    if (path && canvas.hasPointerCapture(e.pointerId)) add(e);
  };
  canvas.onlostpointercapture = () => {
    path = null;
  };
  paint();
}

export function workbook(ctx) {
  const {
    main,
    data,
    n,
    task: t,
    tab,
    play,
    stop,
    credit,
    saved,
    advance,
    notify,
  } = ctx;
  const { rows, kind, given = [], track } = t;
  const listen = kind === "listen",
    grid = kind === "mark" || kind === "read",
    written = ["text", "split", "join"].includes(kind);
  const name = "page." + n + "." + tab;
  const total = () => rows.length - given.length;
  const done = (i) => given.includes(i) || saved().includes(i);
  const liveIndex = () => rows.findIndex((_, i) => !done(i));
  let i = Math.max(0, liveIndex()),
    chosen = [],
    bad = -1,
    state = "",
    attempts = 0,
    text = "",
    question = -1,
    preferKeys = storage.get("keys", false);
  let set = new Set(given),
    stopped = false,
    pad = { lines: [] },
    guide = true,
    revealed = false;
  // Repeated beginnings can take either ending once, in either order.
  const matches = storage.get(name + ".matches", {});
  const expected = () => {
    const r = rows[i];
    if (kind !== "match" || !r.also) return [r.a, ...(r.also || [])];
    const other = rows.findIndex(
      (row, j) => j !== i && row.q === r.q && done(j),
    );
    return other < 0
      ? r.also
      : r.also.filter((a) => a !== (matches[other] || rows[other].a));
  };
  const copies = storage.get(name + ".copies", {});
  const heading = `<div class="lessonHead"><div><small class="eyebrow">Exercise ${t.no}<span> / </span>${data.en}</small><p>${t.hint}</p></div>${ar(t.prompt, "directions")}</div>`;
  function navigate(j, withSound = false, follow = false) {
    if (j < 0 || j >= rows.length) return;
    if (!follow) stop();
    i = j;
    chosen = [];
    bad = -1;
    state = "";
    attempts = 0;
    text = "";
    question = -1;
    pad = { lines: [] };
    revealed = false;
    render();
    if (withSound && track) replay();
  }
  const items = () => rows[i].options || t.bank;
  function onscreen() {
    let keys = rows[i].digits
      ? ["٠١٢٣٤٥٦٧٨٩"]
      : rows[i].pair
        ? ["٠١٢٣٤٥٦٧٨٩", ...keyRows]
        : keyRows;
    return `<div class="keyset" dir="rtl" ${preferKeys ? "" : "hidden"}>${keys.map((row) => "<div>" + [...row].map((k) => btn("letter:" + k.codePointAt(0), k, ar(/[ً-ْ]/.test(k) ? "ـ" + k : k))).join("") + "</div>").join("")}<div>${tap("backspace", "Delete") + tap("space", "Space") + tap("empty", "Clear")}</div></div>`;
  }
  const explanation = () =>
    t.model
      ? `<div class="model"><small>Example</small>${ar(t.model)}</div>`
      : "";
  function series() {
    if (!t.series && !t.rows[i].pair && kind !== "order") return "";
    let k = -1;
    const terms = t.series || [
      ...(kind === "order" && n === 22 ? ["أ"] : []),
      ...rows.map((r) => r.a),
    ];
    return (
      '<div class="chain" dir="rtl">' +
      terms
        .map((s) => {
          if (
            (t.series && !s.includes("…")) ||
            (!t.series && n === 22 && s === "أ")
          )
            return ar(s);
          k++;
          return btn(
            "step:" + k,
            "Item " + (k + 1),
            ar(
              done(k) && (i !== k || state === "right" || given.includes(k))
                ? t.series
                  ? s.replace(/…(?:\s+…)?/, rows[k].a)
                  : rows[k].a
                : t.series
                  ? s
                  : "…",
            ),
            k === i ? "now" : "",
          );
        })
        .join("") +
      "</div>"
    );
  }
  function exerciseGrid() {
    return (
      '<div class="quizGrid ' +
      kind +
      (t.line ? " underline" : "") +
      '" dir="rtl">' +
      rows
        .map((r, j) => {
          const isPicked = kind === "read" ? done(j) : set.has(j);
          return tile(
            "mark:" + j,
            r.q,
            (isPicked ? "marked " : "") + (bad === j ? "retrying" : ""),
            `aria-pressed="${isPicked}" ${given.includes(j) ? "disabled" : ""}`,
          );
        })
        .join("") +
      "</div>"
    );
  }
  function replay() {
    if (!rows[i]?.cue) return;
    play([rows[i].cue]);
    main.querySelector(".soundbtn")?.classList.add("running");
  }
  function listenBody(r) {
    const correct = state === "right" || revealed,
      one = t.no === 1;
    const answer = one ? r.labels[0] : r.labels[r.a];
    let clip = (v) => film(v);
    const replayButton = btn(
      "replay",
      "Replay",
      icon("replay") + "<span>Replay</span>",
      "soundbtn",
    );
    if (one)
      return `<div class="listening solo">
    ${btn("picture", "Play the scene and replay the recording", clip(r.images[0][0]) + icon("play"), "bigPicture")}
    <div class="listenTools">${replayButton}
    <div class="truefalse">${[0, 1].map((v) => btn("answer:" + v, v ? "Cross" : "Tick", icon(v ? "close" : "check") + (v ? "Cross" : "Tick"), "choice " + (bad === v ? "retrying" : correct && r.a === v ? "right" : ""))).join("")}</div>
    ${correct ? (r.a ? '<div class="distinguish"><small>Heard</small>' + ar(r.q, "resultword") + "<small>Picture</small>" + ar(answer, "resultword") + "</div>" : ar(answer, "resultword")) : "<small>Does the word match the picture?</small>"}</div></div>`;
    return `<div class="listenRow">${replayButton}${correct ? ar(t.no === 3 ? answer : r.q, "resultword") : "<small>" + (t.no === 3 ? "Choose the picture you didn’t hear." : "Follow the pictures from right to left.") + "</small>"}</div>
  <div class="listening options length${r.images[0].length}" dir="rtl">${r.images.map((pics, j) => btn("answer:" + j, "Choice " + (j + 1) + " · " + r.labels[j], '<span class="reel">' + pics.map(clip).join("") + "</span><b>" + number(j + 1) + "</b>" + (correct && r.a === j ? icon(t.no === 3 ? "close" : "check") : ""), "choice " + (bad === j ? "retrying" : correct && r.a === j ? "right" : ""))).join("")}</div>`;
  }
  function copyBody(r) {
    return `<div class="writing"><div class="writingModel">${ar(r.q)}<small>Copy ${Math.min((copies[i] || 0) + 1, r.times)} of ${r.times}</small></div>
  <div><div class="paper">${ar(r.a, guide ? "ghost" : "ghost off")}<canvas width="1100" height="370" aria-label="Writing area. Draw, then compare with the model."></canvas></div>
  <div class="padbar">${tap("guide", guide ? "Hide guide" : "Show guide") + tap("undo", "Undo") + tap("erase", "Erase")}</div></div></div>`;
  }
  function wordBox(r) {
    const l = r.initial
      ? "A word starting with " + r.q
      : r.pair
        ? "Number and word"
        : kind === "split"
          ? "Separate the letters"
          : r.open
            ? "Your sentence"
            : "Your answer";
    const v = r.digits ? "numeric" : "text";
    return `<div class="answerBox">
   <label class="writeLine"><input aria-label="${escape(l)}" value="${escape(text)}" dir="rtl" lang="ar" maxlength="180" autocomplete="off" autocorrect="off" spellcheck="false" inputmode="${preferKeys ? "none" : v}" enterkeyhint="done" placeholder="…" >
   ${btn("keyboard", "Arabic keyboard", icon("menu") + ar(r.digits ? "١٢٣" : "أ ب"), "arabicKeys", `aria-expanded="${preferKeys}"`)}</label>
   ${onscreen()}</div>`;
  }
  function pick(r) {
    if (kind === "build") {
      let s = chosen.map((j) => r.options[j]);
      const gaps = [...r.a.replace(/[ً-ْ]/g, "")]
        .map((v, j) => (v === " " ? j : -1))
        .filter((j) => j !== -1);
      for (const pos of gaps) if (s.length >= pos) s.splice(pos, 0, " ");
      return `<div class="assembly">${ar(s.join("") || "…")}${tap("pop", "Undo", "", chosen.length ? "" : "disabled")}</div><div dir="rtl" class="tray">${r.options.map((x, j) => tile("add:" + j, x, "", chosen.includes(j) ? "disabled" : "")).join("")}</div>`;
    }
    const choices = items();
    const options = choices
      .map((opt, j) => {
        const multi = kind === "multi" || kind === "vowels";
        const active = chosen.includes(j);
        const right = state === "right" && active;
        const cl =
          "choice " +
          (bad === j
            ? "retrying"
            : right
              ? "right"
              : active
                ? "picked"
                : kind === "order" &&
                    rows.some((item, k) => done(k) && k !== i && item.a === opt)
                  ? "placed"
                  : "");
        return btn(
          "answer:" + j,
          t.dotGroups ? symbols[j] : opt,
          t.dotGroups ? dotSign(j) : ar(opt),
          cl,
          multi ? `aria-pressed="${active}"` : "",
        );
      })
      .join("");
    return `<div class="tray ${kind} ${t.dotGroups ? "dots" : t.line ? "under" : n === 54 && kind === "order" ? "months" : ""} ${choices.length > 8 ? "many" : ""}" dir="rtl">${options}</div>`;
  }
  function body(r) {
    if (grid) return exerciseGrid();
    if (listen) return listenBody(r);
    if (kind === "copy") return copyBody(r);
    const vis = r.pic
      ? btn(
          "picture",
          "Play scene",
          film(r.pic) + icon("play"),
          "framePic" +
            (r.gray && state !== "right" && !revealed ? " mono" : ""),
        )
      : r.near
        ? `<div class="nearScene" dir="rtl">${r.near.map((v, j) => btn("picture", j ? "There" : "Here", film(v) + ar(j ? "هُنَاكَ" : "هُنَا"), j ? "far" : "near", `style="order:${r.swap ? 1 - j : j}"`)).join("")}</div>`
        : r.art !== undefined
          ? btn("picture", "Replay illustration", scene(r.art), "drawing")
          : "";
    let q = r.q;
    if (r.askOptions) q = "";
    if (kind === "vowels")
      q = r.options
        .map((v, j) => r.q + (chosen.includes(j) ? v[1] : ""))
        .join("   ");
    if (track && state === "right") q += r.a.slice(1);
    if (r.pair) q = "";
    if (state === "right" && kind === "pick" && q.includes("…")) {
      const part = items()[chosen[0]];
      q = r.completed || q.replaceAll("…", part);
      if (part === "وَ") q = q.replaceAll("وَ ", "وَ");
    }
    if (n === 38 && kind === "pick" && state === "right") q = r.a + " " + q;
    if (kind === "double" && state === "right") q = r.a;
    let answer = r.askOptions
      ? `<div class="tray ask" dir="rtl">${r.askOptions.map((w, j) => tile("ask:" + j, w, j === question ? "picked" : "")).join("")}</div>`
      : "";
    return `<div class="bench ${vis ? "illustrated" : ""}">${vis}<div class="questionArea">
  ${track ? btn("replay", "Replay", icon("replay") + "Replay", "soundbtn") : ""}
  ${t.photos ? '<div class="reference">' + t.photos.map((v) => thumb(v)).join("") + "</div>" : ""}
  ${q ? ar(q, "focusText" + (q.length <= 4 ? " glyph" : "")) : ""}
  ${answer}${written ? wordBox(r) : pick(r)}</div></div>`;
  }
  function actions() {
    const ok = state === "right";
    const all = ok && liveIndex() === -1;
    const check =
      kind === "mark" ||
      kind === "build" ||
      written ||
      kind === "multi" ||
      kind === "vowels";
    const label = all
      ? tab === data.tasks.length - 1
        ? n === 60
          ? "Contents"
          : "Next page"
        : "Next exercise"
      : "Next";
    const help =
      !ok &&
      !grid &&
      kind !== "copy" &&
      !listen &&
      kind !== "double" &&
      !revealed &&
      (attempts > 0 || written || kind === "build");
    const hint =
      n === 52 && tab === 3
        ? "Write both adjectives, in order."
        : kind === "read"
          ? "Read aloud and tap each one."
          : kind === "mark"
            ? "Select all that apply."
            : kind === "copy"
              ? "Write on the line. Compare your copy."
              : kind === "multi"
                ? "Choose all that apply."
                : kind === "vowels"
                  ? "Apply all three marks."
                  : rows[i].pair
                    ? "Write the digit and the word."
                    : rows[i].initial
                      ? "Check the first letter together."
                      : rows[i].open
                        ? "Review your sentence with a teacher."
                        : kind === "split"
                          ? "Separate letters with spaces."
                          : kind === "build"
                            ? "Tap letters in order."
                            : rows[i].askOptions
                              ? "Choose a question and write its answer."
                              : "";
    let msg = ok
      ? all
        ? "Exercise complete"
        : kind === "copy" || rows[i].open || rows[i].initial || kind === "read"
          ? "Practised"
          : "Correct"
      : state === "miss"
        ? kind === "mark" && attempts >= 2
          ? "Check the highlighted words again."
          : "Try again"
        : state === "compare"
          ? "Compare with one example"
          : state === "ink"
            ? "Write your copy first."
            : !grid && given.includes(i)
              ? "Example"
              : hint;
    const proceed =
      ok ||
      (!grid && given.includes(i)) ||
      (kind === "read" && liveIndex() === -1);
    const cta = proceed
      ? btn("onward", label, label + icon("right"), "primary")
      : kind === "copy"
        ? tap("copied", "I’ve checked my copy", "primary")
        : check
          ? tap(
              "test",
              state === "compare"
                ? "I’ve reviewed it"
                : rows[i].open || rows[i].initial
                  ? "Compare"
                  : "Check",
              "primary",
            )
          : "";
    const extra =
      ok && !grid
        ? tap("again", "Try again", "muted")
        : help
          ? tap(
              "hint",
              rows[i].open || rows[i].initial ? "Example" : "Show answer",
              "muted",
            )
          : "";
    const model = expected()[0];
    const hintContent =
      revealed &&
      !listen &&
      (!ok || rows[i].open || rows[i].initial) &&
      !(given.includes(i) && written)
        ? ar(
            Array.isArray(model)
              ? model.join("   ")
              : (rows[i].askOptions ? rows[i].q + "  " : "") + model,
            "answerHint",
          )
        : "";
    return `<div class="verify">${hintContent}<div class="bottomLine"><span class="feedback ${state}" role="status">${ok ? icon("check") : ""}${msg}</span>${extra}${cta}</div></div>`;
  }
  function steps() {
    if (grid) return "";
    return `<nav class="ribbon" aria-label="Exercise items">
   ${btn("move:-1", "Previous item", icon("left"), "", i === 0 ? "disabled" : "")}
   <div class="numbers" dir="ltr">${rows.map((v, j) => btn("step:" + j, "Item " + (j + 1) + (given.includes(j) ? " · example" : ""), (listen && t.no === 1 ? thumb(v.images[0][0]) : "") + String(j + 1), (j === i ? "now " : "") + (given.includes(j) ? "sample" : done(j) ? "seen" : ""), j === i ? 'aria-current="true"' : "")).join("")}</div>
   ${btn("move:1", "Next item", icon("right"), "", i === rows.length - 1 ? "disabled" : "")}</nav>`;
  }
  function render() {
    const r = rows[i];
    if (!grid && given.includes(i)) {
      revealed = true;
      if (written) text = r.a;
      if (r.askOptions) question = r.ask;
    }
    main.querySelectorAll("video").forEach((v) => v.pause());
    main.innerHTML = `<section class="exercise k-${kind}">${heading}
  <div class="studio">${explanation()}${series()}${body(r)}${actions()}</div>${steps()}</section>`;
    const box = $(".writeLine input");
    if (box) {
      box.oninput = () => {
        text = box.value;
        clearCheck();
      };
      box.onkeydown = (e) => {
        if (e.key === "Enter" && !e.isComposing) test();
      };
      if (given.includes(i)) box.readOnly = true;
    }
    const rail = $(".numbers");
    const here = rail?.querySelector(".now");
    if (here)
      rail.scrollLeft =
        here.offsetLeft - (rail.clientWidth - here.clientWidth) / 2;
    if (kind === "copy") attachPad($("canvas"), pad, clearCheck);
  }
  function clearCheck() {
    if (!state && !revealed) return;
    revealed = false;
    state = "";
    $(".verify").outerHTML = actions();
  }
  function win() {
    state = "right";
    bad = -1;
    credit(i);
    render();
  }
  function miss(j = -1) {
    attempts++;
    state = "miss";
    bad = j;
    const target =
      j === -1 ? null : main.querySelector('[data-do="answer:' + j + '"]');
    main
      .querySelectorAll(".retrying")
      .forEach((e) => e.classList.remove("retrying"));
    if (target) target.classList.add("retrying");
    $(".verify").outerHTML = actions();
  }
  function test() {
    const r = rows[i];
    if (kind === "mark") {
      if (rows.some((x, j) => set.has(j) !== x.a)) {
        miss();
        if (attempts >= 2)
          main
            .querySelectorAll(".quizGrid button")
            .forEach((el, j) =>
              el.classList.toggle("retrying", set.has(j) !== rows[j].a),
            );
        return;
      }
      rows.forEach((x, j) => {
        if (!given.includes(j)) credit(j);
      });
      state = "right";
      render();
      return;
    }
    if (kind === "build") {
      if (chosen.map((j) => r.options[j]).join("") === r.a.replaceAll(" ", ""))
        return win();
    } else if (kind === "multi" || kind === "vowels") {
      if (
        kind === "vowels"
          ? chosen.length === 3
          : chosen.length === r.a.length &&
            r.a.every((v) => chosen.some((j) => r.options[j] === v))
      )
        return win();
    } else if (written) {
      if (given.includes(i)) return;
      if (r.open || r.initial) {
        const typed = normal(text);
        if (
          !/[ء-ي]/.test(typed) ||
          typed.length < 2 ||
          (r.initial && !typed.startsWith(r.q))
        )
          return miss();
        if (state !== "compare") {
          state = "compare";
          revealed = true;
          render();
          return;
        }
        return win();
      }
      const qOk = !r.askOptions || question === r.ask;
      if (kind === "join" && /\s/.test(text.trim())) return miss();
      if (
        kind === "split" &&
        text
          .trim()
          .split(/\s+/)
          .some((token) => normal(token).length !== 1)
      )
        return miss();
      if (qOk && [r.a, ...(r.also || [])].some((v) => isSame(text, v)))
        return win();
    }
    miss();
  }
  function answer(j, el) {
    if (given.includes(i)) return;
    if (state === "right" && !["multi", "vowels"].includes(kind)) {
      if (listen) {
        if (t.no !== 1) animate(true, el);
        replay();
      }
      return;
    }
    let r = rows[i],
      v = items()?.[j];
    if (kind === "multi" || kind === "vowels") {
      chosen = chosen.includes(j)
        ? chosen.filter((k) => j !== k)
        : chosen.concat(j);
      state = "";
      bad = -1;
      render();
      return;
    }
    if (listen) {
      if (j === r.a) {
        win();
        const newEl =
          t.no === 1 ? $(".bigPicture") : main.querySelector(".right.choice");
        animate(true, newEl);
        replay();
      } else {
        if (t.no !== 1) animate(true, el);
        miss(j);
        replay();
      }
      return;
    }
    const good = kind === "double" ? j === 1 : expected().includes(v);
    if (!good) return miss(j);
    chosen = [j];
    if (kind === "match" && r.also) {
      matches[i] = v;
      storage.set(name + ".matches", matches);
    }
    win();

    if (r.pic) animate(false, $(".framePic"));
  }
  function next() {
    if (liveIndex() === -1) return advance();
    const after = rows.findIndex((r, j) => j > i && !done(j));
    navigate(after < 0 ? liveIndex() : after, !!track);
  }
  function type(k, v) {
    const box = $(".writeLine input");
    if (!box || box.readOnly) return;
    const a = box.selectionStart,
      b = box.selectionEnd;
    if (k === "empty") box.value = "";
    else
      box.setRangeText(
        k === "space" ? " " : k === "backspace" ? "" : String.fromCodePoint(v),
        k === "backspace" && a === b ? Math.max(0, a - 1) : a,
        b,
        "end",
      );
    text = box.value;
    clearCheck();
    box.focus({ preventScroll: true });
  }
  function follow(id, pos) {
    if (stopped || id !== track) return;
    const k = rows.findLastIndex((r) => pos >= r.cue[1] - 0.04);
    if (k >= 0 && i !== k) navigate(k, false, true);
  }
  function action(key, j, el) {
    const r = rows[i];
    switch (key) {
      case "replay":
        return replay();
      case "picture":
        if (r.art !== undefined) {
          el.innerHTML = scene(r.art);
          return;
        }
        animate(true, el);
        if (listen) replay();
        return;
      case "step":
        return navigate(j, !!track);
      case "move":
        return navigate(i + j, !!track);
      case "answer":
        return answer(j, el);
      case "test":
        return test();
      case "again":
        return navigate(i);
      case "onward":
        return next();
      case "add":
        if (!chosen.includes(j)) {
          chosen.push(j);
          state = "";
          render();
        }
        return;
      case "pop":
        chosen.pop();
        state = "";
        render();
        return;
      case "hint":
        revealed = true;
        render();
        return;
      case "ask":
        if (!given.includes(i)) {
          question = j;
          state = "";
          render();
        }
        return;
      case "mark":
        if (kind === "read") {
          credit(j);
          if (liveIndex() < 0) state = "right";
        } else {
          if (set.has(j)) set.delete(j);
          else set.add(j);
          state = "";
        }
        render();
        return;
      case "keyboard":
        preferKeys = !preferKeys;
        storage.set("keys", preferKeys);
        render();
        if (preferKeys) $(".keyset").scrollIntoView({ block: "nearest" });
        return;
      case "letter":
      case "backspace":
      case "space":
      case "empty":
        return type(key, j);
      case "guide":
        guide = !guide;
        $(".ghost").classList.toggle("off", !guide);
        el.textContent = guide ? "Hide guide" : "Show guide";
        return;
      case "undo":
        pad.lines.pop();
        render();
        return;
      case "erase":
        pad.lines = [];
        render();
        return;
      case "copied":
        if (!pad.lines.length) {
          state = "ink";
          render();
          return;
        }
        copies[i] = Math.min((copies[i] || 0) + 1, r.times);
        storage.set(name + ".copies", copies);
        if (copies[i] === r.times) return win();
        pad.lines = [];
        state = "";
        render();
        return;
    }
  }
  return {
    render,
    action,
    total,
    step: (d) => {
      if (!grid) navigate(i - d, !!track);
    },
    tip:
      t.tip ||
      (listen
        ? "Play all includes the publisher’s introduction and the pauses between items. Replay plays the current numbered item. Read picture groups from right to left."
        : "") ||
      t.hint,
    ...(track
      ? {
          follow,
          playAll() {
            navigate(0);
            play([[track]], follow);
          },
        }
      : {}),
    destroy() {
      stopped = true;
    },
  };
}
