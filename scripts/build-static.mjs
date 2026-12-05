// Builds the static HTML pages (tools, blog, palette, about...) into /public.
// Run after editing anything in /src or lib/config.js:   node scripts/build-static.mjs
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { SITE, TOOLS, ARTICLES } from "../lib/config.js";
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
for (const t of TOOLS) {
  const extra = t.slug === "qr-code-generator" ? ["/js/qr-encoder.js"] : [];
  write(
    `tools/${t.slug}.html`,
    renderPage({
      title: t.name,
      description: t.description,
      path: `/tools/${t.slug}`,
      active: "tools",
      scripts: [...extra, `/js/tools/${t.slug}.js`],
      body: read(`src/tools/${t.slug}.html`),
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

const toolCards = TOOLS.map(
  (t) => `<a class="tool-card" href="/tools/${t.slug}"><div class="ico" aria-hidden="true">${t.icon}</div><h3>${esc(t.name)}</h3><p>${esc(t.short)}</p></a>`
).join("");
write(
  "tools/index.html",
  renderPage({
    title: "Free Online Tools for Designers and Crafters",
    description: "Free browser tools: SVG to PNG, QR code generator, image resizer, WebP converter, image color picker and CSS gradient generator.",
    path: "/tools/",
    active: "tools",
    body: `<h1>Free online tools</h1>
<p class="lead">Handy tools for designers, crafters and website owners. They all run in your browser, so your files are never uploaded.</p>
<div class="tool-grid">${toolCards}</div>
<section class="prose">
  <h2>Why use browser-based tools?</h2>
  <p>Because the work happens on your own device, these tools are fast, free and private. There is nothing to install, no account to create and no watermark on the results.</p>
  <p>Looking for designs to use them with? Browse our <a href="/">free SVG files</a> or the <a href="/palette">color palette generator</a>.</p>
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
write(
  "blog/index.html",
  renderPage({
    title: "Blog: SVG, Crafting and Design Guides",
    description: "Guides for crafters and designers: using SVG files with Cricut and Silhouette, choosing file formats and color palettes.",
    path: "/blog/",
    active: "blog",
    body: `<h1>Blog</h1>
<p class="lead">Guides for crafters and designers.</p>
<div class="post-list">${ARTICLES.map(
      (a) => `<a class="post" href="/blog/${a.slug}"><h3>${esc(a.title)}</h3><p>${esc(a.description)}</p></a>`
    ).join("")}</div>`,
  })
);

// ---- other pages ----
write(
  "palette.html",
  renderPage({
    title: "Color Palette Generator",
    description: "Generate beautiful color palettes in one click. Lock colors you like, choose a harmony mode, copy HEX codes and save palettes.",
    path: "/palette",
    active: "palette",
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
    scripts: ["/js/favorites.js"],
    body: read("src/pages/favorites.html"),
  })
);
write("about.html", renderPage({ title: "About", description: `About ${SITE.name}: free SVG designs and browser tools.`, path: "/about", body: fill(read("src/pages/about.html")) }));
write("contact.html", renderPage({ title: "Contact", description: `Contact ${SITE.name}.`, path: "/contact", body: fill(read("src/pages/contact.html")) }));
write("privacy.html", renderPage({ title: "Privacy Policy", description: `Privacy policy for ${SITE.name}.`, path: "/privacy", body: fill(read("src/pages/privacy.html")) }));
console.log("Done.");
