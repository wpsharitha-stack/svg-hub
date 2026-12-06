import { requireAdmin, json } from "../../../lib/auth.js";
import { ensurePosts, slugify, validSlug, RESERVED_SLUGS } from "../../../lib/posts.js";

// POST JSON: { id?, title, slug?, description?, body }
export async function onRequestPost({ request, env }) {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  let b;
  try { b = await request.json(); } catch { return json({ error: "Bad request." }, 400); }

  const title = String(b.title || "").trim().slice(0, 140);
  const description = String(b.description || "").trim().slice(0, 300);
  const body = String(b.body || "").replace(/\r\n?/g, "\n");
  if (!title) return json({ error: "Title is required." }, 400);
  if (!body.trim()) return json({ error: "The post text is empty." }, 400);
  if (body.length > 60000) return json({ error: "Post is too long (max 60,000 characters)." }, 400);

  let slug = String(b.slug || "").trim().toLowerCase() || slugify(title);
  if (!validSlug(slug)) return json({ error: "Address (slug) may only contain a-z, 0-9 and hyphens." }, 400);
  if (RESERVED_SLUGS.has(slug)) return json({ error: `"${slug}" is already used by a built-in page. Choose another address.` }, 400);

  try {
    await ensurePosts(env);
    const id = parseInt(b.id, 10);
    if (Number.isInteger(id)) {
      const clash = await env.DB.prepare("SELECT id FROM posts WHERE slug = ? AND id != ?").bind(slug, id).first();
      if (clash) return json({ error: "Another post already uses that address." }, 409);
      const r = await env.DB.prepare("UPDATE posts SET slug = ?, title = ?, description = ?, body = ?, updated_at = datetime('now') WHERE id = ?")
        .bind(slug, title, description, body, id).run();
      if (!r.meta || r.meta.changes === 0) return json({ error: "Post not found." }, 404);
      return json({ ok: true, id, slug });
    }
    // new post: make the slug unique automatically
    let final = slug, n = 2;
    while (await env.DB.prepare("SELECT 1 AS x FROM posts WHERE slug = ?").bind(final).first()) {
      final = `${slug}-${n++}`;
      if (n > 50) return json({ error: "Could not find a free address." }, 409);
    }
    const r = await env.DB.prepare("INSERT INTO posts (slug, title, description, body) VALUES (?, ?, ?, ?)")
      .bind(final, title, description, body).run();
    return json({ ok: true, id: r.meta?.last_row_id ?? null, slug: final });
  } catch (err) {
    console.error("post save failed", err);
    return json({ error: "Database error." }, 500);
  }
}
