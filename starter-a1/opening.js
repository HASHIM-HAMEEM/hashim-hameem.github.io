import { ar, btn, icon, number, storage } from "./ui.js";

const latin = (v) => `<bdi lang="en" dir="ltr">${v}</bdi>`;
const rule = '<i class="hairline" aria-hidden="true"></i>';

function title(d) {
  return `<article class="cover">
    <img class="binding" alt="" src="pictures/shelfcover.jpg" fetchpriority="high">
    <div class="titleblock">
      <div class="courselevel">${d.level[0]} <strong>${d.level[1]}</strong> ${rule} ${ar(d.level[2])}</div>
      <h1>${ar(d.title)}<span>${d.latin}</span></h1>
      <div class="subtitle">${ar(d.subtitle)}<p>${d.english}</p></div>
      <div class="booktype">${ar(d.ar)} ${rule} ${d.en}</div>
      <div class="coverlinks">
        ${btn("advance", "Open book", "Open book" + icon("right"), "primary")}
        <a href="#10">${icon("play")} Start lessons</a>
      </div>
      <div class="byline" dir="rtl" lang="ar"><small>${d.credit}</small> ${d.authors.map((a) => `<span>${a}</span>`).join(" · ")}</div>
    </div>
  </article>`;
}

function imprint(d) {
  const pairs = (lines, numeric) =>
    `<dl>${lines.map(([label, value]) => `<div><dt>${label}</dt><dd>${numeric ? latin(value) : value}</dd></div>`).join("")}</dl>`;
  return `<article class="paperpage imprint" dir="rtl" lang="ar">
    <h1>${d.publisher[0]} ${latin(d.publisher[1])}</h1>
    <p dir="ltr" lang="en">${d.copyright}</p>
    <p>${d.notice}</p><p dir="ltr" lang="en">${d.english}</p>
    <h2>${d.edition}</h2>
    ${pairs(d.numbers, true)}${pairs(d.credits, false)}
    <h2>${d.ar}</h2><p>${d.location[0]} · ${latin(d.location[1])}</p>
    <p dir="ltr" lang="en">${d.sites.join(" &nbsp; ")}</p>
    <h2>${d.contact[0]} · ${latin(d.contact[1])}</h2>
    ${d.details.map(([label, name, ...lines]) => `<div class="addresses"><strong>${label} · ${latin(name)}</strong><div lang="en" dir="ltr">${lines.join("<br>")}</div></div>`).join("")}
  </article>`;
}

function paragraph(part) {
  if (typeof part === "string")
    return `<p>${part.replace("www.attakallum.com", latin("www.attakallum.com")).replace(/^([^:]{2,35}:)/, "<strong>$1</strong>")}</p>`;
  if (part.heading) return `<h2>${part.heading}</h2>`;
  if (part.section)
    return `<h3><a href="#${part.to}">${part.section} ${icon("left")}</a></h3>`;
  if (part.divider) return `<div class="printer-mark">${part.divider}</div>`;
  if (part.list)
    return `<ul>${part.list.map((line) => `<li>${line}</li>`).join("")}</ul>`;
  return `<ul>${part.pairs.map(([a, b]) => `<li><div class="levelpair">${a}${rule}${latin(b)}</div></li>`).join("")}</ul>`;
}

function index(d) {
  const row = ([page, label, sequence, activity]) => {
    const hash = page + (activity ? "/" + activity.toLowerCase() : "");
    const text = `${sequence ? `<span class="ordinal">${number(sequence)}.</span>` : ""}<span>${label}</span>${rule}<b>${number(page)}</b>`;
    return page === 8
      ? `<div class="entry" aria-current="page">${text}</div>`
      : `<a class="entry" href="#${hash}">${text}</a>`;
  };
  const group = (
    { letter, name, title, page, rows },
    i,
  ) => `<section class="group-${i}">
    <h2><a href="#${page}"><b>${letter}</b><span>${name}</span><strong>${title}</strong>${icon("left")}</a></h2>
    ${rows.map(row).join("")}
    </section>`;
  return `<article class="paperpage bookindex" dir="rtl" lang="ar">
    <h1>${d.ar} ${latin(d.en)}</h1>
    <div class="leaves">
      <div>${d.preface.map(row).join("")}${d.sections.slice(0, 2).map(group).join("")}</div>
      <div id="second-leaf">${d.sections
        .slice(2)
        .map((g, i) => group(g, i + 2))
        .join("")}</div>
    </div></article>`;
}

export function opening({ data: d, n, main, step, second }) {
  const head = document.querySelector("header"),
    foot = document.querySelector("footer");
  const isTitle = d.layout === "title";
  const scales = [1, 1.17, 1.35];
  let size = Number(storage.get("reading-size", 0));
  if (!Number.isInteger(size) || !scales[size]) size = 0;
  function applySize() {
    main.style.setProperty("--size", scales[size]);
    head.querySelector(".smaller").disabled = size === 0;
    head.querySelector(".larger").disabled = size === scales.length - 1;
  }
  head.querySelector(".tools").insertAdjacentHTML(
    "afterbegin",
    `${n === 8 ? "" : `<a class="to-index" href="#8">${icon("menu")} Contents</a>`}
    ${isTitle ? "" : btn("size:-1", "Smaller text", "A−", "smaller") + btn("size:1", "Larger text", "A+", "larger")}`,
  );
  if (isTitle) {
    document.body.classList.add("titlepage");
    main.innerHTML = title(d);
  } else {
    main.innerHTML =
      d.layout === "imprint"
        ? imprint(d)
        : d.layout === "index"
          ? index(d)
          : `<article class="paperpage prose" lang="ar" dir="rtl">
      ${n === 3 ? `<h1>${d.ar}</h1>` : ""}${d.blocks.map(paragraph).join("")}
      </article>`;
    applySize();
    const label = n === 8 ? "Section one" : n === 7 ? "Contents" : "Next page";
    foot.innerHTML =
      btn("prev", "Previous page", icon("left") + "Previous") +
      `<span class="leafname">${d.en}</span>` +
      btn("advance", label, label + icon("right"), "advance");
    if (second && n === 8)
      document.querySelector("#second-leaf").scrollIntoView({ block: "start" });
  }
  return {
    step,
    action(key, delta) {
      if (key !== "size") return;
      size = Math.min(scales.length - 1, Math.max(0, size + delta));
      storage.set("reading-size", size);
      applySize();
    },
  };
}
