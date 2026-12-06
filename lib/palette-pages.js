import { renderPage, html, esc, pager } from "./layout.js";
import { paletteGrid, paletteSidebar, withSidebar, PAGE } from "./palettes.js";

// Shared page for every palette list that has the sidebar (new / popular / random / category).
export function paletteListPage({ url, list, page, h1, lead, active, path, title, description, crumbs = "", noindex = false, cache, extra = "", pagerBase = null }) {
  const slice = pagerBase === false ? list : list.slice((page - 1) * PAGE, page * PAGE);
  const hasNext = pagerBase === false ? false : list.length > page * PAGE;
  const content = `${crumbs}<h1>${esc(h1)}</h1>
<p class="lead">${lead}</p>
${extra}
<div class="pal-grid">${paletteGrid(slice)}</div>
${pagerBase === false ? "" : pager(pagerBase || path, page, hasNext)}`;
  return html(
    renderPage({
      title,
      description,
      body: withSidebar(paletteSidebar(active), content),
      path: page > 1 && !noindex ? `${path}?page=${page}` : path,
      origin: url.origin,
      active: "palettes",
      noindex,
      wide: true,
      scripts: ["/js/palettes.js"],
    }),
    200,
    cache
  );
}

export const pageNum = (url, max = 200) => Math.max(1, Math.min(max, parseInt(url.searchParams.get("page") || "1", 10) || 1));
