import curated from "./palette-curated.js";
import generated from "./palette-generated.js";
import { esc, slugify, SIDE_ICONS as SI, withSidebar } from "./layout.js";

// [name, description, dot color shown in the sidebar]
export const CATEGORIES = [
  ["Neon", "Glowing, high-energy colors on deep backgrounds.", "#39FF88"],
  ["Nature", "Forest, leaf and meadow greens with natural accents.", "#4F9D5D"],
  ["Ocean", "Deep blues to sea-foam: from the seabed to the shore.", "#1B8FB8"],
  ["Pastel", "Soft, light and gentle colors for baby, wedding and craft designs.", "#F7C6DA"],
  ["Vintage", "Faded, nostalgic tones that feel like old paper and antique prints.", "#B9926B"],
  ["Retro", "Bold mid-century and 70s colors with a playful, sunny feel.", "#E9A23B"],
  ["Minimalist", "Calm neutrals with one quiet accent for clean, modern designs.", "#B8B8B0"],
  ["Aesthetic", "Dreamy, dusty tones for moodboards, journals and social posts.", "#C9A9C4"],
  ["Warm", "Reds, oranges and golden yellows that feel cozy and energetic.", "#E8744F"],
  ["Cold", "Blues, teals and violets for calm, clean and modern designs.", "#5F8FD1"],
  ["Wedding", "Blush, ivory, sage and gold for invitations and stationery.", "#F0C3C8"],
  ["Sunset", "Purples, pinks and oranges that blend like the evening sky.", "#F2735E"],
  ["Sky", "Clear blues, clouds and soft dawn light.", "#7CC2EE"],
  ["Forest", "Deep greens, moss and bark from the heart of the woods.", "#1F5F3F"],
  ["Earth", "Clay, sand, bark and stone: natural, grounded colors.", "#9C6B46"],
  ["Floral", "Peony pinks, lilac purples and leafy greens.", "#E77AA6"],
  ["Food", "Tomato, cheese, herbs and crust: colors that look delicious.", "#D9533A"],
  ["Summer", "Juicy, sunny colors full of fruit, pool and beach energy.", "#FFC83D"],
  ["Autumn", "Rust, maple, pumpkin and olive for harvest-season projects.", "#C8641E"],
  ["Winter", "Frosty blues, pine and snow for cold-weather designs.", "#8FB4D9"],
  ["Spring", "Fresh greens and blossom pinks for new-season designs.", "#A5D889"],
  ["Luxury", "Black, jewel tones and gold for premium brands.", "#C9A24A"],
  ["Dark", "Moody, low-light palettes for dark mode and dramatic designs.", "#2B2D42"],
  ["Light", "Airy, pale colors that feel clean, bright and fresh.", "#F4EFE6"],
  ["Monochrome", "One hue in five shades: easy, harmonious and always on-brand.", "#7A7A8C"],
  ["Earthy", "Olive, terracotta, sand and sage for natural, handmade looks.", "#8A7A4A"],
  ["Boho", "Terracotta, mustard, dusty rose and sage for free-spirited designs.", "#C98B62"],
  ["Cyberpunk", "Hot pink, cyan and electric purple on midnight blue.", "#F72585"],
  ["Tropical", "Hot pink, mango, palm green and lagoon blue.", "#FF6B6B"],
  ["Christmas", "Holly red, pine green, cream and gold for holiday designs.", "#B3202F"],
];
export const categoryInfo = (name) => CATEGORIES.find((c) => c[0] === name);
export const catSlug = (name) => slugify(name);

function hueName(hex) {
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  if (d < 0.08) return null;
  let h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h = (h * 60 + 360) % 360;
  return h < 15 || h >= 345 ? "red" : h < 40 ? "orange" : h < 68 ? "yellow" : h < 165 ? "green" : h < 200 ? "teal" : h < 255 ? "blue" : h < 290 ? "purple" : "pink";
}

function build() {
  // curated first, then generated palettes interleaved by category so no page is all one style
  const byCat = new Map();
  generated.forEach((p) => { if (!byCat.has(p[1])) byCat.set(p[1], []); byCat.get(p[1]).push(p); });
  const mixed = [];
  for (let i = 0; ; i++) {
    let any = false;
    for (const [, list] of byCat) if (list[i]) { mixed.push(list[i]); any = true; }
    if (!any) break;
  }
  const used = new Set();
  return [...curated, ...mixed].map((p, i) => {
    let slug = slugify(p[0]), s = slug, k = 2;
    while (used.has(s)) s = `${slug}-${k++}`;
    used.add(s);
    const colors = p[2].split(" ").map((c) => "#" + c.toUpperCase());
    const hues = [...new Set(colors.map((c) => hueName(c.slice(1))).filter(Boolean))].slice(0, 3);
    return { id: i + 1, name: p[0], slug: s, category: p[1], colors, tags: [p[1].toLowerCase(), ...hues], curated: i < curated.length };
  });
}

export const PALETTES = build();
const BASE = PALETTES.slice(); // the built-in palettes; PALETTES itself is rebuilt from BASE + admin changes
const BY_SLUG = new Map(PALETTES.map((p) => [p.slug, p]));
export const getPalette = (slug) => BY_SLUG.get(String(slug).toLowerCase());
export const PALETTE_COUNT = PALETTES.length;
export const PAGE = 36;

// ---- admin-managed palettes (D1): added palettes + hidden (deleted) built-in ones ----
let tablesReady = false, lastSync = 0;
export async function ensurePaletteTables(env) {
  if (tablesReady) return;
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS palette_custom (id INTEGER PRIMARY KEY AUTOINCREMENT, slug TEXT NOT NULL UNIQUE, name TEXT NOT NULL, category TEXT NOT NULL, colors TEXT NOT NULL, created_at TEXT DEFAULT CURRENT_TIMESTAMP)").run();
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS palette_hidden (slug TEXT PRIMARY KEY)").run();
  tablesReady = true;
}
export function invalidatePalettes() { lastSync = 0; }
export const baseSlugs = () => new Set(BASE.map((p) => p.slug));
export async function syncPalettes(env, force = false) {
  if (!env || !env.DB) return;
  if (!force && Date.now() - lastSync < 15000) return;
  try {
    await ensurePaletteTables(env);
    const [c, h] = await Promise.all([
      env.DB.prepare("SELECT id, slug, name, category, colors FROM palette_custom ORDER BY id").all(),
      env.DB.prepare("SELECT slug FROM palette_hidden").all(),
    ]);
    const hidden = new Set((h.results || []).map((x) => x.slug));
    const custom = (c.results || []).map((r) => {
      const colors = String(r.colors).split(" ").map((x) => "#" + x.toUpperCase());
      const hues = [...new Set(colors.map((x) => hueName(x.slice(1))).filter(Boolean))].slice(0, 3);
      return { id: 100000 + r.id, name: r.name, slug: r.slug, category: r.category, colors, tags: [r.category.toLowerCase(), ...hues], curated: true, custom: true };
    });
    const next = BASE.filter((p) => !hidden.has(p.slug)).concat(custom);
    PALETTES.length = 0;
    next.forEach((p) => PALETTES.push(p));
    BY_SLUG.clear();
    PALETTES.forEach((p) => BY_SLUG.set(p.slug, p));
    lastSync = Date.now();
  } catch (err) {
    console.error("palette sync failed", err);
  }
}

export function categoryCounts() {
  return CATEGORIES.map(([name, desc]) => ({ name, desc, n: PALETTES.filter((p) => p.category === name).length }));
}

export function searchPalettes({ q = "", category = "" } = {}) {
  let list = PALETTES;
  if (category) list = list.filter((p) => p.category === category);
  q = q.trim().toLowerCase().replace(/^#/, "");
  if (q) {
    const terms = q.split(/\s+/).slice(0, 5);
    list = list.filter((p) => {
      const hay = (p.name + " " + p.category + " " + p.tags.join(" ") + " " + p.colors.join(" ")).toLowerCase().replace(/#/g, "");
      return terms.every((t) => hay.includes(t.replace(/^#/, "")));
    });
  }
  return list;
}

export function related(p, n = 8) {
  const same = PALETTES.filter((x) => x.category === p.category && x.slug !== p.slug);
  const start = same.length ? (p.id * 7) % same.length : 0;
  const out = [];
  for (let i = 0; i < Math.min(n, same.length); i++) out.push(same[(start + i) % same.length]);
  return out;
}

// ---- colour maths ----
export const hexToRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
export function rgbToHsl([r, g, b]) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  const l = (max + min) / 2;
  let h = 0, s = 0;
  if (d) {
    s = d / (1 - Math.abs(2 * l - 1));
    h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h = (h * 60 + 360) % 360;
  }
  return [Math.round(h), Math.round(s * 100), Math.round(l * 100)];
}
export function luminance(hex) {
  const c = hexToRgb(hex).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
export const inkFor = (hex) => (luminance(hex) > 0.4 ? "#111111" : "#ffffff");
export const colorsParam = (p) => p.colors.map((c) => c.slice(1).toLowerCase()).join("-");

// ---- HTML ----
const EYE = `<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>`;

export function paletteCard(p) {
  const sw = p.colors
    .map(
      (c) =>
        `<button type="button" class="pal-c" style="background:${c};color:${inkFor(c)}" data-hex="${c}" aria-label="Copy ${c}" title="Copy ${c}"><span>${c.slice(1)}</span></button>`
    )
    .join("");
  const name = esc(p.name);
  return `<article class="pal" data-slug="${p.slug}" data-name="${name}" data-colors="${colorsParam(p)}">
  <div class="pal-sw">${sw}</div>
  <div class="pal-foot">
    <div class="pal-info"><a class="pal-name" href="/palettes/${p.slug}">${name}</a><a class="pal-cat" href="/palettes/category/${catSlug(p.category)}">${esc(p.category)}</a></div>
    <div class="pal-tools">
      <a class="mini-btn" href="/tools/color-preview?c=${colorsParam(p)}" aria-label="Preview ${name} in a design" title="Preview in design">${EYE}</a>
      <button class="fav-btn mini-fav" type="button" data-kind="palette" data-id="${p.slug}" aria-pressed="false" aria-label="Save ${name} to favourites" title="Save">♡</button>
      ${downloadMenu()}
    </div>
  </div>
</article>`;
}

export function downloadMenu() {
  return `<details class="dl"><summary aria-label="Download this palette" title="Download"><svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11m0 0l-4.5-4.5M12 15l4.5-4.5M5 19h14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></summary>
    <div class="dl-menu" role="menu"><button type="button" role="menuitem" data-fmt="png">PNG image</button><button type="button" role="menuitem" data-fmt="css">CSS variables</button><button type="button" role="menuitem" data-fmt="txt">TXT list</button></div></details>`;
}

export function paletteGrid(list) {
  return list.length
    ? list.map(paletteCard).join("")
    : `<p class="empty">No palettes match that search. Try "blue", "pastel" or a HEX code.</p>`;
}

// ---- sidebar (used on all palette list pages) ----


export function paletteSidebar(active = "") {
  const main = [
    ["new", "/palettes/new", "New", SI.new],
    ["popular", "/palettes/popular", "Popular", SI.popular],
    ["random", "/palettes/random", "Random", SI.random],
    ["fav", "/favorites#palettes", "Favourites", SI.fav],
  ]
    .map(
      ([k, href, label, icon]) =>
        `<a href="${href}" class="side-link${active === k ? " on" : ""}"${active === k ? ' aria-current="page"' : ""}>${icon}<span>${label}</span>${k === "fav" ? '<em class="fav-count badge">0</em>' : ""}</a>`
    )
    .join("");
  const cats = CATEGORIES.map(
    ([name, , dot]) =>
      `<a href="/palettes/category/${catSlug(name)}" class="side-link${active === "cat:" + name ? " on" : ""}"${active === "cat:" + name ? ' aria-current="page"' : ""}><i class="dot" style="background:${dot}"></i><span>${esc(name)}</span></a>`
  ).join("");
  return `<aside class="side" aria-label="Palette categories">
  <button class="side-toggle" type="button" aria-expanded="false">☰ Browse palettes</button>
  <nav class="side-nav">${main}<hr>${cats}</nav>
</aside>`;
}

export { withSidebar };

// ---- popularity (counted in D1, created on demand) ----
let statsReady = false;
async function ensureStats(env) {
  if (statsReady) return;
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS palette_stats (slug TEXT PRIMARY KEY, hits INTEGER NOT NULL DEFAULT 0)").run();
  statsReady = true;
}
export async function recordHit(env, slug) {
  await ensureStats(env);
  await env.DB.prepare("INSERT INTO palette_stats (slug, hits) VALUES (?, 1) ON CONFLICT(slug) DO UPDATE SET hits = hits + 1").bind(slug).run();
}
// Palettes ordered by hits, then by default order. Falls back to default order on any error.
export async function popularPalettes(env) {
  try {
    await ensureStats(env);
    const r = await env.DB.prepare("SELECT slug, hits FROM palette_stats ORDER BY hits DESC LIMIT 1500").all();
    const hits = new Map((r.results || []).map((x) => [x.slug, x.hits]));
    return PALETTES.map((p, i) => [p, hits.get(p.slug) || 0, i]).sort((a, b) => b[1] - a[1] || a[2] - b[2]).map((x) => x[0]);
  } catch (err) {
    console.error("popular palettes failed", err);
    return PALETTES.slice();
  }
}
