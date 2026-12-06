import { SITE } from "../../lib/config.js";
import { renderPage, html, esc } from "../../lib/layout.js";
import { dbPost, renderMarkdown } from "../../lib/posts.js";

// Posts written in the admin page are served here. Anything else (the built-in
// articles) falls through to the static files.
export async function onRequestGet({ request, params, env, next }) {
  const url = new URL(request.url);
  let post = null;
  try {
    post = await dbPost(env, String(params.slug).toLowerCase());
  } catch (err) {
    console.error("blog post lookup failed", err);
  }
  if (!post) return next();

  const date = (post.created_at || "").slice(0, 10);
  const body = `<nav class="crumbs" aria-label="Breadcrumb"><a href="/blog/">Blog</a> › ${esc(post.title)}</nav>
<h1>${esc(post.title)}</h1>
<p class="meta-line">${esc(date)}</p>
<div class="prose">${renderMarkdown(post.body)}</div>`;
  return html(
    renderPage({
      title: post.title,
      description: post.description || post.title,
      path: `/blog/${post.slug}`,
      origin: url.origin,
      active: "blog",
      body,
      jsonLd: {
        "@context": "https://schema.org",
        "@type": "Article",
        headline: post.title,
        description: post.description || post.title,
        datePublished: date,
        dateModified: (post.updated_at || post.created_at || "").slice(0, 10),
        publisher: { "@type": "Organization", name: SITE.name },
      },
    }),
    200,
    "public, max-age=60"
  );
}
