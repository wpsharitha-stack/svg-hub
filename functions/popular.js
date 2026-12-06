import { renderPage, svgCard, pager, html, errorPage, notFoundPage, svgSidebar, withSidebar } from "../lib/layout.js";
import { listSvgs, getCategories, pageParam } from "../lib/db.js";

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const page = pageParam(url);
  let list, cats;
  try {
    [list, cats] = await Promise.all([listSvgs(env, { sort: "popular", page }), getCategories(env)]);
  } catch (err) {
    console.error("popular failed", err);
    return errorPage(url.origin);
  }
  if (page > 1 && !list.items.length) return notFoundPage(url.origin, "page");

  const content = `<h1 style="margin-top:0">Popular SVG designs</h1>
<p class="lead">The most downloaded free SVG files on the site.</p>
<div class="grid">${list.items.length ? list.items.map(svgCard).join("") : '<p class="empty">Nothing here yet.</p>'}</div>
${pager("/popular", page, list.hasNext)}`;

  return html(
    renderPage({
      title: `Most Popular Free SVG Files${page > 1 ? ` (Page ${page})` : ""}`,
      description: "The most downloaded free SVG files: popular designs for Cricut, Silhouette and crafting projects.",
      path: `/popular${page > 1 ? `?page=${page}` : ""}`,
      origin: url.origin,
      active: "svgs",
      wide: true,
      body: withSidebar(svgSidebar("popular", cats), content),
    })
  );
}
