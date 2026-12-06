// Blog posts written in the admin page live in the D1 table `posts`.
// The table is created automatically the first time it is needed.
import { esc, slugify } from "./layout.js";
import { ARTICLES } from "./config.js";

let ready = false;
export async function ensurePosts(env) {
  if (ready) return;
  await env.DB.prepare(
    "CREATE TABLE IF NOT EXISTS posts (id INTEGER PRIMARY KEY AUTOINCREMENT, slug TEXT NOT NULL UNIQUE, title TEXT NOT NULL, description TEXT DEFAULT '', body TEXT NOT NULL, created_at TEXT DEFAULT (datetime('now')), updated_at TEXT DEFAULT (datetime('now')))"
  ).run();
  ready = true;
}

export const RESERVED_SLUGS = new Set(["index", "admin", ...ARTICLES.map((a) => a.slug)]);
export const validSlug = (s) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s) && s.length <= 80;
export { slugify };

export async function dbPosts(env, limit = 200) {
  try {
    await ensurePosts(env);
    const r = await env.DB.prepare(
      "SELECT id, slug, title, description, created_at, updated_at FROM posts ORDER BY id DESC LIMIT ?"
    ).bind(limit).all();
    return r.results || [];
  } catch (err) {
    console.error("posts failed", err);
    return [];
  }
}

export async function dbPost(env, slug) {
  await ensurePosts(env);
  return env.DB.prepare("SELECT id, slug, title, description, body, created_at, updated_at FROM posts WHERE slug = ?").bind(slug).first();
}

// Static articles + admin posts, newest first. Shape: { title, description, href, date }
export async function allPosts(env) {
  const rows = await dbPosts(env);
  const list = [
    ...rows.map((p) => ({ title: p.title, description: p.description, href: `/blog/${p.slug}`, date: (p.created_at || "").slice(0, 10) })),
    ...ARTICLES.map((a) => ({ title: a.title, description: a.description, href: `/blog/${a.slug}`, date: a.date })),
  ];
  return list.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}

// ---------- tiny, safe Markdown ----------
// Everything is HTML-escaped FIRST, then simple patterns are turned into tags.
function inline(raw) {
  const codes = [];
  let t = esc(raw).replace(/`([^`\n]+)`/g, (_, c) => { codes.push(c); return `\u0000${codes.length - 1}\u0000`; });
  t = t.replace(/!\[([^\]\n]*)\]\((https?:\/\/[^\s)]+|\/[^\s)]*)\)/g, '<img src="$2" alt="$1" loading="lazy" style="max-width:100%;height:auto">');
  t = t.replace(/\[([^\]\n]+)\]\((https?:\/\/[^\s)]+|\/[^\s)]*|mailto:[^\s)]+)\)/g, (_, text, href) => {
    const ext = /^https?:/.test(href);
    return `<a href="${href}"${ext ? ' rel="noopener nofollow ugc" target="_blank"' : ""}>${text}</a>`;
  });
  t = t.replace(/\*\*([^*\n]+)\*\*/g, "<strong>$1</strong>").replace(/(^|[\s(])\*([^*\n]+)\*(?=[\s).,!?:;]|$)/g, "$1<em>$2</em>");
  return t.replace(/\u0000(\d+)\u0000/g, (_, i) => `<code>${codes[Number(i)]}</code>`);
}

export function renderMarkdown(src) {
  const lines = String(src || "").replace(/\r\n?/g, "\n").split("\n");
  const out = [];
  let para = [], list = null, quote = [], fence = null;
  const flushPara = () => { if (para.length) { out.push(`<p>${inline(para.join(" "))}</p>`); para = []; } };
  const flushList = () => { if (list) { out.push(`<${list.t}>${list.items.map((i) => `<li>${inline(i)}</li>`).join("")}</${list.t}>`); list = null; } };
  const flushQuote = () => { if (quote.length) { out.push(`<blockquote>${inline(quote.join(" "))}</blockquote>`); quote = []; } };
  const flushAll = () => { flushPara(); flushList(); flushQuote(); };

  for (const line of lines) {
    if (fence !== null) {
      if (/^```/.test(line)) { out.push(`<pre class="code-box">${esc(fence.join("\n"))}</pre>`); fence = null; }
      else fence.push(line);
      continue;
    }
    if (/^```/.test(line)) { flushAll(); fence = []; continue; }
    let m;
    if (!line.trim()) { flushAll(); continue; }
    if ((m = line.match(/^(#{1,3})\s+(.+)$/))) { flushAll(); const lvl = m[1].length === 3 ? 3 : 2; out.push(`<h${lvl}>${inline(m[2].trim())}</h${lvl}>`); continue; }
    if (/^(-{3,}|\*{3,})\s*$/.test(line)) { flushAll(); out.push("<hr>"); continue; }
    if ((m = line.match(/^>\s?(.*)$/))) { flushPara(); flushList(); quote.push(m[1]); continue; }
    if ((m = line.match(/^\s*[-*]\s+(.+)$/))) { flushPara(); flushQuote(); if (!list || list.t !== "ul") { flushList(); list = { t: "ul", items: [] }; } list.items.push(m[1]); continue; }
    if ((m = line.match(/^\s*\d+[.)]\s+(.+)$/))) { flushPara(); flushQuote(); if (!list || list.t !== "ol") { flushList(); list = { t: "ol", items: [] }; } list.items.push(m[1]); continue; }
    flushList(); flushQuote();
    para.push(line.trim());
  }
  if (fence !== null) out.push(`<pre class="code-box">${esc(fence.join("\n"))}</pre>`);
  flushAll();
  return out.join("\n");
}
