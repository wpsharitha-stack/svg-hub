import { SITE } from "../../lib/config.js";
import { renderPage, html, esc, notFoundPage } from "../../lib/layout.js";
import { getPalette, related, paletteGrid, downloadMenu, hexToRgb, rgbToHsl, inkFor, colorsParam, catSlug, syncPalettes } from "../../lib/palettes.js";

export async function onRequestGet({ request, params, env }) {
  await syncPalettes(env);
  const url = new URL(request.url);
  const p = getPalette(params.slug);
  if (!p) return notFoundPage(url.origin, "palette");

  const hero = p.colors
    .map((c) => {
      const rgb = hexToRgb(c);
      return `<button type="button" class="pal-c" style="background:${c};color:${inkFor(c)}" data-hex="${c}" aria-label="Copy ${c}" title="Copy ${c}"><span>${c.slice(1)}</span><small>Click to copy</small></button>`;
    })
    .join("");
  const rows = p.colors
    .map((c) => {
      const rgb = hexToRgb(c);
      const hsl = rgbToHsl(rgb);
      const rgbT = `rgb(${rgb.join(", ")})`;
      const hslT = `hsl(${hsl[0]}, ${hsl[1]}%, ${hsl[2]}%)`;
      return `<div class="color-row"><div class="chip-sw" style="background:${c}"></div><div class="vals">
  <button type="button" class="copy-pill" data-copy="${c}">${c}</button>
  <button type="button" class="copy-pill" data-copy="${rgbT}">${rgbT}</button>
  <button type="button" class="copy-pill" data-copy="${hslT}">${hslT}</button></div></div>`;
    })
    .join("");
  const css = `:root {\n${p.colors.map((c, i) => `  --color-${i + 1}: ${c};`).join("\n")}\n}`;
  const rel = related(p, 8);
  const param = colorsParam(p);
  const hexList = p.colors.join(", ");

  const body = `<nav class="crumbs" aria-label="Breadcrumb"><a href="/palettes">Palettes</a> › <a href="/palettes/category/${catSlug(p.category)}">${esc(p.category)}</a> › ${esc(p.name)}</nav>
<h1>${esc(p.name)} color palette</h1>
<p class="lead">${p.colors.length} colors: ${esc(hexList)}. Click a color to copy it.</p>
<article class="pal" data-slug="${p.slug}" data-name="${esc(p.name)}" data-colors="${param}" style="transform:none;box-shadow:none;border:0;background:none">
  <div class="pal-hero">${hero}</div>
  <div class="btn-row">
    ${downloadMenu().replace('<summary aria-label="Download this palette" title="Download">', '<summary class="dl-link lg" aria-label="Download this palette">Download ').replace("</summary>", " ▾</summary>")}
    <button class="dl-link lg fav-btn" type="button" data-kind="palette" data-id="${p.slug}" data-label="Save" aria-pressed="false" aria-label="Save to favourites" style="width:auto">♡ Save</button>
    <a class="dl-link lg" href="/tools/color-preview?c=${param}">Preview in design</a>
    <a class="dl-link lg" href="/palette?c=${param}">Edit in generator</a>
    <button class="dl-link lg" type="button" data-copy="${esc(hexList)}">Copy all HEX</button>
  </div>
</article>

<h2>Color codes</h2>
<div class="color-rows">${rows}</div>

<h2>CSS variables</h2>
<div class="code-box" id="css-box">${esc(css)}</div>
<button class="dl-link" type="button" data-copy="${esc(css)}">Copy CSS</button>

<div class="ad-slot" id="ad-pal-detail"></div>

<h2>About this palette</h2>
<p class="meta-line">The ${esc(p.name)} palette belongs to our <a href="/palettes/category/${catSlug(p.category)}">${esc(p.category)}</a> collection and works well for ${esc(usage(p.category))}. ${esc(SITE.name)} palettes are free to use in personal and commercial projects.</p>

<div class="section-head"><h2>Similar palettes</h2><a href="/palettes/category/${catSlug(p.category)}">More ${esc(p.category.toLowerCase())} →</a></div>
<div class="pal-grid">${paletteGrid(rel)}</div>`;

  return html(
    renderPage({
      title: `${p.name} Color Palette: ${p.colors.map((c) => c.slice(1)).join(", ")}`,
      description: `${p.name} color palette with HEX codes ${hexList}. Free to copy, preview and download as PNG, CSS or TXT.`,
      body,
      path: `/palettes/${p.slug}`,
      origin: url.origin,
      active: "palettes",
      scripts: ["/js/palettes.js"],
      jsonLd: {
        "@context": "https://schema.org",
        "@type": "CreativeWork",
        name: `${p.name} color palette`,
        description: `Color palette: ${hexList}`,
        keywords: p.tags.join(", "),
        isAccessibleForFree: true,
      },
    })
  );
}

function usage(cat) {
  return (
    {
      Pastel: "baby, nursery, wedding and soft craft projects",
      Vintage: "invitations, posters and nostalgic branding",
      Retro: "posters, diner themes and playful branding",
      Warm: "food, autumn and cozy brand designs",
      Cool: "tech, wellness and clean website designs",
      Earth: "natural brands, interiors and boho crafts",
      Neon: "gaming, nightlife and bold digital art",
      Dark: "dark mode interfaces and dramatic posters",
      Nature: "eco brands, gardens and botanical designs",
      Sunset: "gradients, backgrounds and travel designs",
      Ocean: "beach themes, travel and calm interfaces",
      Summer: "party flyers, kids' crafts and bright social posts",
      Autumn: "harvest themes, seasonal crafts and cozy branding",
      Spring: "floral designs, Easter crafts and fresh branding",
      Winter: "holiday cards, cold-weather themes and clean interfaces",
      Wedding: "invitations, save-the-dates and stationery",
      Muted: "modern branding, interiors and editorial design",
      Vibrant: "posters, kids' products and eye-catching social posts",
      Monochrome: "minimal branding, UI design and elegant layouts",
    }[cat] || "many design projects"
  );
}
