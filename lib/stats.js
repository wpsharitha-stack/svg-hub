// Privacy-friendly site statistics stored in D1: no cookies, no IP addresses kept.
// A "visitor" is a one-way hash of IP + browser + day (+ secret), so it only counts unique people per day
// and cannot be used to follow anyone across days.

let ready = false;
export async function ensureStatsTables(env) {
  if (ready) return;
  const run = (s) => env.DB.prepare(s).run();
  await run("CREATE TABLE IF NOT EXISTS stat_daily (day TEXT PRIMARY KEY, views INTEGER DEFAULT 0, visitors INTEGER DEFAULT 0, downloads INTEGER DEFAULT 0)");
  await run("CREATE TABLE IF NOT EXISTS stat_dim (day TEXT NOT NULL, kind TEXT NOT NULL, k TEXT NOT NULL, n INTEGER DEFAULT 0, PRIMARY KEY (day, kind, k))");
  await run("CREATE TABLE IF NOT EXISTS stat_vis (day TEXT NOT NULL, vid TEXT NOT NULL, PRIMARY KEY (day, vid))");
  ready = true;
}

// "today" in Sri Lanka time (UTC+5:30) so the dashboard days match the owner's day
export const dayOf = (t = Date.now()) => new Date(t + 5.5 * 3600 * 1000).toISOString().slice(0, 10);

const BOT = /bot|crawl|spider|slurp|facebookexternalhit|preview|headless|lighthouse|curl|wget|python|node-fetch|axios|go-http/i;

async function hash(s) {
  const d = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));
  return Array.from(d.slice(0, 10), (b) => b.toString(16).padStart(2, "0")).join("");
}

const bump = (env, day, kind, k) =>
  env.DB.prepare("INSERT INTO stat_dim (day, kind, k, n) VALUES (?, ?, ?, 1) ON CONFLICT(day, kind, k) DO UPDATE SET n = n + 1").bind(day, kind, k).run();

export async function recordHit(env, request, { path, ref }) {
  const ua = request.headers.get("User-Agent") || "";
  if (!ua || BOT.test(ua)) return;
  if (request.headers.get("DNT") === "1") return;
  path = String(path || "/").split("?")[0].split("#")[0].slice(0, 120);
  if (!path.startsWith("/") || path.startsWith("/admin") || path.startsWith("/api")) return;
  await ensureStatsTables(env);
  const day = dayOf();
  const ip = request.headers.get("CF-Connecting-IP") || "";
  const vid = await hash([ip, ua, day, env.ADMIN_PASSWORD || "salt"].join("|"));
  const ins = await env.DB.prepare("INSERT OR IGNORE INTO stat_vis (day, vid) VALUES (?, ?)").bind(day, vid).run();
  const fresh = ins && ins.meta && ins.meta.changes > 0 ? 1 : 0;
  await env.DB.prepare("INSERT INTO stat_daily (day, views, visitors) VALUES (?, 1, ?) ON CONFLICT(day) DO UPDATE SET views = views + 1, visitors = visitors + ?").bind(day, fresh, fresh).run();
  await bump(env, day, "page", path);
  if (fresh) {
    let host = "";
    try { host = new URL(ref).hostname.replace(/^www\./, ""); } catch (e) {}
    if (host && host === new URL(request.url).hostname.replace(/^www\./, "")) host = "";
    await bump(env, day, "ref", host || "(direct)");
    const cc = (request.cf && request.cf.country) || request.headers.get("CF-IPCountry") || "";
    if (/^[A-Z]{2}$/.test(cc)) await bump(env, day, "country", cc);
    // forget visitor hashes older than 3 days (they are only needed for the current day)
    if (Math.random() < 0.02) await env.DB.prepare("DELETE FROM stat_vis WHERE day < ?").bind(dayOf(Date.now() - 3 * 86400000)).run();
  }
}

export async function recordDownload(env, id) {
  try {
    await ensureStatsTables(env);
    const day = dayOf();
    await env.DB.prepare("INSERT INTO stat_daily (day, downloads) VALUES (?, 1) ON CONFLICT(day) DO UPDATE SET downloads = downloads + 1").bind(day).run();
    await bump(env, day, "dl", String(id));
  } catch (e) {}
}
