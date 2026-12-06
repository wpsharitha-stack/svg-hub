import { SITE, TOOLS, ARTICLES, etsyConfigured } from "../lib/config.js";
import { renderPage, svgCard, html, esc, categorySlug, errorPage } from "../lib/layout.js";
import { listSvgs, getCategories } from "../lib/db.js";
import { allPosts } from "../lib/posts.js";
import { PALETTES, PALETTE_COUNT, paletteGrid } from "../lib/palettes.js";

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  let cats, popular, latest;
  try {
    [cats, popular, latest] = await Promise.all([
      getCategories(env),
      listSvgs(env, { sort: "popular", limit: 8 }),
      listSvgs(env, { sort: "new", limit: 12 }),
    ]);
  } catch (err) {
    console.error("home failed", err);
    return errorPage(url.origin);
  }

  const total = cats.reduce((n, c) => n + c.n, 0);
  const chips = cats
    .map((c) => `<a class="chip" href="/category/${categorySlug(c.category)}">${esc(c.category)} <small>${c.n}</small></a>`)
    .join("");
  const cards = (list) =>
    list.length ? list.map(svgCard).join("") : `<p class="empty">No designs yet. Add some in the admin page.</p>`;

  const tools = TOOLS.slice(0, 6)
    .map(
      (t) => `<a class="tool-card" href="/tools/${t.slug}"><div class="ico" aria-hidden="true">${t.icon}</div>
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

  const body = `<section class="hero">
  <h1>Free SVG files for crafting &amp; design</h1>
  <p class="lead">${total ? `${total} hand-made designs` : "Hand-made designs"} for Cricut, Silhouette, invitations and more. Free to download.</p>
  <form class="search" action="/search" method="get" role="search">
    <label class="visually-hidden" for="q">Search designs</label>
    <input type="search" id="q" name="q" placeholder="Search designs (mandala, heart, flower...)" maxlength="80">
    <button class="btn" type="submit">Search</button>
  </form>
  <div class="chips">${chips}</div>
  ${etsy ? `<p>${etsy}</p>` : ""}
</section>

<div class="ad-slot" id="ad-top"></div>

<div class="section-head"><h2>Popular designs</h2><a href="/popular">See all →</a></div>
<div class="grid">${cards(popular.items)}</div>

<div class="section-head"><h2>Latest designs</h2></div>
<div class="grid">${cards(latest.items)}</div>

<div class="section-head"><h2>Color palettes</h2><a href="/palettes">${Math.floor(PALETTE_COUNT / 100) * 100}+ palettes →</a></div>
<div class="pal-grid">${paletteGrid(PALETTES.slice(0, 6))}</div>

<div class="section-head"><h2>Free online tools</h2><a href="/tools/">All tools →</a></div>
<div class="tool-grid">${tools}</div>

<div class="section-head"><h2>From the blog</h2><a href="/blog/">All articles →</a></div>
<div class="post-list">${posts}</div>`;

  return html(
    renderPage({
      title: `${SITE.name}: Free SVG Files for Cricut, Silhouette & Crafts`,
      rawTitle: true,
      description:
        "Download free SVG files for crafting, cutting machines and design. Plus free browser tools: SVG to PNG, color live preview, image compressor and more.",
      path: "/",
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
