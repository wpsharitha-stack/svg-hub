import { renderPage, svgCard, pager, html, esc, errorPage, svgSidebar, withSidebar } from "../lib/layout.js";
import { listSvgs, getCategories, likeEscape, pageParam } from "../lib/db.js";

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const q = (url.searchParams.get("q") || "").trim().slice(0, 80);
  const page = pageParam(url);

  let list = { items: [], hasNext: false };
  let cats = [];
  try { cats = await getCategories(env); } catch (err) { console.error("cats failed", err); }
  if (q) {
    const like = `%${likeEscape(q)}%`;
    try {
      list = await listSvgs(env, {
        where: "(title LIKE ? ESCAPE '\\' OR tags LIKE ? ESCAPE '\\' OR description LIKE ? ESCAPE '\\' OR category LIKE ? ESCAPE '\\')",
        params: [like, like, like, like],
        sort: "popular",
        page,
      });
    } catch (err) {
      console.error("search failed", err);
      return errorPage(url.origin);
    }
  }

  const results = q
    ? list.items.length
      ? `<div class="grid">${list.items.map(svgCard).join("")}</div>`
      : `<p class="empty">No designs matched "${esc(q)}". Try a shorter word, or <a href="/">browse all categories</a>.</p>`
    : `<p class="empty">Type a word above to search the designs.</p>`;

  const content = `<h1 style="margin-top:0">${q ? `Search results for "${esc(q)}"` : "Search designs"}</h1>
<form class="search" action="/search" method="get" role="search" style="margin:12px 0 20px">
  <label class="visually-hidden" for="q">Search designs</label>
  <input type="search" id="q" name="q" value="${esc(q)}" placeholder="Search designs" maxlength="80">
  <button class="btn" type="submit">Search</button>
</form>
${results}
${q ? pager("/search", page, list.hasNext, `q=${encodeURIComponent(q)}`) : ""}`;

  // Search result pages are kept out of Google's index (thin, duplicate content).
  return html(
    renderPage({
      title: q ? `Search: ${q}` : "Search",
      description: "Search free SVG files.",
      path: "/search",
      origin: url.origin,
      noindex: true,
      active: "svgs",
      wide: true,
      body: withSidebar(svgSidebar("all", cats), content),
    }),
    200,
    "public, max-age=60"
  );
}
