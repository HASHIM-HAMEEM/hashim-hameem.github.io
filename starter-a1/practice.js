import { walletScene } from "./position.js";
import { continuous } from "./player.js";
import {
  $,
  $$,
  ar,
  btn,
  icon,
  thumb,
  film,
  animate,
  number,
  shuffle,
  unique,
  clean,
  storage,
} from "./ui.js";
const alphabet = "أبتثجحخدذرزسشصضطظعغفقكلمنهوي";
const hints = {
  read: "Read the examples aloud. Tap one to focus on it.",
  sounds: "Tap a syllable. Notice the sign and read the sound.",
  forms: "Compare the shapes. Trace them with your finger.",
  trace: "Write over the guide. Compare your writing with the model.",
  choice: "Choose the correct answer.",
  match: "Find the matching answer.",
  find: "Select the correct letter.",
  order: "Choose in order, then read aloud.",
  join: "Join the letters to form a word.",
  split: "Divide the word into letters.",
  missing: "Write the missing letter.",
  joiner: "Link the words with و. Read the sentence aloud.",
  mark: "Underline the words that have a long vowel.",
  next: "Say the next two, then choose the pair.",
  dialog: "Listen to the conversation. Take turns with a partner.",
  notes: "Write here. Notes are saved in this browser.",
};
export function help(t, n) {
  if (t.hint) return t.hint;
  if (t.kind === "dialog" && t.title === "Role play")
    return "Choose a speaker. Try their line, then compare it with the recording.";
  if (t.kind === "match" && t.numbers)
    return "Listen to your partner and point to the number. Press Listen to practice alone.";
  if (t.kind === "choice" && t.track)
    return "Listen and choose the answer you hear.";
  if (t.kind === "find" && n === 33)
    return "Listen. Tap the letter that takes the shadda.";
  if (t.kind === "find" && n === 30)
    return "Circle the long vowel or choose the dash if there is none.";
  if (t.kind === "find" && t.choices)
    return "Choose the vowel sign before the long vowel.";
  if (t.kind === "notes" && n === 41)
    return "Write the words your teacher dictates.";
  if (t.kind === "notes" && n === 57)
    return "Rewrite each sentence using the word in brackets.";
  if (t.kind === "notes" && n === 59)
    return "Complete each sentence with a suitable adjective.";
  if (t.title === "Repeat") return "Listen and repeat.";
  if (t.title === "Notice") return "Look and notice.";
  if (t.title === "Read") return "Read aloud.";
  if (t.title === "Check" && t.kind === "read")
    return "Listen and check your answer.";
  if (t.title === "Partner" || t.title === "Talk")
    return "Practice with your partner as in the example.";
  if (t.title === "Count") return "Count with your teacher and memorize.";
  if (t.kind === "read" && t.track) return "Look, listen and notice.";
  return hints[t.kind];
}
function sounds(key) {
  return [...alphabet].flatMap((x, i) => {
    if (key === "sukun") return ["أَ" + x + "ْ"];
    if (key === "short") return [x + "َ", x + "ُ", (i ? x : "إ") + "ِ"];
    return i ? [x + "َا", x + "ُو", x + "ِي"] : ["آ", "أُو", "إِي"];
  });
}
function forms(x) {
  if (x === "ا") return "ا  أ  إ  آ  ـا";
  if ("دذرزوة".includes(x)) return x + "   ـ" + x;
  return [x + "ـ", "ـ" + x + "ـ", "ـ" + x, x].join("   ");
}
const letters = (word) => [
  ...word.replace(/([ء-ي])[َُِّْ]*ّ/g, "$1$1").replace(/[ً-ْ ]/g, ""),
];
function audioBtn(label = "Replay") {
  return btn("hear", label, icon("sound") + label, "primary");
}
const arrows = (i, total) =>
  `<div class="steps">${btn("back", "Previous item", icon("left"), "", i === 0 ? "disabled" : "")}<small>${i + 1} / ${total}</small>${btn("forward", "Next item", icon("right"))}</div>`;
function scene(names, pos = "") {
  if (!names || names === "–") return "";
  return btn(
    "motion",
    "Play scene",
    names
      .split("+")
      .map((name) => film(name))
      .join(""),
    "cutaway " + (pos !== "" ? "scene pos" + pos : ""),
  );
}
function distanceScene(names, depth, nearCount) {
  const objects = names.split("+");
  const slot = (side, pictures = []) =>
    `<span class="object ${side}">${pictures.map((m) => film(m)).join("")}</span>`;
  const near =
    depth === "both"
      ? objects.splice(0, nearCount ?? Math.ceil(objects.length / 2))
      : depth === "near"
        ? objects
        : [];
  const far = depth === "near" ? [] : objects;
  return btn(
    "motion",
    "Play scene",
    slot("distant", far) + slot("nearby", near),
    "depth",
  );
}
function pad(onWrite) {
  const canvas = $("canvas"),
    g = canvas.getContext("2d");
  let drawing = false;
  g.strokeStyle = "#945313";
  g.lineWidth = 11;
  g.lineCap = g.lineJoin = "round";
  function point(e) {
    let b = canvas.getBoundingClientRect();
    return [
      ((e.clientX - b.left) * canvas.width) / b.width,
      ((e.clientY - b.top) * canvas.height) / b.height,
    ];
  }
  canvas.onpointerdown = (e) => {
    drawing = true;
    canvas.setPointerCapture(e.pointerId);
    g.beginPath();
    g.moveTo(...point(e));
    g.lineTo(...point(e));
    g.stroke();
  };
  canvas.onpointermove = (e) => {
    if (drawing) {
      g.lineTo(...point(e));
      g.stroke();
    }
  };
  canvas.onlostpointercapture = () => {
    drawing = false;
    onWrite();
  };
}
export function makePractice({
  data: d,
  n,
  tab,
  main,
  task: t,
  play,
  stop,
  notify,
  credit,
  saved,
  advance,
  setup,
}) {
  const { kind, title, cues, items: raw } = t;
  const items = t.set ? sounds(t.set) : raw,
    total = Math.max(1, items.length),
    ids = items.map((_, i) => i);
  const movies = t.media?.split(" ") || [],
    talk = kind === "dialog",
    reading = ["read", "sounds"].includes(kind),
    tracing = ["forms", "trace"].includes(kind);
  const numbered = new Map();
  let i = 0,
    answer,
    options = [],
    prompt,
    filled = [],
    matched = [],
    reveal = false,
    role = 1,
    timer,
    deck,
    lock = false,
    played = -1,
    canGrade = true;
  const media = () => movies[i];
  function hit(j = i) {
    credit(j);
    $$(".index [data-do]").forEach((b, k) => {
      if (j === k) b.classList.add("visited");
    });
  }
  function hear(which) {
    const cue =
      typeof which === "number"
        ? t.lines?.[i][which]
        : cues?.[i] || t.lines?.[i]?.[0];
    if (cue) play([cue]);
    animate();
    if (reading || talk) hit();
  }
  function render() {
    main.innerHTML = `<article class="lesson"><div class="title"><div>${ar(t.section || d.ar)}<small>${t.sectionEn || (t.section ? "Writing" : d.en)}</small></div><div>${ar(t.prompt, "instruction")}<small>${help(t, n)}</small></div></div>${t.model ? `<div class="example">Example ${ar(t.model)}</div>` : ""}<section class="stage"></section></article>`;
    display();
  }
  function choose(j, audio = false) {
    clearTimeout(timer);
    lock = false;
    stop();
    if (j === total) return finish();
    i = Math.max(j, 0);
    reveal = false;
    filled = [];
    played = -1;
    display();
    if (reading || talk) {
      if (audio) hear();
      else animate();
    } else if (audio && cues) hear();
  }
  function finish() {
    clearTimeout(timer);
    stop();
    const goal = kind === "mark" ? t.correct.length : total;
    const praise =
      saved().length >= goal
        ? icon("star") + ar("أَحْسَنْتَ!", "prompt")
        : icon("book");
    $(".stage").innerHTML =
      `<div class="done">${praise}<p>${saved().length} / ${goal} practiced</p>${btn("advance", "Continue", "Continue" + icon("right"), "primary")}${btn("again", "Try again", icon("replay") + " Again")}</div>`;
  }
  function index(label = items) {
    if (t.numbers && (title === "Count" || title === "Read numbers")) {
      const cells = label.map((digit, k) =>
        btn(
          "item:" + k,
          digit + " " + items[k],
          ar(digit, "figure") + ar(items[k], "spelling"),
          "cell " +
            (k === i ? "selected " : "") +
            (saved().includes(k) ? "visited" : ""),
          k === i ? 'aria-current="true"' : "",
        ),
      );
      return `<div class="index counting" dir="rtl">${cells.join("")}</div>`;
    }
    const tight = kind === "sounds" || label.length > 15;
    return `<div class="index ${tight ? "compact" : ""} ${kind === "sounds" ? "sounds" : ""}" dir="rtl">${label.map((v, k) => btn("item:" + k, "Item " + (k + 1), ar(v), "cell " + (k === i ? "selected " : "") + (saved().includes(k) ? "visited" : ""))).join("")}</div>`;
  }
  function display() {
    const box = $(".stage");
    box.className = "stage " + kind;
    if (reading) return study(box);
    if (talk) return dialogue(box);
    if (kind === "notes") return notes(box);
    if (tracing) return trace(box);
    if (kind === "order" || kind === "mark") return order(box);
    if (kind === "join" || kind === "split" || kind === "joiner")
      return build(box);
    challenge(box);
  }
  function study(box) {
    let s = items[i],
      labels = t.numbers || items,
      visual = "",
      klass = "";
    if (t.numbers) visual = ar(t.numbers[i], "numeral");
    if (n === 54)
      visual = distanceScene(media(), i < 4 ? "both" : i % 2 ? "far" : "near");
    else if (n === 55 && t.title === "Talk")
      visual = distanceScene(media(), "both");
    else if (n === 56) visual = walletScene(i);
    else if (media()) visual = scene(media());
    if (n === 58) {
      const [a, b] = s.split(". ");
      s = a + ".<br>" + b;
      const pair = media().split("+");
      visual = btn(
        "motion",
        "Compare",
        [0, 1]
          .map((j) =>
            i === 3
              ? `<b>${j ? "1" : "20"} kg</b>`
              : i === 7
                ? ar(j ? "س² + ص² = ٢٥" : "٢ + ٢")
                : film(pair[j]),
          )
          .join(""),
        "opposites pair" + i,
        'dir="rtl"',
      );
    }
    if (d.palette) {
      const [head, example] = s.split(" • ");
      visual = btn(
        "motion",
        items[i],
        `<span class="color-pair" style="background-position:${(i % 3) * 50}% ${Math.floor(i / 3) * 50}%"></span><span class="balloon" style="--tint:${d.palette[i]}"></span>`,
        "color",
      );
      labels = items.map(
        (v, j) =>
          `<b class="swatch" style="background:${d.palette[j]}"></b>` +
          v.split(" / ")[0],
      );
      s = head + "<br>" + example.replace(" / ", "<br>");
    }
    if (d.calendar) {
      visual = `<div class="calendar" dir="rtl">${ar(d.calendar.month)}${items.map((v, j) => btn("item:" + j, v, ar(v), i === j ? "today" : "")).join("")}${Array.from({ length: d.calendar.days }, (_, k) => btn("item:" + (k % 7), "Day " + (k + 1), number(k + 1), k % 7 === i ? "today" : "")).join("")}</div>`;
      labels = items;
    }
    if (n === 64) visual = ar(number(i + 1), "numeral");
    if (n === 65 && i < 12) s = number(i + 1) + "　" + s;
    if (n === 65)
      labels = items.map((v, j) =>
        j < 12 ? number(j + 1) + "  " + v.split(" / ")[0] : v,
      );
    if (n === 38 && items.length === 28) {
      visual = scene(i < 14 ? "sun" : "moon");
      labels = items.map((v) => v[0]);
    }
    if (n === 36 && items.length === 28) labels = items.map((v) => v[0]);
    if (t.pairs) {
      const start = i - (i % 2);
      s = items
        .slice(start, start + 2)
        .map((v, j) => (i === start + j ? `<em>${v}</em>` : v))
        .join("　");
      klass = "giant";
    } else if (kind === "sounds") klass = "syllable";
    else if (s.length < 7 && !visual) klass = "giant";
    else if (s.length > 38 || s.includes("<br>")) klass = "phrase";
    if (
      !t.numbers &&
      !d.palette &&
      n !== 62 &&
      n !== 38 &&
      n !== 36 &&
      n !== 65 &&
      items.some((x) => x.length > 20)
    )
      labels = items.map((v, k) => number(k + 1));
    if (n === 58) labels = items.map((v) => v.split(" ")[1].replace(".", ""));
    if (n === 52) s = s.replace(/ وَ/g, " <em>وَ</em>");
    box.innerHTML = `<div class="spot">${t.rows?.[i] && n !== 38 ? ar(t.rows[i], "subheading") : ""}${visual}${btn("word", "Practice this item", ar(s, "sample " + klass), "focusword")}${t.rows && n === 38 ? ar(t.rows[i], "bookrow") : ""}
  <div class="buttons">${cues ? audioBtn() : btn("markread", "I read it", icon("check") + " I read it", "primary")}${arrows(i, total)}</div></div>
  ${items.length > 1 ? index(labels) : ""}`;
    if (items.length <= 1) box.classList.add("single");
  }
  function dialogue(box) {
    const turnOrder = t.reverseTurns?.includes(i) ? [1, 0] : [0, 1],
      pair = items[i],
      practicing = title === "Role play";
    box.innerHTML = `<div class="spot">${scene(media())}<div class="buttons">${cues ? audioBtn() : ""}${arrows(i, total)}</div></div>
 <div class="script">
 <div class="takes">${ids.map((j) => btn("item:" + j, "Conversation " + (j + 1), number(j + 1), j === i ? "selected" : "")).join("")}</div>
 ${practicing ? `<div class="takes">${[0, 1].map((k) => btn("role:" + k, "Speak " + (k ? "second" : "first"), k ? "Speak second" : "Speak first", role === k ? "selected" : "")).join("")}</div>` : ""}
 ${turnOrder.map((k) => btn("line:" + k, "Speaker " + (k + 1), icon("sound") + ar(practicing && role === k && !reveal ? "…" : pair[k]), "line line" + k)).join("")}
 ${practicing ? btn("response", "Compare my line", reveal ? "Replay my line" : "Reveal my line", "primary") : ""}
 </div>`;
  }
  function notes(box) {
    const key = "notes." + n;
    box.innerHTML = `<div class="sheet">${t.footnote ? ar(t.footnote, "bookrow") : ""}${items.length ? ar(items.join("<br>"), "guide") : ""}
  <textarea aria-label="Page ${n} notes" dir="auto" lang="ar" placeholder="اُكْتُبْ هُنَا …"></textarea>
  <div class="buttons"><small id="status"></small>${btn("download", "Save text file", icon("download") + " Save a copy")}</div></div>`;
    const field = $("textarea");
    field.value = storage.get(key, "");
    $("#status").textContent = "Only on this browser";
    field.oninput = () => {
      $("#status").textContent = storage.set(key, field.value)
        ? "Saved on this browser"
        : "Storage unavailable. Save a copy.";
      if (field.value.trim()) hit(0);
    };
  }
  function trace(box) {
    const model = kind === "forms" ? forms(items[i]) : items[i];
    box.innerHTML = `<div class="spot">${ar(t.questions?.[i] || model, "sample")}<div class="paper">${ar(model)}<canvas width="1200" height="380" aria-label="Writing practice area"></canvas></div>
  <div class="buttons">${btn("clear", "Clear drawing", icon("replay") + " Clear")}${btn("markread", "I practiced", "I practiced", "primary")}${arrows(i, total)}</div></div>${index(items)}`;
    pad(() => hit());
  }
  function order(box) {
    const sorting = kind === "order";
    if (!deck) deck = t.layout || (sorting ? shuffle(ids) : ids);
    box.innerHTML = `<div class="sequence">${t.illustration ? scene(t.illustration) : ""}<div class="written" dir="rtl">${ar(matched.map((j) => items[j]).join("  ·  ") || "…")}</div>
  <div class="pool" dir="rtl">${deck.map((j) => btn("place:" + j, items[j], ar(items[j]), matched.includes(j) ? "selected" : "", matched.includes(j) ? "disabled" : "")).join("")}</div>
  <div class="buttons">${btn("again", "Start over", icon("replay") + " Again")}<small>${matched.length} / ${sorting ? items.length : t.correct.length}</small></div></div>`;
  }
  function build(box) {
    const join = kind === "join",
      link = kind === "joiner",
      word = items[i];
    const pieces = link
      ? word.split(" وَ").flatMap((v, j) => (j ? ["وَ", v] : [v]))
      : t.parts?.[i]?.split(" ") || letters(word);
    if (!deck) deck = shuffle(pieces.map((_, j) => j));
    const result = filled.map((j) => pieces[j]);
    const display = link
      ? result.join(" ").replaceAll(" وَ ", " وَ")
      : result.join(join ? "" : " + ");
    box.innerHTML = `<div class="sequence">
  ${ar(link ? word.replaceAll(" وَ", " … ") : join ? pieces.join(" + ") : word, "sample")}
  <div class="written">${ar(filled.length === pieces.length && join ? word : display || "…")}</div>
  <div class="pool" dir="rtl">${deck.map((j) => btn("piece:" + j, pieces[j], ar(pieces[j]), "", filled.includes(j) ? "disabled" : "")).join("")}</div>
  <div class="buttons">${btn("reset", "Clear", icon("replay") + " Clear")}${arrows(i, total)}</div></div>`;
    answer = pieces;
  }
  function challenge(box) {
    const item = items[i];
    let visual = t.distance
      ? distanceScene(
          media(),
          i > 3 ? "both" : i % 2 ? "far" : "near",
          t.nearCount?.[i],
        )
      : scene(media(), t.scene?.[i]);
    if (kind === "choice") {
      options = item.split("|");
      prompt = t.questions?.[i] || "";
      answer = options[0];
    } else if (kind === "missing") {
      const bare = clean(item),
        j =
          t.at?.[i] ??
          Math.max(
            0,
            bare.indexOf(" ") > 0
              ? bare.indexOf(" ") - 1
              : Math.floor(bare.length / 2),
          );
      prompt = t.questions?.[i] || bare.slice(0, j) + "…" + bare.slice(j + 1);
      if (n === 40) prompt = "…" + prompt;
      if (n === 25) prompt = item + "　" + prompt;
      answer = bare[j];
      options = t.bank
        ? [...t.bank]
        : unique([answer, ...shuffle([...alphabet])]).slice(0, 4);
    } else if (kind === "find") {
      const shown = t.questions?.[i] || item;
      const index = t.focus
        ? [...shown.matchAll(/[ء-ي]/gu)][t.focus[i]].index
        : null;
      prompt = t.focus
        ? shown.slice(0, index) +
          "<em>" +
          shown[index] +
          "</em>" +
          shown.slice(index + 1)
        : item;
      answer = t.targets[i];
      options =
        t.choices || unique([...clean(item), ...(n === 30 ? ["-"] : [])]);
    } else if (kind === "next") {
      const pair = (k) =>
        items[(k + 1) % total] + "، " + items[(k + 2) % total];
      prompt = item;
      answer = pair(i);
      options = unique([answer, pair(i + 1), pair(i + 2)]);
    } else {
      const bank = t.numbers || t.responses || items;
      prompt = t.split ? letters(item).join(" + ") : item;
      answer = bank[i];
      options = unique([answer, ...shuffle(bank)]).slice(
        0,
        Math.min(5, bank.length),
      );
    }
    options =
      t.bankItems ||
      t.optionOrder?.[i].map((j) => options[j]) ||
      shuffle(options);
    box.innerHTML = `<div class="spot">${visual}${prompt ? ar(prompt, "sample " + (prompt.length > 16 ? "phrase" : "")) : '<span class="soundmark">' + icon("listen") + "</span>"}
  <div class="buttons">${cues ? audioBtn("Listen") : ""}${t.example ? btn("example", "Book example", icon("sound") + " Example", "primary") : ""}${arrows(i, total)}</div></div>
  <div class="answers ${options.some((s) => s.length > 14) ? "long-answers" : ""} ${t.bankItems && kind !== "match" ? "book-bank" : ""}" dir="rtl">${options.map((s, j) => btn("answer:" + j, s, (t.pics?.[s] ? thumb(t.pics[s]) : "") + ar(t.numberPics ? numbered.get(s) || "…" : t.choices ? "◌" + s : s))).join("")}</div>`;
  }
  function wrong(b) {
    b.classList.add("wrong");
    notify("Try again.");
    setTimeout(() => b.classList.remove("wrong"), 650);
  }
  function correct(b) {
    hit();
    lock = true;
    b?.classList.add("right");
    if (t.numberPics && b) {
      numbered.set(answer, number(i + 1));
      b.querySelector("[lang]").textContent = number(i + 1);
    }
    if (b) b.innerHTML += icon("check");
    const sample = $(".stage .sample");
    if (sample && t.solutions) sample.textContent = t.solutions[i];
    else if (sample && kind === "missing") sample.textContent = items[i];
    if (sample && n === 39 && kind === "choice") {
      // Mark just the article. Include its sukūn in the lunar form.
      const text = sample.textContent;
      const article = document.createElement("b");
      article.textContent = text.match(/^الْ?/u)[0];
      article.className = answer.startsWith("ش") ? "solar" : "lunar";
      sample.replaceChildren(article, text.slice(article.textContent.length));
    }
    animate();
    timer = setTimeout(() => {
      deck = null;
      choose(i + 1);
    }, 920);
  }
  function action(key, j, b) {
    if (lock && key !== "again") return;
    switch (key) {
      case "hear":
        return hear();
      case "motion":
        if (
          b.querySelector(".phone") &&
          !matchMedia("(prefers-reduced-motion: reduce)").matches
        )
          b.querySelector(".phone").animate(
            [{ transform: "translateY(-40px)" }, { transform: "none" }],
            { duration: 580, easing: "ease-out" },
          );
        if (d.palette) {
          b.classList.toggle("raised");
        }
        animate(true);
        if (cues) hear();
        return;
      case "item":
        return choose(j, true);
      case "back":
        deck = null;
        return choose(i - 1);
      case "forward":
        if (reading || talk) hit();
        deck = null;
        return choose(i + 1);
      case "word":
      case "markread":
        hit();
        if (key === "word" && cues) return hear();
        return choose(i + 1);
      case "role":
        role = j;
        reveal = false;
        return display();
      case "line":
        if (title === "Role play" && role === j) {
          reveal = true;
          display();
        }
        return hear(j);
      case "response":
        reveal = true;
        display();
        return hear(role);
      case "example":
        return play([[t.example]]);
      case "again":
        return setup(tab);
      case "clear":
      case "reset":
        filled = [];
        return display();
      case "answer":
        return options[j] === answer ? correct(b) : wrong(b);
      case "piece":
        if (answer[j] !== answer[filled.length]) return wrong(b);
        filled.push(j);
        display();
        if (filled.length === answer.length) correct();
        return;
      case "place":
        if (kind === "order" ? matched.length !== j : !t.correct.includes(j))
          return wrong(b);
        matched.push(j);
        hit(j);
        display();
        if (
          matched.length ===
          (kind === "order" ? items.length : t.correct.length)
        )
          timer = setTimeout(finish, 1000);
        return;
      case "download": {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(
          new Blob([$("textarea").value], { type: "text/plain;charset=utf-8" }),
        );
        a.download = "Starter-A1-" + n + ".txt";
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1500);
      }
    }
  }
  function playAll() {
    if (!cues) return play(t.example ? [[t.example]] : d.a.map((id) => [id]));
    if (!reading && !talk) return hear();
    played = -1;
    play(continuous(cues), (id, pos) => {
      const k = cues.findIndex(([m, s, e]) => id === m && s <= pos && pos < e);
      if (k < 0 || played === k) return;
      i = played = k;
      display();
      hit();
      animate();
    });
  }
  return {
    render,
    total: () =>
      kind === "mark" ? t.correct.length : kind === "notes" ? 1 : total,
    action,
    playAll: cues || t.example ? playAll : null,
    caption: !cues
      ? t.example
        ? "Example"
        : "Book audio"
      : reading || talk
        ? "Play all"
        : "Listen",
    destroy: () => clearTimeout(timer),
  };
}
