import { recordDownload } from "../../../lib/stats.js";

// GET /api/download/12  -> forces download and counts it
export async function onRequestGet({ params, env, waitUntil }) {
  const id = parseInt(params.id, 10);
  if (!id) return new Response("Bad request", { status: 400 });

  const row = await env.DB.prepare("SELECT title, file_key FROM svgs WHERE id = ?")
    .bind(id)
    .first();
  if (!row) return new Response("Not found", { status: 404 });

  const obj = await env.BUCKET.get(row.file_key);
  if (!obj) return new Response("File missing", { status: 404 });

  await env.DB.prepare("UPDATE svgs SET downloads = downloads + 1 WHERE id = ?")
    .bind(id)
    .run();
  const p = recordDownload(env, id);
  if (waitUntil) waitUntil(p); else await p;

  const safeName = row.title.replace(/[^a-zA-Z0-9 _-]/g, "").trim() || "design";
  return new Response(obj.body, {
    headers: {
      "Content-Type": "image/svg+xml",
      "Content-Disposition": `attachment; filename="${safeName}.svg"`,
    },
  });
}

// POST /api/download/12 -> only counts a download (used when a PNG / JPG / edited SVG is made in the browser)
export async function onRequestPost({ params, env, waitUntil }) {
  const id = parseInt(params.id, 10);
  if (!id) return new Response(null, { status: 400 });
  try { await env.DB.prepare("UPDATE svgs SET downloads = downloads + 1 WHERE id = ?").bind(id).run(); } catch (e) {}
  const p = recordDownload(env, id);
  if (waitUntil) waitUntil(p); else await p;
  return new Response(null, { status: 204 });
}
