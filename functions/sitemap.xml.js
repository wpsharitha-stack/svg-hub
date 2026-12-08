import { SITE, TOOLS, ARTICLES, toolHref } from "../lib/config.js";
import { svgSlug, categorySlug } from "../lib/layout.js";
import { PALETTES, CATEGORIES, catSlug, syncPalettes } from "../lib/palettes.js";
import { dbPosts } from "../lib/posts.js";

const xml = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export async function onRequestGet({ request, env }) {
  await syncPalettes(env);
  const url = new URL(request.url);
  const base = (SITE.url || url.origin).replace(/\/$/, "");
  const entries = [];
  const add = (path, lastmod, priority) => entries.push({ loc: base + path, lastmod, priority });

  add("/", undefined, "1.0");
  add("/popular", undefined, "0.8");
  add("/palette", undefined, "0.6");
  add("/palettes", undefined, "0.9");
  add("/trending", undefined, "0.7");
  add("/palettes/new", undefined, "0.6");
  add("/palettes/popular", undefined, "0.6");
  CATEGORIES.forEach((c) => add(`/palettes/category/${catSlug(c[0])}`, undefined, "0.7"));
  PALETTES.forEach((p) => add(`/palettes/${p.slug}`, undefined, "0.5"));
  add("/tools/", undefined, "0.8");
  TOOLS.filter((t) => !t.href).forEach((t) => add(toolHref(t), undefined, "0.8"));
  add("/blog/", undefined, "0.7");
  ARTICLES.forEach((a) => add(`/blog/${a.slug}`, a.date, "0.7"));
  (await dbPosts(env)).forEach((p) => add(`/blog/${p.slug}`, (p.updated_at || p.created_at || "").slice(0, 10), "0.7"));
  add("/about", undefined, "0.3");
  add("/contact", undefined, "0.3");
  add("/privacy", undefined, "0.2");
  add("/disclaimer", undefined, "0.2");

  try {
    const cats = await env.DB.prepare("SELECT category, MAX(created_at) AS m FROM svgs GROUP BY category").all();
    (cats.results || []).forEach((c) => add(`/category/${categorySlug(c.category)}`, (c.m || "").slice(0, 10), "0.7"));
    const rows = await env.DB.prepare("SELECT id, title, created_at FROM svgs ORDER BY id DESC LIMIT 45000").all();
    (rows.results || []).forEach((r) => add(`/svg/${svgSlug(r)}`, (r.created_at || "").slice(0, 10), "0.6"));
  } catch (err) {
    console.error("sitemap db failed", err);
  }

  const body =
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    entries
      .map(
        (e) =>
          `  <url><loc>${xml(e.loc)}</loc>${e.lastmod ? `<lastmod>${xml(e.lastmod)}</lastmod>` : ""}<priority>${e.priority}</priority></url>`
      )
      .join("\n") +
    `\n</urlset>\n`;

  return new Response(body, {
    headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  });
}
