import { renderPage, svgCard, pager, html, errorPage, notFoundPage, svgSidebar, withSidebar } from "../lib/layout.js";
import { listSvgs, getCategories, pageParam } from "../lib/db.js";

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const page = pageParam(url);
  let list, cats;
  try {
    [list, cats] = await Promise.all([listSvgs(env, { sort: "trending", page }), getCategories(env)]);
  } catch (err) {
    console.error("trending failed", err);
    return errorPage(url.origin);
  }
  if (page > 1 && !list.items.length) return notFoundPage(url.origin, "page");

  const content = `<h1 style="margin-top:0">Trending SVG designs</h1>
<p class="lead">Designs that are getting the most downloads right now, with newer designs getting a boost.</p>
<div class="grid">${list.items.length ? list.items.map(svgCard).join("") : '<p class="empty">Nothing here yet.</p>'}</div>
${pager("/trending", page, list.hasNext)}`;

  return html(
    renderPage({
      title: `Trending Free SVG Files${page > 1 ? ` (Page ${page})` : ""}`,
      description: "Trending free SVG files: the designs people are downloading right now for Cricut, Silhouette and crafting projects.",
      path: `/trending${page > 1 ? `?page=${page}` : ""}`,
      origin: url.origin,
      active: "svgs",
      wide: true,
      body: withSidebar(svgSidebar("trending", cats), content),
    })
  );
}
