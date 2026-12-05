// GET /api/file/12 -> inline preview image (used for thumbnails)
export async function onRequestGet({ params, env }) {
  const id = parseInt(params.id, 10);
  if (!id) return new Response("Bad request", { status: 400 });

  const row = await env.DB.prepare("SELECT file_key FROM svgs WHERE id = ?")
    .bind(id)
    .first();
  if (!row) return new Response("Not found", { status: 404 });

  const obj = await env.BUCKET.get(row.file_key);
  if (!obj) return new Response("File missing", { status: 404 });

  return new Response(obj.body, {
    headers: {
      "Content-Type": "image/svg+xml",
      "Cache-Control": "public, max-age=86400",
      // stop uploaded SVGs from running scripts if opened directly
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
    },
  });
}
