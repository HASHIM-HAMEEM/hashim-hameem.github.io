import { continuous } from "./player.js";
import { $, $$, icon, ar, btn, film, thumb, shuffle, animate } from "./ui.js";
export function gallery({
  main,
  data: d,
  task,
  tab,
  start,
  play,
  stop,
  credit,
  saved,
  notify,
  advance,
}) {
  const { media, words, gloss, cues, check } = d,
    ids = words.map((_, i) => i),
    quiz = tab === 3,
    memory = tab === 4,
    say = tab === 2,
    seq = cues[tab === 1 ? 1 : 0];
  let at = start || 0,
    shown = !say,
    round = 0,
    found = [],
    deck = [],
    turned = -1,
    timer,
    locked = false;
  const question = () => check[round] - 1;
  function render() {
    if (quiz) return test();
    if (memory) return pairs();
    main.innerHTML = `<article class="show">
  <section id="scene"></section>
  <div class="shelf">
  ${btn("slide:1", "Next picture", icon("left"))}
  <div class="strip" dir="rtl">${ids.map((i) => btn("pick:" + i, say ? "Picture " + (i + 1) : gloss[i], thumb(media[i]) + (!say ? ar(words[i]) + "<small>" + gloss[i] + "</small>" : "<small>" + (i + 1) + "</small>"), "still")).join("")}</div>
  ${btn("slide:-1", "Previous picture", icon("right"))}</div></article>`;
    focus(at);
  }
  function focus(i, motion = false) {
    at = i;
    shown = !say;
    $("#scene").innerHTML =
      `${btn("movie", "Play picture", film(media[i]), "bigfilm")}
  <div class="overlay"><div class="direction">${ar(task.prompt)}<span>${task.hint}</span></div>
  <div class="caption"></div>
  <div class="buttons">${btn("replay", say ? "Reveal and hear" : "Replay", icon(say ? "sound" : "replay") + (say ? "Reveal & hear" : "Replay"), "primary")}
  ${btn("motion", "Play or pause video", icon("play"), "round")}<small>${i + 1} / ${words.length}</small></div></div>`;
    caption();
    $$(".still").forEach((b, k) => {
      b.classList.toggle("selected", i === k);
      b.setAttribute("aria-pressed", i === k);
    });
    $$(".still")[i].scrollIntoView({ block: "nearest", inline: "nearest" });
    if (motion) animate();
  }
  function caption() {
    $(".caption").innerHTML = shown
      ? ar(words[at]) + "<strong>" + gloss[at] + "</strong>"
      : ar("؟");
  }
  function reveal() {
    shown = true;
    caption();
    credit(at);
    play([seq[at]]);
    animate();
  }
  function pick(i) {
    stop();
    focus(i, true);
    if (!say) reveal();
  }
  function test() {
    main.innerHTML = `<section class="gameroom"><div class="question">${ar(task.prompt, "prompt")}<p>${task.hint}</p>
  ${btn("hear", "Hear the word", icon("sound") + " Listen", "primary")}
  <p class="count">${round + 1} / ${check.length}</p></div>
  <div dir="rtl" class="quizgrid">${ids.map((i) => btn("guess:" + i, "Picture " + (i + 1), thumb(media[i]), found.includes(i) ? "found" : "", found.includes(i) ? "disabled" : "")).join("")}</div></section>`;
  }
  function hear() {
    play([cues[2][round]]);
  }
  function guess(i, el) {
    if (locked) return;
    if (i !== question()) {
      el.classList.add("wrong");
      notify("Listen again. Try another picture.");
      hear();
      setTimeout(() => el.classList.remove("wrong"), 700);
      return;
    }
    locked = true;
    credit(round);
    found.push(i);
    el.innerHTML = film(media[i]) + icon("check");
    el.classList.add("found");
    animate();
    play([cues[0][i]]);
    $(".question p").innerHTML = ar(words[i], "prompt");
    timer = setTimeout(() => {
      locked = false;
      if (++round === check.length) done();
      else {
        test();
        hear();
      }
    }, 2200);
  }
  function pairs() {
    deck = shuffle([...ids, ...ids]).map((id, j) => ({ id, j }));
    main.innerHTML = `<section class="gameroom memory"><div class="question">${ar(task.prompt, "prompt")}<p>${task.hint}</p><p class="count">0 / ${ids.length}</p></div><div class="deck">${deck.map(({ j }) => btn("turn:" + j, "Card " + (j + 1), icon("star"))).join("")}</div></section>`;
  }
  function turn(j, b) {
    if (locked || turned === j || found.includes(deck[j].id)) return;
    const { id } = deck[j];
    b.innerHTML = thumb(media[id]);
    b.classList.add("open");
    play([cues[0][id]]);
    if (turned < 0) {
      turned = j;
      return;
    }
    const other = $$(".deck button")[turned];
    if (deck[turned].id === id) {
      credit(id);
      found.push(id);
      turned = -1;
      b.disabled = other.disabled = true;
      b.classList.add("found");
      other.classList.add("found");
      $(".count").textContent = found.length + " / " + ids.length;
      if (found.length === ids.length) timer = setTimeout(done, 1300);
    } else {
      locked = true;
      timer = setTimeout(() => {
        for (const x of [b, other]) {
          x.innerHTML = icon("star");
          x.classList.remove("open");
        }
        turned = -1;
        locked = false;
      }, 1450);
    }
  }
  function done() {
    main.innerHTML = `<section class="done">${icon("star")}${ar("أَحْسَنْتَ!", "prompt")}<h2>${found.length} / ${quiz ? check.length : ids.length}</h2>${btn("again", "Play again", "Play again", "primary")}${btn("advance", "Continue", "Continue" + icon("right"))}</section>`;
  }
  const step = (inc) => {
    if (!quiz && !memory) pick((at + inc + ids.length) % ids.length);
  };
  const all = quiz
    ? () => (round < check.length ? hear() : null)
    : memory
      ? null
      : () => {
          let prev = -1;
          play(continuous(seq), (id, time) => {
            let i = seq.findIndex(
              ([k, s, e]) => k === id && s <= time && time <= e,
            );
            if (i < 0 || prev === i) return;
            prev = i;
            focus(i, true);
            shown = true;
            caption();
            credit(i);
          });
        };
  return {
    render,
    total: () => (quiz ? check.length : ids.length),
    playAll: all,
    caption: quiz ? "Listen" : "Play all",
    step,
    tip: quiz
      ? "The test follows the publisher’s recording. Press Listen and find the picture. Each correct choice is checked before the next word."
      : memory
        ? "Find two copies of the same picture. Say the word before turning the second card."
        : "Tap the film or a picture to hear its word. In Say, try it before revealing the recording. The strip runs right to left. Use the arrows to explore both pages.",
    action(key, i, b) {
      if (key === "pick") pick(i);
      if (key === "slide") step(i);
      if (key === "movie" || key === "replay") reveal();
      if (key === "motion") {
        const v = $("#scene video");
        if (v.paused) animate(true);
        else v.pause();
      }
      if (key === "hear") hear();
      if (key === "guess") guess(i, b);
      if (key === "turn") turn(i, b);
      if (key === "again") {
        round = 0;
        found = [];
        turned = -1;
        render();
      }
    },
    destroy: () => clearTimeout(timer),
  };
}
