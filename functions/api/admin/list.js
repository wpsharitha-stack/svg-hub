import { requireAdmin, json } from "../../../lib/auth.js";
import { SVG_CATEGORIES } from "../../../lib/config.js";

export async function onRequestGet({ request, env }) {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  const r = await env.DB.prepare(
    "SELECT id, title, category, tags, description, file_key, downloads, created_at FROM svgs ORDER BY id DESC LIMIT 1000"
  ).all();
  return json({ items: r.results || [], categories: SVG_CATEGORIES });
}
