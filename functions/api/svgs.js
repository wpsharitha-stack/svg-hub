// GET /api/svgs?category=Nature&q=sun&page=1&sort=new|popular&ids=1,2,3
import { listSvgs, getCategories, likeEscape, pageParam } from "../../lib/db.js";

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const category = url.searchParams.get("category") || "";
  const q = (url.searchParams.get("q") || "").trim().slice(0, 80);
  const sort = url.searchParams.get("sort") === "popular" ? "popular" : "new";
  const idsParam = url.searchParams.get("ids") || "";
  const page = pageParam(url);

  const where = ["1=1"];
  const params = [];

  if (idsParam) {
    const ids = idsParam
      .split(",")
      .map((s) => parseInt(s, 10))
      .filter((n) => Number.isInteger(n) && n > 0)
      .slice(0, 100);
    if (!ids.length) return Response.json({ items: [], page: 1, hasNext: false });
    where.push(`id IN (${ids.map(() => "?").join(",")})`);
    params.push(...ids);
  }
  if (category) {
    where.push("category = ?");
    params.push(category);
  }
  if (q) {
    const like = `%${likeEscape(q)}%`;
    where.push("(title LIKE ? ESCAPE '\\' OR tags LIKE ? ESCAPE '\\' OR description LIKE ? ESCAPE '\\')");
    params.push(like, like, like);
  }

  try {
    const { items, hasNext } = await listSvgs(env, {
      where: where.join(" AND "),
      params,
      sort,
      page,
      limit: idsParam ? 100 : 24,
    });
    const body = { items, page, hasNext };
    if (!idsParam) body.categories = await getCategories(env);
    return Response.json(body);
  } catch (err) {
    console.error("api/svgs failed", err);
    return Response.json({ error: "Database error" }, { status: 500 });
  }
}
