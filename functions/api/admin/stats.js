import { requireAdmin, json } from "../../../lib/auth.js";
import { ensureStatsTables, dayOf } from "../../../lib/stats.js";

// GET /api/admin/stats?days=30
export async function onRequestGet({ request, env }) {
  const bad = await requireAdmin(request, env);
  if (bad) return bad;
  await ensureStatsTables(env);
  const url = new URL(request.url);
  const days = Math.max(1, Math.min(365, parseInt(url.searchParams.get("days"), 10) || 30));
  const dayAt = (i) => dayOf(Date.now() - i * 86400000);
  const from = dayAt(days - 1), prevFrom = dayAt(days * 2 - 1), prevTo = dayAt(days);

  const rows = (await env.DB.prepare("SELECT day, views, visitors, downloads FROM stat_daily WHERE day >= ? ORDER BY day").bind(prevFrom).all()).results || [];
  const by = new Map(rows.map((r) => [r.day, r]));
  const series = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = dayAt(i), r = by.get(d) || {};
    series.push({ day: d, views: r.views || 0, visitors: r.visitors || 0, downloads: r.downloads || 0 });
  }
  const sum = (arr, k) => arr.reduce((n, x) => n + (x[k] || 0), 0);
  const prev = rows.filter((r) => r.day >= prevFrom && r.day <= prevTo);
  const totals = { views: sum(series, "views"), visitors: sum(series, "visitors"), downloads: sum(series, "downloads") };
  const prevTotals = { views: sum(prev, "views"), visitors: sum(prev, "visitors"), downloads: sum(prev, "downloads") };
  const today = series[series.length - 1];

  const top = async (kind, n = 10) =>
    ((await env.DB.prepare("SELECT k, SUM(n) AS n FROM stat_dim WHERE kind = ? AND day >= ? GROUP BY k ORDER BY n DESC LIMIT ?").bind(kind, from, n).all()).results || []);
  const [pages, refs, countries, dl] = await Promise.all([top("page"), top("ref"), top("country"), top("dl", 8)]);
  let topDownloads = [];
  if (dl.length) {
    const ids = dl.map((x) => parseInt(x.k, 10)).filter(Boolean);
    const q = await env.DB.prepare(`SELECT id, title FROM svgs WHERE id IN (${ids.map(() => "?").join(",")})`).bind(...ids).all();
    const t = new Map((q.results || []).map((r) => [String(r.id), r.title]));
    topDownloads = dl.map((x) => ({ id: x.k, title: t.get(x.k) || "(deleted design)", n: x.n }));
  }
  const first = (await env.DB.prepare("SELECT MIN(day) AS d FROM stat_daily").first()) || {};
  return json({ days, series, totals, prevTotals, today, pages, refs, countries, topDownloads, since: first.d || null });
}
