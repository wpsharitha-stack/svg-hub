import { getPalette, searchPalettes, CATEGORIES, syncPalettes } from "../../lib/palettes.js";

// GET ?slugs=a,b       -> those palettes
// GET ?q=pastel&limit= -> search (used by the live preview picker)
export async function onRequestGet({ request, env }) {
  await syncPalettes(env);
  const url = new URL(request.url);
  const slugs = (url.searchParams.get("slugs") || "").split(",").map((s) => s.trim()).filter(Boolean).slice(0, 100);
  let list;
  if (slugs.length) list = slugs.map(getPalette).filter(Boolean);
  else {
    const q = (url.searchParams.get("q") || "").slice(0, 60);
    const category = CATEGORIES.find((c) => c[0].toLowerCase() === (url.searchParams.get("category") || "").toLowerCase())?.[0] || "";
    const limit = Math.max(1, Math.min(60, parseInt(url.searchParams.get("limit") || "24", 10) || 24));
    list = searchPalettes({ q, category }).slice(0, limit);
  }
  const items = list.map((p) => ({ slug: p.slug, name: p.name, category: p.category, colors: p.colors }));
  return new Response(JSON.stringify({ items }), { headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=300" } });
}
