import { SITE } from "../../lib/config.js";
import { renderPage, html, esc, pager } from "../../lib/layout.js";
import { PALETTES, PALETTE_COUNT, PAGE, CATEGORIES, categoryCounts, catSlug, searchPalettes, paletteGrid } from "../../lib/palettes.js";

const TRENDING = ["pastel", "vintage", "blue", "pink", "green", "retro", "wedding", "dark", "neon", "earth", "sunset", "ocean"];

export function categoryTiles() {
  return categoryCounts()
    .map((c) => {
      const sample = PALETTES.find((p) => p.category === c.name);
      const strip = sample.colors.map((x) => `<i style="background:${x}"></i>`).join("");
      return `<a class="cat-tile" href="/palettes/category/${catSlug(c.name)}"><div class="cat-strip" aria-hidden="true">${strip}</div><b>${esc(c.name)}</b><small>${c.n} palettes</small></a>`;
    })
    .join("");
}

export async function onRequestGet({ request }) {
  const url = new URL(request.url);
  const q = (url.searchParams.get("q") || "").trim().slice(0, 60);
  const page = Math.max(1, Math.min(500, parseInt(url.searchParams.get("page") || "1", 10) || 1));

  const hero = PALETTES[0].colors.map((c) => `<i style="background:${c}"></i>`).join("");
  const search = `<form class="search" action="/palettes" method="get" role="search">
    <label class="visually-hidden" for="pq">Search color palettes</label>
    <input type="search" id="pq" name="q" value="${esc(q)}" placeholder="Search palettes (pastel, blue, #264653...)" maxlength="60">
    <button class="btn" type="submit">Search</button>
  </form>`;
  const chips = `<div class="chips">${TRENDING.map((t) => `<a class="chip${q.toLowerCase() === t ? " on" : ""}" href="/palettes?q=${t}">${t}</a>`).join("")}</div>`;

  let body, title, description, noindex = false, path = "/palettes";

  if (q || page > 1) {
    const all = searchPalettes({ q });
    const slice = all.slice((page - 1) * PAGE, page * PAGE);
    const hasNext = all.length > page * PAGE;
    noindex = !!q;
    title = q ? `Color palettes for "${q}"` : `All color palettes (page ${page})`;
    description = `Browse ${all.length} color palettes${q ? ` matching "${q}"` : ""}. Copy HEX codes and download as PNG, CSS or TXT.`;
    body = `<section class="p-hero"><h1>${q ? `Palettes for “${esc(q)}”` : "All color palettes"}</h1>
${search}${chips}</section>
<p class="result-count">${all.length} palette${all.length === 1 ? "" : "s"}</p>
<div class="pal-grid">${paletteGrid(slice)}</div>
${pager("/palettes", page, hasNext, q ? "q=" + encodeURIComponent(q) : "")}`;
  } else {
    const featured = PALETTES.slice(0, 12);
    const latest = PALETTES.slice(12, 36);
    title = "Free Color Palettes: " + Math.floor(PALETTE_COUNT / 100) * 100 + "+ Ideas with HEX Codes";
    description = `Browse ${Math.floor(PALETTE_COUNT / 100) * 100}+ free color palettes. Copy any HEX code with one click and download palettes as PNG, CSS or TXT.`;
    body = `<section class="p-hero">
  <h1>Color palettes for every project</h1>
  <p class="lead">${Math.floor(PALETTE_COUNT / 100) * 100}+ curated and generated palettes. Click a color to copy its code, download any palette as PNG, CSS or TXT.</p>
  ${search}${chips}
  <div class="hero-strip" aria-hidden="true">${hero}</div>
</section>

<div class="section-head"><h2>Featured palettes</h2><a href="/palettes?page=2">See all →</a></div>
<div class="pal-grid">${paletteGrid(featured)}</div>

<div class="ad-slot" id="ad-pal"></div>

<div class="section-head"><h2>Browse by category</h2></div>
<div class="cat-grid">${categoryTiles()}</div>

<div class="section-head"><h2>More palettes</h2><a href="/palettes?page=3">See more →</a></div>
<div class="pal-grid">${paletteGrid(latest)}</div>

<section class="prose">
  <h2>How to use these palettes</h2>
  <p>Hover a palette and click any color to copy its HEX code. Use the download button for a PNG image, CSS variables or a plain text list. Want to see how a palette looks in a real design? Open it in the <a href="/tools/color-preview">color live preview</a>. Prefer to make your own? Try the <a href="/palette">palette generator</a>.</p>
</section>`;
  }

  return html(
    renderPage({ title, description, body, path, origin: url.origin, active: "palettes", noindex, scripts: ["/js/palettes.js"] })
  );
}
