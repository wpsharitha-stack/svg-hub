import { SITE, TOOLS, etsyConfigured } from "./config.js";

export function esc(v) {
  return String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function slugify(s) {
  const out = String(s ?? "")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return out || "design";
}

export const svgSlug = (item) => `${item.id}-${slugify(item.title)}`;
export const categorySlug = (name) => slugify(name);

// JSON for <script type="application/ld+json">; escape "<" so it can't close the tag.
export function jsonLdTag(obj) {
  const json = JSON.stringify(obj).replace(/</g, "\\u003c");
  return `<script type="application/ld+json">${json}</script>`;
}

export function html(body, status = 200, cache = "public, max-age=120") {
  return new Response(body, {
    status,
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": cache },
  });
}

const NAV = [
  { href: "/", label: "Free SVGs", key: "svgs" },
  { href: "/popular", label: "Popular", key: "popular" },
  { href: "/tools/", label: "Tools", key: "tools" },
  { href: "/palette", label: "Palettes", key: "palette" },
  { href: "/blog/", label: "Blog", key: "blog" },
];

const THEME_BOOT =
  "try{var t=localStorage.getItem('svghub.theme');if(t)document.documentElement.dataset.theme=t}catch(e){}";

export function header(active = "") {
  const links = NAV.map(
    (n) => `<a href="${n.href}"${n.key === active ? ' class="active" aria-current="page"' : ""}>${n.label}</a>`
  ).join("");
  return `<header class="site"><div class="wrap bar">
  <a class="logo" href="/">SVG<span>Hub</span></a>
  <nav aria-label="Main">${links}</nav>
  <div class="bar-right">
    <a class="icon-link" href="/favorites" aria-label="Favourites" title="Favourites">♥ <span id="fav-count" class="badge">0</span></a>
    <button class="icon-btn" id="theme-toggle" type="button" aria-label="Switch dark / light mode" title="Dark / light mode"><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" style="display:block"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/></svg></button>
  </div>
</div></header>`;
}

export function footer() {
  const tools = TOOLS.map((t) => `<li><a href="/tools/${t.slug}">${esc(t.name)}</a></li>`).join("");
  const etsy = etsyConfigured()
    ? `<li><a href="${esc(SITE.etsyUrl)}" rel="noopener" target="_blank">Our Etsy shop</a></li>`
    : "";
  return `<footer class="site"><div class="wrap">
  <div class="foot-grid">
    <div><h4>Browse</h4><ul>
      <li><a href="/">Free SVG files</a></li><li><a href="/popular">Popular designs</a></li>
      <li><a href="/palette">Color palettes</a></li><li><a href="/favorites">Your favourites</a></li>${etsy}
    </ul></div>
    <div><h4>Free tools</h4><ul>${tools}</ul></div>
    <div><h4>Learn</h4><ul>
      <li><a href="/blog/">Blog</a></li><li><a href="/about">About</a></li>
      <li><a href="/contact">Contact</a></li><li><a href="/privacy">Privacy policy</a></li>
    </ul></div>
  </div>
  <p class="copy">&copy; <span class="yr">2026</span> ${esc(SITE.name)}. All rights reserved.</p>
</div></footer>
<div class="toast" id="toast" role="status" aria-live="polite"></div>`;
}

export function renderPage(o) {
  const {
    title,
    description = "",
    body,
    path = "/",
    origin = "",
    noindex = false,
    active = "",
    jsonLd = null,
    scripts = [],
    rawTitle = false,
  } = o;
  const base = (SITE.url || origin || "").replace(/\/$/, "");
  const canonical = base ? base + path : "";
  const fullTitle = rawTitle ? title : `${title} | ${SITE.name}`;
  const ld = jsonLd ? (Array.isArray(jsonLd) ? jsonLd : [jsonLd]).map(jsonLdTag).join("\n") : "";
  const scriptTags = ["/js/site.js", ...scripts].map((s) => `<script src="${s}" defer></script>`).join("\n");
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(fullTitle)}</title>
<meta name="description" content="${esc(description)}">
${noindex ? '<meta name="robots" content="noindex,follow">' : ""}
${canonical ? `<link rel="canonical" href="${esc(canonical)}">` : ""}
<meta property="og:site_name" content="${esc(SITE.name)}">
<meta property="og:title" content="${esc(fullTitle)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:type" content="website">
${canonical ? `<meta property="og:url" content="${esc(canonical)}">` : ""}
<meta name="twitter:card" content="summary">
<script>${THEME_BOOT}</script>
<link rel="stylesheet" href="/style.css">
${ld}
</head>
<body>
${header(active)}
<main class="wrap">
${body}
</main>
${footer()}
${scriptTags}
</body>
</html>`;
}

export function svgCard(item) {
  const slug = svgSlug(item);
  const title = esc(item.title);
  const n = Number(item.downloads) || 0;
  return `<article class="card">
  <a class="thumb" href="/svg/${slug}"><img src="/api/file/${item.id}" alt="${title} SVG" loading="lazy" width="220" height="220"></a>
  <div class="body">
    <h3><a href="/svg/${slug}">${title}</a></h3>
    <div class="meta"><a href="/category/${categorySlug(item.category)}">${esc(item.category)}</a> · ${n} download${n === 1 ? "" : "s"}</div>
    <div class="actions">
      <a class="btn" href="/api/download/${item.id}" rel="nofollow">Download</a>
      <button class="fav-btn" type="button" data-id="${item.id}" aria-pressed="false" aria-label="Add ${title} to favourites">♡</button>
    </div>
  </div>
</article>`;
}

export function pager(basePath, page, hasNext, extra = "") {
  if (page <= 1 && !hasNext) return "";
  const href = (p) => `${basePath}?${extra ? extra + "&" : ""}page=${p}`;
  return `<nav class="pager" aria-label="Pagination">
  ${page > 1 ? `<a class="btn ghost" rel="prev" href="${esc(href(page - 1))}">← Previous</a>` : ""}
  <span class="pg">Page ${page}</span>
  ${hasNext ? `<a class="btn ghost" rel="next" href="${esc(href(page + 1))}">Next →</a>` : ""}
</nav>`;
}

export function notFoundPage(origin, what = "page") {
  return html(
    renderPage({
      title: "Not found",
      description: "This page could not be found.",
      origin,
      noindex: true,
      body: `<section class="center"><h1>We couldn't find that ${esc(what)}</h1>
<p class="lead">It may have been moved or removed.</p>
<p><a class="btn" href="/">Browse free SVGs</a></p></section>`,
    }),
    404,
    "no-store"
  );
}

export function errorPage(origin) {
  return html(
    renderPage({
      title: "Temporarily unavailable",
      description: "The site is having a temporary problem.",
      origin,
      noindex: true,
      body: `<section class="center"><h1>Temporarily unavailable</h1>
<p class="lead">Please try again in a minute.</p></section>`,
    }),
    503,
    "no-store"
  );
}
