import { requireAdmin, json } from "../../../lib/auth.js";
import { cleanText, cleanTags } from "../../../lib/svgcheck.js";

// POST JSON: { id, title, category, tags, description }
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
  const title = cleanText(b.title, 120);
  const category = cleanText(b.category, 40);
  if (!Number.isInteger(id) || !title || !category) return json({ error: "id, title and category are required." }, 400);

  const res = await env.DB.prepare(
    "UPDATE svgs SET title = ?, category = ?, tags = ?, description = ? WHERE id = ?"
  )
    .bind(title, category, cleanTags(b.tags), cleanText(b.description, 400), id)
    .run();
  if (!res.meta?.changes) return json({ error: "Design not found." }, 404);
  return json({ ok: true });
}
