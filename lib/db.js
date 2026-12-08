export const PAGE_SIZE = 24;

const ORDERS = {
  new: "id DESC",
  popular: "downloads DESC, id DESC",
  // recent downloads matter more than old ones: downloads per day of age
  trending: "(downloads + 1.0) / (julianday('now') - julianday(created_at) + 2.0) DESC, id DESC",
};

// Escape user text for use inside LIKE ... ESCAPE '\'
export function likeEscape(s) {
  return String(s).replace(/[\\%_]/g, (c) => "\\" + c);
}

export function pageParam(url) {
  const p = parseInt(url.searchParams.get("page") || "1", 10);
  return Number.isFinite(p) && p > 0 && p < 10000 ? p : 1;
}

// Returns { items, hasNext }. `where` must be a trusted SQL fragment using ? placeholders.
export async function listSvgs(env, { where = "1=1", params = [], sort = "new", page = 1, limit = PAGE_SIZE }) {
  const order = ORDERS[sort] || ORDERS.new;
  const rows = await env.DB.prepare(
    `SELECT id, title, category, tags, description, downloads, created_at
     FROM svgs WHERE ${where} ORDER BY ${order} LIMIT ? OFFSET ?`
  )
    .bind(...params, limit + 1, (page - 1) * limit)
    .all();
  const items = rows.results || [];
  return { items: items.slice(0, limit), hasNext: items.length > limit };
}

export async function getCategories(env) {
  const r = await env.DB.prepare(
    "SELECT category, COUNT(*) AS n FROM svgs GROUP BY category ORDER BY n DESC, category"
  ).all();
  return r.results || [];
}

export async function getSvg(env, id) {
  return env.DB.prepare(
    "SELECT id, title, category, tags, description, file_key, downloads, created_at FROM svgs WHERE id = ?"
  )
    .bind(id)
    .first();
}

// A random, mixed selection: at most `perCat` designs from each category, shuffled. Used on the home page.
export async function listMixed(env, { limit = 24, perCat = 3 } = {}) {
  const rows = await env.DB.prepare(
    `SELECT id, title, category, tags, description, downloads, created_at FROM (
       SELECT *, ROW_NUMBER() OVER (PARTITION BY category ORDER BY RANDOM()) AS rn FROM svgs
     ) WHERE rn <= ? ORDER BY RANDOM() LIMIT ?`
  ).bind(perCat, limit).all();
  let items = rows.results || [];
  // few categories / few designs: top up with random ones so the grid is full
  if (items.length < limit) {
    const have = new Set(items.map((i) => i.id));
    const more = await env.DB.prepare(
      "SELECT id, title, category, tags, description, downloads, created_at FROM svgs ORDER BY RANDOM() LIMIT ?"
    ).bind(limit).all();
    for (const r of more.results || []) { if (items.length >= limit) break; if (!have.has(r.id)) items.push(r); }
  }
  return { items, hasNext: false };
}
