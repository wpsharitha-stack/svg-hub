import { renderPage, svgCard, pager, html, esc, categorySlug, notFoundPage, errorPage, svgSidebar, withSidebar } from "../../lib/layout.js";
import { SVG_CATEGORIES } from "../../lib/config.js";
import { listSvgs, getCategories, pageParam } from "../../lib/db.js";

export async function onRequestGet({ request, params, env }) {
  const url = new URL(request.url);
  const page = pageParam(url);
  let cats, list, current;
  try {
    cats = await getCategories(env);
    const fixed = SVG_CATEGORIES.find((c) => categorySlug(c) === params.slug);
    current = cats.find((c) => categorySlug(c.category) === params.slug) || (fixed && { category: fixed, n: 0 });
    if (!current) return notFoundPage(url.origin, "category");
    list = await listSvgs(env, { where: "category = ?", params: [current.category], sort: "new", page });
  } catch (err) {
    console.error("category failed", err);
    return errorPage(url.origin);
  }
  if (page > 1 && !list.items.length) return notFoundPage(url.origin, "page");

  const name = esc(current.category);
  const content = `<nav class="crumbs" aria-label="Breadcrumb"><a href="/">Free SVGs</a> › ${name}</nav>
<h1 style="margin-top:8px">Free ${name} SVG files</h1>
<p class="lead">${current.n} free ${name.toLowerCase()} SVG design${current.n === 1 ? "" : "s"} for cutting machines, crafts and digital projects.</p>
${list.items.length ? `<div class="grid">${list.items.map(svgCard).join("")}</div>` : `<p class="empty">New ${name.toLowerCase()} designs are coming soon. <a href="/">Browse all designs</a>.</p>`}
${pager(`/category/${params.slug}`, page, list.hasNext)}`;

  return html(
    renderPage({
      title: `Free ${current.category} SVG Files${page > 1 ? ` (Page ${page})` : ""}`,
      description: `Download free ${current.category.toLowerCase()} SVG files for Cricut, Silhouette and design projects. ${current.n} designs available.`,
      path: `/category/${params.slug}${page > 1 ? `?page=${page}` : ""}`,
      origin: url.origin,
      active: "svgs",
      wide: true,
      noindex: current.n === 0,
      body: withSidebar(svgSidebar("cat:" + current.category, cats), content),
    })
  );
}
