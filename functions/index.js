import { SITE, TOOLS, ARTICLES, etsyConfigured, toolHref, ASSET_V } from "../lib/config.js";
import { renderPage, svgCard, pager, html, esc, svgSidebar, withSidebar, errorPage, svgSlug, categorySlug } from "../lib/layout.js";
import { listSvgs, listMixed, getCategories, pageParam } from "../lib/db.js";
import { allPosts } from "../lib/posts.js";
import { PALETTES, PALETTE_COUNT, paletteGrid, syncPalettes } from "../lib/palettes.js";

export async function onRequestGet({ request, env }) {
  await syncPalettes(env);
  const url = new URL(request.url);
  const page = pageParam(url);
  const newest = url.searchParams.get("sort") === "new" || page > 1;
  let cats, latest;
  try {
    [cats, latest] = await Promise.all([
      getCategories(env),
      newest ? listSvgs(env, { sort: "new", page }) : listMixed(env, { limit: 24, perCat: 3 }),
    ]);
  } catch (err) {
    console.error("home failed", err);
    return errorPage(url.origin);
  }

  const total = cats.reduce((n, c) => n + c.n, 0);
  const cards = (list) =>
    list.length ? list.map(svgCard).join("") : `<p class="empty">No designs yet. Add some in the admin page.</p>`;

  const HOME_TOOLS = ["svg-color-editor", "svg-optimizer", "svg-to-png", "image-compressor", "color-converter", "qr-code-generator"];
  const tools = HOME_TOOLS.map((s) => TOOLS.find((t) => t.slug === s)).filter(Boolean)
    .map(
      (t) => `<a class="tool-card" href="${toolHref(t)}"><div class="ico" aria-hidden="true">${t.icon}</div>
<h3>${esc(t.name)}</h3><p>${esc(t.short)}</p></a>`
    )
    .join("");
  const posts = (await allPosts(env))
    .slice(0, 3)
    .map((a) => `<a class="post" href="${esc(a.href)}"><h3>${esc(a.title)}</h3><p>${esc(a.description)}</p></a>`)
    .join("");
  const etsy = etsyConfigured()
    ? `<a class="btn ghost" href="${esc(SITE.etsyUrl)}" target="_blank" rel="noopener">Shop on Etsy</a>`
    : "";

  const mosaic = (latest.items.length >= 2 ? latest.items.slice(0, 4) : []).map(
    (it, i) => `<a class="mos mos${i + 1}" href="/svg/${svgSlug(it)}" tabindex="-1" aria-hidden="true"><img src="/api/file/${it.id}" alt="" width="200" height="200" loading="eager"></a>`
  ).join("");
  const chips = cats.slice(0, 6).map((c) => `<a href="/category/${categorySlug(c.category)}">${esc(c.category)}</a>`).join("");
  const body = `<section class="hero2">
  <div class="hero2-bg" aria-hidden="true"><i class="b1"></i><i class="b2"></i><i class="b3"></i></div>
  <div class="hero2-copy">
    <span class="eyebrow">✦ 100% free · no sign-up · commercial use</span>
    <h1>Free SVG files for <em>crafting</em> &amp; design</h1>
    <p class="lead">${total ? `${total} hand-made designs` : "Hand-made designs"} for Cricut, Silhouette, invitations and more. Recolor them online, preview them on mockups, and download as SVG, PNG or JPG.</p>
    <form class="search" action="/search" method="get" role="search">
      <label class="visually-hidden" for="q">Search designs</label>
      <input type="search" id="q" name="q" placeholder="Search designs (mandala, heart, flower...)" maxlength="80">
      <button class="btn" type="submit">Search</button>
    </form>
    ${chips ? `<div class="hero2-chips"><span>Popular:</span>${chips}</div>` : ""}
    <div class="hero2-stats">
      <div><b>${total || "0"}</b><span>Free designs</span></div>
      <div><b>${cats.length}</b><span>Categories</span></div>
      <div><b>${TOOLS.length}</b><span>Free tools</span></div>
    </div>
    ${etsy ? `<p class="hero2-etsy">${etsy}</p>` : ""}
  </div>
  ${mosaic ? `<div class="hero2-art" aria-hidden="true">${mosaic}<span class="spark s1">✦</span><span class="spark s2">✦</span></div>` : ""}
</section>

<div class="perks">
  <div><span aria-hidden="true">⬇</span><div><b>Instant download</b><small>No account needed</small></div></div>
  <div><span aria-hidden="true">🎨</span><div><b>Edit colors online</b><small>Palettes, flip, rotate, stroke</small></div></div>
  <div><span aria-hidden="true">🖼</span><div><b>Mockup previews</b><small>See designs on real products</small></div></div>
  <div><span aria-hidden="true">🧰</span><div><b>${TOOLS.length} free tools</b><small>Convert, compress, generate</small></div></div>
</div>

<div class="ad-slot" id="ad-top"></div>

${withSidebar(
    svgSidebar("all", cats),
    `<div class="section-head" style="margin-top:0"><h2 style="margin-top:0">${newest ? (page > 1 ? `Newest designs (page ${page})` : "Newest designs") : "Discover designs"}</h2>
  <span class="head-links">${newest ? `<a href="/">🎲 Mixed picks</a>` : `<a href="/">🔀 Shuffle</a><a href="/?sort=new">Newest first →</a>`}</span></div>
<div class="grid">${cards(latest.items)}</div>
${newest ? pager("/", page, latest.hasNext, "sort=new") : ""}`
  )}

<div class="section-head"><h2>Color palettes</h2><a href="/palettes">Browse palettes →</a></div>
<div class="pal-grid">${paletteGrid(PALETTES.slice(0, 6))}</div>

<div class="section-head"><h2>Free online tools</h2><a href="/tools/">All tools →</a></div>
<div class="tool-grid">${tools}</div>

<div class="section-head"><h2>From the blog</h2><a href="/blog/">All articles →</a></div>
<div class="post-list">${posts}</div>`;

  return html(
    renderPage({
      title: SITE.title,
      rawTitle: true,
      description:
        "Download free SVG files for crafting, cutting machines and design. Plus free browser tools: SVG to PNG, color live preview, image compressor and more.",
      path: page > 1 ? `/?page=${page}` : url.searchParams.get("sort") === "new" ? "/?sort=new" : "/",
      wide: true,
      origin: url.origin,
      active: "svgs",
      scripts: ["/js/palettes.js"],
      body,
      jsonLd: {
        "@context": "https://schema.org",
        "@type": "WebSite",
        name: SITE.name,
        url: (SITE.url || url.origin) + "/",
        potentialAction: {
          "@type": "SearchAction",
          target: (SITE.url || url.origin) + "/search?q={search_term_string}",
          "query-input": "required name=search_term_string",
        },
      },
    })
  );
}
