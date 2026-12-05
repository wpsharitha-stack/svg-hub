import { renderPage, svgCard, pager, html, esc, categorySlug, notFoundPage, errorPage } from "../../lib/layout.js";
import { listSvgs, getCategories, pageParam } from "../../lib/db.js";

export async function onRequestGet({ request, params, env }) {
  const url = new URL(request.url);
  const page = pageParam(url);
  let cats, list, current;
  try {
    cats = await getCategories(env);
    current = cats.find((c) => categorySlug(c.category) === params.slug);
    if (!current) return notFoundPage(url.origin, "category");
    list = await listSvgs(env, { where: "category = ?", params: [current.category], sort: "new", page });
  } catch (err) {
    console.error("category failed", err);
    return errorPage(url.origin);
  }
  if (page > 1 && !list.items.length) return notFoundPage(url.origin, "page");

  const chips = cats
    .map((c) => {
      const on = c.category === current.category;
      return `<a class="chip${on ? " on" : ""}" href="/category/${categorySlug(c.category)}"${on ? ' aria-current="page"' : ""}>${esc(c.category)} <small>${c.n}</small></a>`;
    })
    .join("");

  const name = esc(current.category);
  const body = `<nav class="crumbs" aria-label="Breadcrumb"><a href="/">Free SVGs</a> › ${name}</nav>
<h1>Free ${name} SVG files</h1>
<p class="lead">${current.n} free ${name.toLowerCase()} SVG design${current.n === 1 ? "" : "s"} for cutting machines, crafts and digital projects.</p>
<div class="chips">${chips}</div>
<div class="grid">${list.items.map(svgCard).join("")}</div>
${pager(`/category/${params.slug}`, page, list.hasNext)}`;

  return html(
    renderPage({
      title: `Free ${current.category} SVG Files${page > 1 ? ` (Page ${page})` : ""}`,
      description: `Download free ${current.category.toLowerCase()} SVG files for Cricut, Silhouette and design projects. ${current.n} designs available.`,
      path: `/category/${params.slug}${page > 1 ? `?page=${page}` : ""}`,
      origin: url.origin,
      active: "svgs",
      body,
    })
  );
}
