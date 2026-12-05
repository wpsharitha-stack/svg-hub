import { requireAdmin, json } from "../../../lib/auth.js";

// POST JSON: { id }  -> removes the database row and the file in R2
export async function onRequestPost({ request, env }) {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;

  let b;
  try {
    b = await request.json();
  } catch {
    return json({ error: "Bad request." }, 400);
  }
  const id = parseInt(b.id, 10);
  if (!Number.isInteger(id)) return json({ error: "id is required." }, 400);

  const row = await env.DB.prepare("SELECT file_key FROM svgs WHERE id = ?").bind(id).first();
  if (!row) return json({ error: "Design not found." }, 404);

  await env.DB.prepare("DELETE FROM svgs WHERE id = ?").bind(id).run();
  // Only delete the file if no other row still points at it.
  const other = await env.DB.prepare("SELECT 1 AS x FROM svgs WHERE file_key = ? LIMIT 1").bind(row.file_key).first();
  if (!other) await env.BUCKET.delete(row.file_key);
  return json({ ok: true });
}
