import { requireAdmin, json } from "../../../lib/auth.js";
import { ensurePaletteTables, syncPalettes, baseSlugs } from "../../../lib/palettes.js";

// POST JSON: { slug }               -> delete (admin-added: removed; built-in: hidden from the site)
//            { slug, restore:true } -> bring a hidden built-in palette back
export async function onRequestPost({ request, env }) {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  let b;
  try { b = await request.json(); } catch { return json({ error: "Bad request." }, 400); }
  const slug = String(b.slug || "").trim().toLowerCase();
  if (!/^[a-z0-9-]{1,120}$/.test(slug)) return json({ error: "Bad palette." }, 400);
  try {
    await ensurePaletteTables(env);
    if (b.restore) {
      await env.DB.prepare("DELETE FROM palette_hidden WHERE slug = ?").bind(slug).run();
    } else if (baseSlugs().has(slug)) {
      await env.DB.prepare("INSERT OR IGNORE INTO palette_hidden (slug) VALUES (?)").bind(slug).run();
    } else {
      const r = await env.DB.prepare("DELETE FROM palette_custom WHERE slug = ?").bind(slug).run();
      if (!r.meta || r.meta.changes === 0) return json({ error: "Palette not found." }, 404);
    }
    await syncPalettes(env, true);
    return json({ ok: true });
  } catch (err) {
    console.error("palette delete failed", err);
    return json({ error: "Database error." }, 500);
  }
}
