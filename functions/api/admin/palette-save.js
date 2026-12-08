import { requireAdmin, json } from "../../../lib/auth.js";
import { CATEGORIES, ensurePaletteTables, syncPalettes, baseSlugs } from "../../../lib/palettes.js";
import { slugify } from "../../../lib/layout.js";

// POST JSON: { name, category, colors: ["#aabbcc" x5] }
export async function onRequestPost({ request, env }) {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  let b;
  try { b = await request.json(); } catch { return json({ error: "Bad request." }, 400); }
  const name = String(b.name || "").trim().slice(0, 60);
  const category = CATEGORIES.find((c) => c[0] === b.category)?.[0];
  const colors = (Array.isArray(b.colors) ? b.colors : []).map((c) => String(c).trim().replace(/^#/, "").toLowerCase());
  if (!name) return json({ error: "Palette name is required." }, 400);
  if (!category) return json({ error: "Choose a category." }, 400);
  if (colors.length !== 5 || colors.some((c) => !/^[0-9a-f]{6}$/.test(c))) return json({ error: "Enter exactly 5 valid colors (like #5BA084)." }, 400);
  try {
    await ensurePaletteTables(env);
    const taken = baseSlugs();
    const rows = (await env.DB.prepare("SELECT slug FROM palette_custom").all()).results || [];
    rows.forEach((r) => taken.add(r.slug));
    const root = slugify(name) || "palette";
    let slug = root, k = 2;
    while (taken.has(slug)) slug = `${root}-${k++}`;
    await env.DB.prepare("INSERT INTO palette_custom (slug, name, category, colors) VALUES (?, ?, ?, ?)").bind(slug, name, category, colors.join(" ")).run();
    await syncPalettes(env, true);
    return json({ ok: true, slug });
  } catch (err) {
    console.error("palette save failed", err);
    return json({ error: "Database error." }, 500);
  }
}
