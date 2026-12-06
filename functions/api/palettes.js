import { getPalette } from "../../lib/palettes.js";

export async function onRequestGet({ request }) {
  const url = new URL(request.url);
  const slugs = (url.searchParams.get("slugs") || "").split(",").map((s) => s.trim()).filter(Boolean).slice(0, 100);
  const items = slugs.map(getPalette).filter(Boolean).map((p) => ({ slug: p.slug, name: p.name, category: p.category, colors: p.colors }));
  return new Response(JSON.stringify({ items }), { headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=300" } });
}
