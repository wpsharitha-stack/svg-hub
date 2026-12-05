const grid = document.getElementById("grid");
const empty = document.getElementById("empty");
const qEl = document.getElementById("q");
const catEl = document.getElementById("cat");
const prev = document.getElementById("prev");
const next = document.getElementById("next");
document.getElementById("yr").textContent = new Date().getFullYear();

let page = 1;
let timer;
let catsLoaded = false;

function el(tag, attrs = {}, text) {
  const e = document.createElement(tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (text !== undefined) e.textContent = text;
  return e;
}

async function load() {
  const params = new URLSearchParams({ page });
  if (qEl.value.trim()) params.set("q", qEl.value.trim());
  if (catEl.value) params.set("category", catEl.value);

  let data;
  try {
    const res = await fetch("/api/svgs?" + params);
    if (!res.ok) throw new Error("HTTP " + res.status);
    data = await res.json();
  } catch (err) {
    grid.replaceChildren();
    empty.hidden = false;
    empty.textContent = "Could not load designs. Please try again later.";
    return;
  }

  if (!catsLoaded) {
    data.categories.forEach((c) => catEl.append(el("option", { value: c.category }, `${c.category} (${c.n})`)));
    catsLoaded = true;
  }

  grid.replaceChildren();
  empty.textContent = "No designs found.";
  empty.hidden = data.items.length > 0;

  data.items.forEach((it) => {
    const card = el("div", { class: "card" });
    const thumb = el("div", { class: "thumb" });
    const img = el("img", { src: `/api/file/${it.id}`, alt: it.title, loading: "lazy" });
    thumb.append(img);
    const body = el("div", { class: "body" });
    body.append(
      el("h3", {}, it.title),
      el("div", { class: "meta" }, `${it.category} · ${it.downloads} downloads`),
      el("a", { class: "btn", href: `/api/download/${it.id}` }, "Download SVG")
    );
    card.append(thumb, body);
    grid.append(card);
  });

  prev.disabled = page <= 1;
  next.disabled = data.items.length < 24;
}

qEl.addEventListener("input", () => {
  clearTimeout(timer);
  timer = setTimeout(() => { page = 1; load(); }, 300);
});
catEl.addEventListener("change", () => { page = 1; load(); });
prev.addEventListener("click", () => { page--; load(); scrollTo(0, 0); });
next.addEventListener("click", () => { page++; load(); scrollTo(0, 0); });

load();
