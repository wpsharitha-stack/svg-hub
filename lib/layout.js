import { SITE, TOOLS, SVG_CATEGORIES, etsyConfigured, toolHref, ASSET_V } from "./config.js";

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
  { href: "/tools/", label: "Tools", key: "tools" },
  { href: "/palettes", label: "Palettes", key: "palettes" },
  { href: "/blog/", label: "Blog", key: "blog" },
];

const THEME_BOOT =
  "try{var t=localStorage.getItem('svghub.theme');if(t)document.documentElement.dataset.theme=t}catch(e){}";

// Uses /logo.png when the file exists; otherwise falls back to the text logo.
export function logoHtml() {
  return `<a class="logo" href="/" aria-label="${esc(SITE.name)} home"><img class="logo-img" src="/logo.png" alt="" height="36" onerror="this.parentNode.classList.add('no-img');this.remove()"><span class="logo-text">ERA<span>SVG</span></span></a>`;
}

const SOCIAL_ICONS = {
  facebook: `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M13.5 21v-8h2.7l.4-3.2h-3.1V7.8c0-.9.3-1.5 1.6-1.5h1.7V3.4c-.3 0-1.3-.1-2.4-.1-2.4 0-4.1 1.5-4.1 4.2v2.3H7.5V13h2.8v8z"/></svg>`,
  twitter: `<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path fill="currentColor" d="M17.8 3h3.1l-6.8 7.7L22 21h-6.2l-4.9-6.3L5.3 21H2.2l7.2-8.3L1.8 3h6.4l4.4 5.8zm-1.1 16.2h1.7L7.4 4.7H5.6z"/></svg>`,
  instagram: `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17.2" cy="6.8" r="1.2" fill="currentColor"/></svg>`,
};
const SOCIAL_LABELS = { facebook: "Facebook", twitter: "X (Twitter)", instagram: "Instagram" };

export function socialLinks() {
  const s = SITE.social || {};
  const items = Object.keys(SOCIAL_ICONS)
    .filter((k) => s[k])
    .map(
      (k) =>
        `<a href="${esc(s[k])}" target="_blank" rel="noopener me" aria-label="${SOCIAL_LABELS[k]}" title="${SOCIAL_LABELS[k]}">${SOCIAL_ICONS[k]}</a>`
    )
    .join("");
  return items ? `<div class="social" aria-label="Social media">${items}</div>` : "";
}

export function header(active = "") {
  const links = NAV.map(
    (n) => `<a href="${n.href}"${n.key === active ? ' class="active" aria-current="page"' : ""}>${n.label}</a>`
  ).join("");
  return `<header class="site"><div class="wrap bar">
  ${logoHtml()}
  <nav aria-label="Main">${links}</nav>
  <div class="bar-right">
    <button class="bm-btn" id="bm-btn" type="button" aria-haspopup="dialog" aria-expanded="false" title="Bookmark this website"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1z"/></svg><span>Bookmark</span></button>
    <button class="icon-btn" id="theme-toggle" type="button" aria-label="Switch dark / light mode" title="Dark / light mode"><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" style="display:block"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/></svg></button>
  </div>
</div></header>`;
}

export function footer() {
  const FOOT = ["svg-optimizer", "svg-to-png", "svg-color-editor", "image-compressor", "color-converter", "qr-code-generator", "favicon-generator"];
  const tools = FOOT.map((s) => TOOLS.find((t) => t.slug === s)).filter(Boolean).map((t) => `<li><a href="${toolHref(t)}">${esc(t.name)}</a></li>`).join("") + `<li><a href="/tools/">All tools →</a></li>`;
  const etsy = etsyConfigured()
    ? `<li><a href="${esc(SITE.etsyUrl)}" rel="noopener" target="_blank">Our Etsy shop</a></li>`
    : "";
  const coffee = SITE.coffeeUrl
    ? `<div class="coffee" id="coffee" role="dialog" aria-modal="true" aria-labelledby="coffee-title" hidden>
  <div class="coffee-box" tabindex="-1">
    <button class="coffee-x" type="button" data-coffee-skip aria-label="Close">×</button>
    <div class="coffee-ico" aria-hidden="true">☕</div>
    <h3 id="coffee-title">Enjoying the free downloads?</h3>
    <p>${esc(SITE.name)} is free and run by one person. If it helped you, you can buy me a coffee. It is completely optional.</p>
    <div class="coffee-actions">
      <a class="btn" href="${esc(SITE.coffeeUrl)}" target="_blank" rel="noopener" data-coffee-go>☕ Buy me a coffee</a>
      <button class="btn ghost" type="button" data-coffee-skip>Maybe later</button>
    </div>
  </div>
</div>`
    : "";
  const fab = SITE.coffeeUrl
    ? `<a class="coffee-fab" href="${esc(SITE.coffeeUrl)}" target="_blank" rel="noopener" aria-label="Buy me a coffee"><span aria-hidden="true">☕</span><b>Buy me a coffee</b></a>`
    : "";
  return `<footer class="site"><div class="wrap">
  <div class="foot-grid">
    <div class="foot-brand">
      ${logoHtml()}
      <p>${esc(SITE.blurb || SITE.tagline)}</p>
      ${socialLinks()}
    </div>
    <div><h4>Browse</h4><ul>
      <li><a href="/">Free SVG files</a></li><li><a href="/popular">Popular designs</a></li><li><a href="/trending">Trending designs</a></li>
      <li><a href="/palettes">Color palettes</a></li><li><a href="/palette">Palette generator</a></li><li><a href="/favorites">Your favourites</a></li>${etsy}
    </ul></div>
    <div><h4>Free tools</h4><ul>${tools}</ul></div>
    <div><h4>Learn</h4><ul>
      <li><a href="/blog/">Blog</a></li><li><a href="/about">About</a></li>
      <li><a href="/contact">Contact</a></li><li><a href="/privacy">Privacy policy</a></li><li><a href="/disclaimer">Disclaimer</a></li>
    </ul></div>
  </div>
  <div class="foot-bottom"><p class="copy">&copy; <span class="yr">2026</span> ${esc(SITE.copyName)}. All rights reserved.</p><p class="credit">Develop &amp; Concept by <strong>Great Udumbara</strong></p></div>
</div></footer>
${coffee}
${fab}
<div class="toast" id="toast" role="status" aria-live="polite"></div>`;
}

// ---------- sidebars ----------
export const SIDE_ICONS = {
  all: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><rect x="4" y="4" width="6.5" height="6.5" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
  trending: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M3 17l6-6 4 4 7-8m0 0h-5m5 0v5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  new: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
  popular: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 .3 1.5 1 2 2 2 0-3-1-5 1-8z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
  random: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 7h3c4 0 6 10 10 10h3M4 17h3c1.6 0 2.8-1.2 3.8-2.7M14 8.3C14.8 7.5 15.8 7 17 7h3m0 0l-2.5-2.5M20 7l-2.5 2.5m2.5 7.5l-2.5-2.5m2.5 2.5l-2.5 2.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  fav: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
};

const CAT_ICON_PATHS = {
  "Floral & Flowers": '<circle cx="12" cy="6.5" r="3"/><circle cx="17.5" cy="12" r="3"/><circle cx="12" cy="17.5" r="3"/><circle cx="6.5" cy="12" r="3"/><circle cx="12" cy="12" r="1.6"/>',
  "Nature & Plants": '<path d="M5 19c0-8 5-13 14-14 0 9-5 14-13 14"/><path d="M5 19c3-4 6-6 9-8"/>',
  "Animals & Pets": '<circle cx="7" cy="10" r="1.8"/><circle cx="11" cy="6.5" r="1.8"/><circle cx="15.5" cy="7" r="1.8"/><circle cx="18.5" cy="11" r="1.8"/><path d="M8.5 17c0-3 2-5 4-5s4 2 4 5c0 2-1.5 2.5-4 2.5S8.5 19 8.5 17z"/>',
  "Butterflies & Insects": '<path d="M12 8v10M12 8c-1-3-3-4-5-4-2.500 0-3 3-2 5s3 3 7 3M12 8c1-3 3-4 5-4 2.500 0 3 3 2 5s-3 3-7 3M12 14c-3 0-5 1.500-4.500 4 .5 2 3 1.500 4.500-1M12 14c3 0 5 1.500 4.500 4-.5 2-3 1.500-4.500-1"/>',
  "Christmas & Holidays": '<path d="M12 3l5 6h-3l4 5h-4l3 4H7l3-4H6l4-5H7z"/><path d="M12 18v3"/>',
  "Halloween": '<path d="M5 20V11a7 7 0 0 1 14 0v9l-2.500-2-2 2-2.500-2-2.500 2-2-2z"/><circle cx="9.500" cy="11" r="1"/><circle cx="14.500" cy="11" r="1"/>',
  "Easter & Seasonal": '<path d="M12 3c-3.500 0-6.500 6-6.500 11a6.500 6.500 0 0 0 13 0C18.500 9 15.500 3 12 3z"/><path d="M6 13l3-2 3 2 3-2 3 2"/>',
  "Love & Wedding": '<circle cx="9" cy="14" r="5"/><circle cx="15" cy="14" r="5"/><path d="M12 4l1.500 2.500L12 8.500 10.500 6.500z"/>',
  "Family & Mom Life": '<circle cx="8" cy="7" r="2.500"/><circle cx="16.500" cy="8.500" r="2"/><path d="M3.500 19c0-3.500 2-6 4.500-6s4.500 2.500 4.500 6M14 19c0-2.500 1-4.500 2.500-4.500S19.500 16.500 19.500 19"/>',
  "Quotes & Typography": '<path d="M5 13h5v5H5zM5 13c0-4 2-6 5-6M14 13h5v5h-5zM14 13c0-4 2-6 5-6"/>',
  "Business & Profession": '<rect x="3.500" y="7.500" width="17" height="12" rx="2"/><path d="M9 7.500V6a1.500 1.500 0 0 1 1.500-1.500h3A1.500 1.500 0 0 1 15 6v1.500M3.500 13h17"/>',
  "Education & Teachers": '<path d="M2.500 9.500L12 5l9.500 4.500L12 14z"/><path d="M6.500 12v4c0 1 2.500 2.500 5.500 2.500s5.500-1.500 5.500-2.500v-4M21.500 9.500V15"/>',
  "Sports & Fitness": '<path d="M6 8v8M3.500 10v4M18 8v8M20.500 10v4M6 12h12"/>',
  "Food & Drinks": '<path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M17 21V3c-2.500 1.500-3.500 4-3.500 7v3H17"/>',
  "Travel & Adventure": '<circle cx="12" cy="12" r="9"/><path d="M15.500 8.500l-2 5-5 2 2-5z"/>',
  "Retro & Vintage": '<rect x="3" y="7" width="18" height="12" rx="2"/><circle cx="12" cy="13" r="3.500"/><path d="M8 7l1.500-2.500h5L16 7"/>',
  "Boho & Cottagecore": '<path d="M3.500 12a8.500 7 0 0 1 17 0z"/><path d="M9.500 12v4.500a2.500 2.500 0 0 0 5 0V12"/><circle cx="8.500" cy="9" r=".6"/><circle cx="14" cy="8" r=".6"/>',
  "Western & Cowboy": '<path d="M3 15c2.500 0 3-1.500 3-4 0-2 1.500-4 3-4 1 0 2 1 3 1s2-1 3-1c1.500 0 3 2 3 4 0 2.500.5 4 3 4-1.500 3-5 4.500-9 4.500S4.500 18 3 15z"/>',
  "Faith & Religious": '<path d="M10 3h4v6h6v4h-6v8h-4v-8H4V9h6z"/>',
  "Hobbies & Lifestyle": '<path d="M12 3a9 9 0 1 0 0 18c1.500 0 2-1 1.500-2-.5-1.200 0-2.500 1.500-2.500H17a4 4 0 0 0 4-4C21 7 17 3 12 3z"/><circle cx="7.500" cy="11" r="1"/><circle cx="10.500" cy="7.500" r="1"/><circle cx="15" cy="7.500" r="1"/>',
};
const catIcon = (name) =>
  `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${CAT_ICON_PATHS[name] || '<circle cx="12" cy="12" r="4"/>'}</svg>`;

export function withSidebar(side, content) {
  return `<div class="with-side">${side}<div class="side-main">${content}</div></div>`;
}

// counts: [{category, n}] from the database (optional). active: "all" | "popular" | "trending" | "fav" | "cat:<name>"
export function svgSidebar(active = "all", counts = []) {
  const n = new Map(counts.map((c) => [c.category, c.n]));
  const link = (key, href, label, icon, extra = "") =>
    `<a href="${href}" class="side-link${active === key ? " on" : ""}"${active === key ? ' aria-current="page"' : ""}>${icon}<span>${label}</span>${extra}</a>`;
  const main = [
    link("all", "/", "All", SIDE_ICONS.all),
    link("popular", "/popular", "Popular", SIDE_ICONS.popular),
    link("trending", "/trending", "Trending", SIDE_ICONS.trending),
    link("fav", "/favorites", "Favourites", SIDE_ICONS.fav, '<em class="fav-count badge">0</em>'),
  ].join("");
  const cats = SVG_CATEGORIES.map((name) => {
    const on = active === "cat:" + name;
    const c = n.get(name);
    return `<a href="/category/${categorySlug(name)}" class="side-link${on ? " on" : ""}"${on ? ' aria-current="page"' : ""}>${catIcon(name)}<span>${esc(name)}</span>${c ? `<small>${c}</small>` : ""}</a>`;
  }).join("");
  // designs saved under older category names stay reachable
  const other = counts
    .filter((c) => !SVG_CATEGORIES.includes(c.category))
    .map((c) => {
      const on = active === "cat:" + c.category;
      return `<a href="/category/${categorySlug(c.category)}" class="side-link${on ? " on" : ""}">${catIcon(c.category)}<span>${esc(c.category)}</span><small>${c.n}</small></a>`;
    })
    .join("");
  return `<aside class="side" aria-label="Categories">
  <button class="side-toggle" type="button" aria-expanded="false">☰ Browse categories</button>
  <nav class="side-nav">${main}<hr>${cats}${other ? `<hr><div class="side-label">Other</div>${other}` : ""}</nav>
</aside>`;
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
    wide = false,
    keywords = "",
  } = o;
  const base = (SITE.url || origin || "").replace(/\/$/, "");
  const canonical = base ? base + path : "";
  const fullTitle = rawTitle ? title : `${title} | ${SITE.name}`;
  const ld = jsonLd ? (Array.isArray(jsonLd) ? jsonLd : [jsonLd]).map(jsonLdTag).join("\n") : "";
  const scriptTags = ["/js/site.js", "/js/bookmark.js", "/js/coffee.js", ...scripts].map((s) => `<script src="${s}?v=${ASSET_V}" defer></script>`).join("\n");
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(fullTitle)}</title>
<meta name="description" content="${esc(description)}">
${keywords ? `<meta name="keywords" content="${esc(keywords)}">` : ""}
${noindex ? '<meta name="robots" content="noindex,follow">' : ""}
${canonical ? `<link rel="canonical" href="${esc(canonical)}">` : ""}
<meta property="og:site_name" content="${esc(SITE.name)}">
<meta property="og:title" content="${esc(fullTitle)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:type" content="website">
${canonical ? `<meta property="og:url" content="${esc(canonical)}">` : ""}
<meta name="twitter:card" content="summary">
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="icon" href="/favicon-32.png" type="image/png" sizes="32x32">
<link rel="icon" href="/favicon-192.png" type="image/png" sizes="192x192">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<meta name="theme-color" content="#5BA084">
<script>${THEME_BOOT}</script>
<link rel="stylesheet" href="/style.css?v=${ASSET_V}">
${ld}
</head>
<body>
${header(active)}
<main class="wrap${wide ? " wide" : ""}">
${body}
</main>
${footer()}
${scriptTags}
</body>
</html>`;
}

export const DL_ICON = `<svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11m0 0l-4.5-4.5M12 15l4.5-4.5M5 19h14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

export function svgCard(item) {
  const slug = svgSlug(item);
  const title = esc(item.title);
  return `<article class="card">
  <a class="thumb" href="/svg/${slug}" aria-label="${title} SVG"><img src="/api/file/${item.id}" alt="${title} SVG" loading="lazy" width="220" height="220"></a>
  <div class="body">
    <h3 class="visually-hidden"><a href="/svg/${slug}">${title}</a></h3>
    <div class="actions">
      <a class="dl-link" href="/api/download/${item.id}" rel="nofollow">${DL_ICON}Download</a>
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
