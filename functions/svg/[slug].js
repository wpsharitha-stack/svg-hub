import { SITE, etsyConfigured } from "../../lib/config.js";
import { renderPage, svgCard, html, esc, DL_ICON, svgSlug, categorySlug, slugify, notFoundPage, errorPage } from "../../lib/layout.js";
import { getSvg, listSvgs } from "../../lib/db.js";

export async function onRequestGet({ request, params, env }) {
  const url = new URL(request.url);
  const id = parseInt(params.slug, 10);
  if (!Number.isInteger(id) || id < 1) return notFoundPage(url.origin, "design");

  let item, related;
  try {
    item = await getSvg(env, id);
    if (!item) return notFoundPage(url.origin, "design");
    related = await listSvgs(env, {
      where: "category = ? AND id != ?",
      params: [item.category, id],
      sort: "popular",
      limit: 8,
    });
  } catch (err) {
    console.error("svg page failed", err);
    return errorPage(url.origin);
  }

  const canonicalSlug = svgSlug(item);
  if (params.slug !== canonicalSlug) {
    return Response.redirect(`${url.origin}/svg/${canonicalSlug}`, 301);
  }

  const tags = String(item.tags || "")
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);
  const desc =
    item.description ||
    `Free ${item.title} SVG file for Cricut, Silhouette and other cutting machines. Download instantly.`;
  const etsy = etsyConfigured()
    ? `<a class="btn ghost" href="${esc(SITE.etsyUrl)}" target="_blank" rel="noopener">More on our Etsy shop</a>`
    : "";
  const base = SITE.url || url.origin;

  const body = `<nav class="crumbs" aria-label="Breadcrumb"><a href="/">Free SVGs</a> › <a href="/category/${categorySlug(item.category)}">${esc(item.category)}</a> </nav>
<div class="detail">
  <div class="preview-col">
    <div class="preview"><img id="svg-preview" src="/api/file/${item.id}" alt="${esc(item.title)} SVG preview" width="520" height="520"></div>
    <section class="editor" id="svg-editor" data-src="/api/file/${item.id}" data-name="${esc(slugify(item.title) || "design")}" hidden aria-label="Edit colors">
      <div class="ed-head"><h2>Edit colors</h2>
        <div class="ed-actions"><button class="btn ghost small" type="button" id="ed-shuffle">Shuffle</button><button class="btn ghost small" type="button" id="ed-palette">Try a palette</button><button class="btn ghost small" type="button" id="ed-reset">Reset</button></div></div>
      <div class="ed-swatches" id="ed-swatches"></div>
      <div class="ed-pal" id="ed-pal" hidden></div>
      <div class="ed-dl"><button class="btn small" type="button" id="ed-svg">Download edited SVG</button><button class="btn ghost small" type="button" id="ed-png">Download PNG</button></div>
    </section>
  </div>
  <div>
    <h1 class="visually-hidden">${esc(item.title)} SVG</h1>
    <p class="lead-desc">${esc(desc)}</p>
    <div class="btn-row">
      <a class="dl-link lg" href="/api/download/${item.id}" rel="nofollow">${DL_ICON}Download SVG</a>
      <button class="btn ghost fav-btn" type="button" data-id="${item.id}" data-label="Save" aria-pressed="false" aria-label="Save to favourites" style="width:auto;padding:9px 16px">♡ Save</button>
      ${etsy}
    </div>
    <div class="note"><strong>How to use:</strong> works with Cricut Design Space, Silhouette Studio (Designer Edition and up), Inkscape, Illustrator and most design tools. See our guides for <a href="/blog/use-svg-files-with-cricut">Cricut</a> and <a href="/blog/use-svg-files-in-silhouette-studio">Silhouette</a>. Need a PNG? Try the free <a href="/tools/svg-to-png">SVG to PNG converter</a>.</div>
    <p class="note" style="margin-top:12px"><strong>License:</strong> ${esc(SITE.license)}</p>
  </div>
</div>
<div class="ad-slot" id="ad-detail"></div>
${
  related.items.length
    ? `<div class="section-head"><h2>More ${esc(item.category)} designs</h2><a href="/category/${categorySlug(item.category)}">See all →</a></div>
<div class="grid">${related.items.map(svgCard).join("")}</div>`
    : ""
}`;

  return html(
    renderPage({
      title: `${item.title} SVG: Free Download`,
      description: desc.slice(0, 155),
      path: `/svg/${canonicalSlug}`,
      keywords: tags.join(", "),
      scripts: ["/js/svg-colors.js"],
      origin: url.origin,
      active: "svgs",
      body,
      jsonLd: {
        "@context": "https://schema.org",
        "@type": "ImageObject",
        name: `${item.title} SVG`,
        description: desc,
        contentUrl: `${base}/api/file/${item.id}`,
        encodingFormat: "image/svg+xml",
        keywords: tags.join(", "),
        datePublished: item.created_at,
      },
    })
  );
}
