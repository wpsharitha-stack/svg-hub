import { renderPage, html, esc } from "../../lib/layout.js";
import { allPosts } from "../../lib/posts.js";

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const posts = await allPosts(env);
  const body = `<h1>Blog</h1>
<p class="lead">Guides for crafters and designers.</p>
<div class="post-list">${posts
    .map((a) => `<a class="post" href="${esc(a.href)}"><h3>${esc(a.title)}</h3><p>${esc(a.description)}</p></a>`)
    .join("")}</div>`;
  return html(
    renderPage({
      title: "Blog: SVG, Crafting and Design Guides",
      description: "Guides for crafters and designers: using SVG files with Cricut and Silhouette, choosing file formats and color palettes.",
      path: "/blog/",
      origin: url.origin,
      active: "blog",
      body,
    })
  );
}
