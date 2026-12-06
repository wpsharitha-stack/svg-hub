import { requireAdmin, json } from "../../../lib/auth.js";
import { ensurePosts } from "../../../lib/posts.js";

// GET /api/admin/posts          -> list (no body text)
// GET /api/admin/posts?id=5     -> one post with its body (for editing)
export async function onRequestGet({ request, env }) {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  try {
    await ensurePosts(env);
    const id = parseInt(new URL(request.url).searchParams.get("id") || "", 10);
    if (Number.isInteger(id)) {
      const post = await env.DB.prepare("SELECT id, slug, title, description, body, created_at, updated_at FROM posts WHERE id = ?").bind(id).first();
      return post ? json({ post }) : json({ error: "Post not found." }, 404);
    }
    const r = await env.DB.prepare("SELECT id, slug, title, description, created_at, updated_at FROM posts ORDER BY id DESC LIMIT 500").all();
    return json({ items: r.results || [] });
  } catch (err) {
    console.error("posts list failed", err);
    return json({ error: "Database error." }, 500);
  }
}
