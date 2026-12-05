// GET /api/svgs?category=Nature&q=sun&page=1
export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const category = url.searchParams.get("category") || "";
  const q = (url.searchParams.get("q") || "").trim();
  const page = Math.max(1, parseInt(url.searchParams.get("page") || "1", 10));
  const limit = 24;
  const offset = (page - 1) * limit;

  let where = "WHERE 1=1";
  const params = [];
  if (category) {
    where += " AND category = ?";
    params.push(category);
  }
  if (q) {
    where += " AND (title LIKE ? OR tags LIKE ? OR description LIKE ?)";
    const like = `%${q}%`;
    params.push(like, like, like);
  }

  const items = await env.DB.prepare(
    `SELECT id, title, category, tags, description, downloads
     FROM svgs ${where} ORDER BY id DESC LIMIT ? OFFSET ?`
  )
    .bind(...params, limit, offset)
    .all();

  const cats = await env.DB.prepare(
    "SELECT category, COUNT(*) AS n FROM svgs GROUP BY category ORDER BY category"
  ).all();

  return Response.json({
    items: items.results,
    categories: cats.results,
    page,
  });
}
