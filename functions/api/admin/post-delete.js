import { requireAdmin, json } from "../../../lib/auth.js";
import { ensurePosts } from "../../../lib/posts.js";

// POST JSON: { id }
export async function onRequestPost({ request, env }) {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  let b;
  try { b = await request.json(); } catch { return json({ error: "Bad request." }, 400); }
  const id = parseInt(b.id, 10);
  if (!Number.isInteger(id)) return json({ error: "id is required." }, 400);
  try {
    await ensurePosts(env);
    const r = await env.DB.prepare("DELETE FROM posts WHERE id = ?").bind(id).run();
    if (!r.meta || r.meta.changes === 0) return json({ error: "Post not found." }, 404);
    return json({ ok: true });
  } catch (err) {
    console.error("post delete failed", err);
    return json({ error: "Database error." }, 500);
  }
}
