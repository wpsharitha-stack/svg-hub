import { esc, notFoundPage } from "../../../lib/layout.js";
import { CATEGORIES, catSlug, searchPalettes, syncPalettes } from "../../../lib/palettes.js";
import { paletteListPage, pageNum } from "../../../lib/palette-pages.js";

export async function onRequestGet({ request, params, env }) {
  await syncPalettes(env);
  const url = new URL(request.url);
  const cat = CATEGORIES.find((c) => catSlug(c[0]) === String(params.slug).toLowerCase());
  if (!cat) return notFoundPage(url.origin, "palette category");
  const [name, desc] = cat;
  const page = pageNum(url);
  const all = searchPalettes({ category: name });
  return paletteListPage({
    url, page, list: all, active: "cat:" + name, path: `/palettes/category/${catSlug(name)}`,
    crumbs: `<nav class="crumbs" aria-label="Breadcrumb"><a href="/palettes">Palettes</a> › ${esc(name)}</nav>`,
    h1: `${name} color palettes`,
    lead: `${esc(desc)} Free to copy and download.`,
    title: `${name} Color Palettes (${all.length}) with HEX Codes`,
    description: `${all.length} free ${name.toLowerCase()} color palettes. ${desc} Copy HEX codes and download as PNG, CSS or TXT.`,
    cache: "public, max-age=300",
  });
}
