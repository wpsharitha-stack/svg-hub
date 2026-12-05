import { renderPage, svgCard, pager, html, errorPage, notFoundPage } from "../lib/layout.js";
import { listSvgs, pageParam } from "../lib/db.js";

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const page = pageParam(url);
  let list;
  try {
    list = await listSvgs(env, { sort: "popular", page });
  } catch (err) {
    console.error("popular failed", err);
    return errorPage(url.origin);
  }
  if (page > 1 && !list.items.length) return notFoundPage(url.origin, "page");

  const body = `<h1>Popular SVG designs</h1>
<p class="lead">The most downloaded free SVG files on the site.</p>
<div class="grid">${list.items.length ? list.items.map(svgCard).join("") : '<p class="empty">Nothing here yet.</p>'}</div>
${pager("/popular", page, list.hasNext)}`;

  return html(
    renderPage({
      title: `Most Popular Free SVG Files${page > 1 ? ` (Page ${page})` : ""}`,
      description: "The most downloaded free SVG files: popular designs for Cricut, Silhouette and crafting projects.",
      path: `/popular${page > 1 ? `?page=${page}` : ""}`,
      origin: url.origin,
      active: "popular",
      body,
    })
  );
}
