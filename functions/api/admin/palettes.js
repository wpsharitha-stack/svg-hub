import { requireAdmin, json } from "../../../lib/auth.js";
import { syncPalettes, searchPalettes, CATEGORIES, ensurePaletteTables, getPalette, baseSlugs } from "../../../lib/palettes.js";

// GET ?q=&category=&page=  -> palettes (60 per page, newest admin-added first)
// GET ?hidden=1           -> built-in palettes you deleted (so they can be restored)
export async function onRequestGet({ request, env }) {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  const url = new URL(request.url);
  try {
    await syncPalettes(env, true);
    if (url.searchParams.get("hidden")) {
      await ensurePaletteTables(env);
      const r = await env.DB.prepare("SELECT slug FROM palette_hidden ORDER BY slug").all();
      return json({ hidden: (r.results || []).map((x) => x.slug) });
    }
    const q = (url.searchParams.get("q") || "").slice(0, 60);
    const category = CATEGORIES.find((c) => c[0] === url.searchParams.get("category"))?.[0] || "";
    const page = Math.max(1, parseInt(url.searchParams.get("page") || "1", 10) || 1);
    const all = searchPalettes({ q, category }).slice().sort((a, b) => (b.custom ? 1 : 0) - (a.custom ? 1 : 0) || (b.custom ? b.id - a.id : 0));
    const items = all.slice((page - 1) * 60, page * 60).map((p) => ({ slug: p.slug, name: p.name, category: p.category, colors: p.colors, custom: !!p.custom }));
    return json({ items, total: all.length, page, categories: CATEGORIES.map((c) => c[0]) });
  } catch (err) {
    console.error("admin palettes failed", err);
    return json({ error: "Database error." }, 500);
  }
}
