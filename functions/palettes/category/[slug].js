import { renderPage, html, esc, pager, notFoundPage } from "../../../lib/layout.js";
import { CATEGORIES, PAGE, catSlug, searchPalettes, paletteGrid, categoryInfo } from "../../../lib/palettes.js";

export async function onRequestGet({ request, params }) {
  const url = new URL(request.url);
  const cat = CATEGORIES.find((c) => catSlug(c[0]) === String(params.slug).toLowerCase());
  if (!cat) return notFoundPage(url.origin, "palette category");
  const [name, desc] = cat;
  const page = Math.max(1, Math.min(200, parseInt(url.searchParams.get("page") || "1", 10) || 1));
  const all = searchPalettes({ category: name });
  const slice = all.slice((page - 1) * PAGE, page * PAGE);
  const others = CATEGORIES.filter((c) => c[0] !== name)
    .map((c) => `<a class="chip" href="/palettes/category/${catSlug(c[0])}">${esc(c[0])}</a>`)
    .join("");
  const body = `<nav class="crumbs" aria-label="Breadcrumb"><a href="/palettes">Palettes</a> › ${esc(name)}</nav>
<h1>${esc(name)} color palettes</h1>
<p class="lead">${esc(desc)} ${all.length} palettes, free to copy and download.</p>
<div class="pal-grid">${paletteGrid(slice)}</div>
${pager(`/palettes/category/${catSlug(name)}`, page, all.length > page * PAGE)}
<div class="section-head"><h2>Other categories</h2></div>
<div class="chips">${others}</div>`;
  return html(
    renderPage({
      title: `${name} Color Palettes (${all.length}) with HEX Codes`,
      description: `${all.length} free ${name.toLowerCase()} color palettes. ${desc} Copy HEX codes and download as PNG, CSS or TXT.`,
      body,
      path: `/palettes/category/${catSlug(name)}`,
      origin: url.origin,
      active: "palettes",
      scripts: ["/js/palettes.js"],
    })
  );
}
