// Builds the static HTML pages (tools, blog, palette, about...) into /public.
// Run after editing anything in /src or lib/config.js:   node scripts/build-static.mjs
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { SITE, TOOLS, TOOL_GROUPS, ARTICLES, toolHref } from "../lib/config.js";
import { renderPage, esc } from "../lib/layout.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(join(root, p), "utf8");
function write(rel, content) {
  const full = join(root, "public", rel);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, content);
  console.log("  wrote public/" + rel);
}
const base = SITE.url ? SITE.url.replace(/\/$/, "") : "";
const fill = (s) => s.replaceAll("__EMAIL__", esc(SITE.contactEmail)).replaceAll("__LICENSE__", esc(SITE.license));

// ---- tools ----
// Every tool page gets the same shell: breadcrumb, header card (icon, title, badges), the tool, then related tools.
function toolShell(t, src) {
  const take = (re) => { const m = src.match(re); if (m) src = src.replace(m[0], ""); return m ? m[0].trim() : ""; };
  const crumbs = take(/<nav class="crumbs"[\s\S]*?<\/nav>\s*/);
  const h1 = take(/<h1>[\s\S]*?<\/h1>\s*/);
  const lead = take(/<p class="lead">[\s\S]*?<\/p>\s*/);
  const same = TOOLS.filter((x) => x.slug !== t.slug && x.group === t.group);
  const others = TOOLS.filter((x) => x.slug !== t.slug && x.group !== t.group);
  const rel = [...same, ...others].slice(0, 3)
    .map((x) => `<a class="tool-card" href="${toolHref(x)}"><div class="ico" aria-hidden="true">${x.icon}</div><h3>${esc(x.name)}</h3><p>${esc(x.short)}</p></a>`).join("");
  return `${crumbs}
<header class="tool-hero">
  <div class="th-ico" aria-hidden="true">${t.icon}</div>
  <div class="th-txt">${h1}${lead}
    <ul class="th-badges"><li>✓ 100% free</li><li>🔒 Runs in your browser</li><li>⚡ No sign-up</li><li class="th-grp">${esc(t.group)}</li></ul>
  </div>
</header>
${src}
<section class="related" aria-label="More free tools"><div class="section-head"><h2>More free tools</h2><a href="/tools/">All tools →</a></div><div class="tool-grid">${rel}</div></section>`;
}
for (const t of TOOLS.filter((x) => !x.href)) {
  write(
    `tools/${t.slug}.html`,
    renderPage({
      title: t.name,
      description: t.description,
      path: `/tools/${t.slug}`,
      active: "tools",
      scripts: [...(t.extraScripts || []), `/js/tools/${t.slug}.js`],
      body: toolShell(t, read(`src/tools/${t.slug}.html`)),
      jsonLd: {
        "@context": "https://schema.org",
        "@type": "WebApplication",
        name: t.name,
        description: t.description,
        applicationCategory: "UtilitiesApplication",
        operatingSystem: "Any (web browser)",
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
        ...(base ? { url: `${base}/tools/${t.slug}` } : {}),
      },
    })
  );
}

const toolCard = (t) => `<a class="tool-card" href="${toolHref(t)}" data-q="${esc((t.name + " " + t.short + " " + t.group).toLowerCase())}"><div class="ico" aria-hidden="true">${t.icon}</div><h3>${esc(t.name)}</h3><p>${esc(t.short)}</p><span class="tool-go" aria-hidden="true">Open tool →</span></a>`;
const slugG = (g) => g.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const groups = TOOL_GROUPS.map((g) => ({ g, list: TOOLS.filter((t) => t.group === g) })).filter((x) => x.list.length);
write(
  "tools/index.html",
  renderPage({
    title: "Free Online Tools for Designers and Crafters",
    description: "Free browser tools: SVG optimizer, SVG to PNG, SVG color editor, color converter, contrast checker, image compressor, QR code and favicon generator, CSS shadow and pattern generators and more.",
    path: "/tools/",
    active: "tools",
    scripts: ["/js/tools-hub.js"],
    body: `<section class="hub-hero">
  <h1>Free online tools</h1>
  <p class="lead">${TOOLS.length} handy tools for designers, crafters and website owners. They all run in your browser, so your files are never uploaded.</p>
  <div class="hub-search"><input type="search" id="hub-q" placeholder="Search tools (e.g. svg, color, qr)" aria-label="Search tools" autocomplete="off"></div>
  <div class="chips hub-chips" id="hub-chips"><button type="button" class="chip on" data-g="all">All</button>${groups.map((x) => `<button type="button" class="chip" data-g="${slugG(x.g)}">${esc(x.g)}</button>`).join("")}</div>
</section>
${groups.map((x) => `<section class="hub-group" data-g="${slugG(x.g)}"><h2>${esc(x.g)}</h2><div class="tool-grid">${x.list.map(toolCard).join("")}</div></section>`).join("\n")}
<p class="empty" id="hub-empty" hidden>No tools match your search.</p>
<section class="prose">
  <h2>Why use browser-based tools?</h2>
  <p>Because the work happens on your own device, these tools are fast, free and private. There is nothing to install, no account to create and no watermark on the results.</p>
  <p>Looking for designs to use them with? Browse our <a href="/">free SVG files</a> or the <a href="/palettes">color palette library</a>.</p>
</section>`,
  })
);

// ---- blog ----
for (const a of ARTICLES) {
  write(
    `blog/${a.slug}.html`,
    renderPage({
      title: a.title,
      description: a.description,
      path: `/blog/${a.slug}`,
      active: "blog",
      body: `<nav class="crumbs" aria-label="Breadcrumb"><a href="/blog/">Blog</a> › ${esc(a.title)}</nav>
<h1>${esc(a.title)}</h1>
${read(`src/blog/${a.slug}.html`)}`,
      jsonLd: {
        "@context": "https://schema.org",
        "@type": "Article",
        headline: a.title,
        description: a.description,
        datePublished: a.date,
        dateModified: a.date,
        publisher: { "@type": "Organization", name: SITE.name },
        ...(base ? { mainEntityOfPage: `${base}/blog/${a.slug}` } : {}),
      },
    })
  );
}
// (the blog index is a Pages Function now: functions/blog/index.js)

// ---- other pages ----
write(
  "palette.html",
  renderPage({
    title: "Color Palette Generator",
    description: "Generate beautiful color palettes in one click. Lock colors you like, choose a harmony mode, copy HEX codes and save palettes.",
    path: "/palette",
    active: "palettes",
    scripts: ["/js/palette.js"],
    body: read("src/pages/palette.html"),
  })
);
write(
  "favorites.html",
  renderPage({
    title: "Your Favourites",
    description: "Designs you saved on this device.",
    path: "/favorites",
    noindex: true,
    scripts: ["/js/favorites.js", "/js/palettes.js"],
    body: read("src/pages/favorites.html"),
  })
);
write("about.html", renderPage({ title: "About", description: `About ${SITE.name}: free SVG designs and browser tools.`, path: "/about", body: fill(read("src/pages/about.html")) }));
write("contact.html", renderPage({ title: "Contact", description: `Contact ${SITE.name}.`, path: "/contact", body: fill(read("src/pages/contact.html")) }));
write("disclaimer.html", renderPage({ title: "Disclaimer", description: `Disclaimer for ${SITE.name}: content, licensing, advertising and external links.`, path: "/disclaimer", body: fill(read("src/pages/disclaimer.html")) }));
write("privacy.html", renderPage({ title: "Privacy Policy", description: `Privacy policy for ${SITE.name}.`, path: "/privacy", body: fill(read("src/pages/privacy.html")) }));
console.log("Done.");
