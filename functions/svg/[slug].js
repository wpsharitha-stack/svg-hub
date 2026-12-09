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
    <div class="pv-meta" aria-live="polite"><span class="live-dot" aria-hidden="true"></span><span>Live preview</span><b id="pv-size"></b></div>
  </div>
  <div>
    <h1 class="visually-hidden">${esc(item.title)} SVG</h1>
        <div class="btn-row">
      <a class="dl-link lg dl-primary" href="/api/download/${item.id}" rel="nofollow">${DL_ICON}Download SVG</a>
      <button class="btn ghost fav-btn" type="button" data-id="${item.id}" data-label="Save" aria-pressed="false" aria-label="Save to favourites" style="width:auto;padding:13px 20px;border-radius:12px">♡ Save</button>
      <button class="btn ghost act-btn" type="button" id="share-btn"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/></svg>Share</button>
      <button class="btn ghost act-btn" type="button" id="embed-btn"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16"/></svg>Embed</button>
      ${etsy}
    </div>
    <div id="share-data" hidden data-url="${esc(base)}/svg/${esc(canonicalSlug)}" data-title="${esc(item.title)} SVG" data-img="${esc(base)}/api/file/${item.id}" data-site="${esc(base)}"></div>
    <section class="editor" id="svg-editor" data-src="/api/file/${item.id}" data-id="${item.id}" data-name="${esc(slugify(item.title) || "design")}" aria-label="Customize and download">
      <div class="ed-head"><h2>Customize</h2><button class="btn ghost small" type="button" id="ed-reset">Reset</button></div>
      <div class="ed-block" id="ed-colors-block" hidden><span class="ed-label">SVG colors <small>(tap a color to change it)</small></span><div class="ed-swatches" id="ed-swatches"></div></div>
      <div class="ed-block"><span class="ed-label">Background</span><div class="bg-sw" id="bg-sw"></div></div>
      <div class="ed-block" id="ed-pal-block"><span class="ed-label">Palettes <button class="ed-link" type="button" id="ed-more">Show more</button></span><div class="ed-pals" id="ed-pals"></div></div>
      <div class="ed-block ed-dl">
        <span class="ed-label">Download</span>
        <div class="ed-fmt" role="group" aria-label="File type"><button type="button" class="on" data-f="svg">SVG</button><button type="button" data-f="png">PNG</button><button type="button" data-f="jpg">JPG</button></div>
        <select id="ed-size" aria-label="Size"><option value="512">512 px</option><option value="1024" selected>1024 px</option><option value="2048">2048 px</option><option value="4096">4096 px</option></select>
        <label class="ed-chk"><input type="checkbox" id="ed-incbg"> Include background</label>
        <button class="btn" type="button" id="ed-go">Download</button>
      </div>
    </section>
    <ul class="feat">
      <li><span class="fi"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"/><path d="M7 11l5 5 5-5"/><path d="M5 21h14"/></svg></span><div><b>Instant download</b><span>One click, no sign-up and no waiting.</span></div></li>
      <li><span class="fi"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 8l-5 4 5 4"/><path d="M16 8l5 4-5 4"/><path d="M14 5l-4 14"/></svg></span><div><b>Clean SVG code</b><span>Tidy vector paths, no hidden tracking or scripts.</span></div></li>
      <li><span class="fi"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/></svg></span><div><b>Software compatible</b><span>Works in Cricut, Silhouette, Illustrator, Inkscape and Canva.</span></div></li>
      <li><span class="fi"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 21l7-7"/><path d="M3 15v6h6"/><path d="M21 3l-7 7"/><path d="M21 9V3h-6"/></svg></span><div><b>Infinitely scalable</b><span>Resize to any size with zero loss of quality.</span></div></li>
      <li><span class="fi"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><circle cx="8.5" cy="10" r="1.2"/><circle cx="12" cy="7.5" r="1.2"/><circle cx="15.5" cy="10" r="1.2"/></svg></span><div><b>Customizable</b><span>Change colors and background, then save as SVG, PNG or JPG.</span></div></li>
      <li><span class="fi"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.5-7 10-7 10z"/></svg></span><div><b>Free to use</b><span>Personal and commercial projects. Please do not resell the files.</span></div></li>
    </ul>
    <p class="note" style="margin-top:14px"><strong>How to use:</strong> see our guides for <a href="/blog/use-svg-files-with-cricut">Cricut</a> and <a href="/blog/use-svg-files-in-silhouette-studio">Silhouette</a>. Need a PNG? Try the free <a href="/tools/svg-to-png">SVG to PNG converter</a>.</p>
    <p class="note" style="margin-top:12px"><strong>License:</strong> ${esc(SITE.license)}</p>
  </div>
</div>
<section class="mockups" id="mockups" data-src="/api/file/${item.id}" data-cat="${esc(item.category)}" data-name="${esc(slugify(item.title) || "design")}" aria-label="Mockup previews">
  <div class="section-head"><h2>See it in use</h2><a href="/tools/mockup-generator">Try with your own SVG →</a></div>
  <div class="mk-grid">${'<div class="mk-tile sk" aria-hidden="true"></div>'.repeat(6)}</div>
</section>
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
      scripts: ["/js/svg-editor.js", "/js/mockups.js", "/js/svg-share.js"],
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
