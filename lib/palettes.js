import curated from "./palette-curated.js";
import generated from "./palette-generated.js";
import { esc, slugify } from "./layout.js";

export const CATEGORIES = [
  ["Pastel", "Soft, light and gentle colors for baby, wedding and craft designs."],
  ["Vintage", "Faded, nostalgic tones that feel like old paper and antique prints."],
  ["Retro", "Bold mid-century and 70s colors with a playful, sunny feel."],
  ["Warm", "Reds, oranges and golden yellows that feel cozy and energetic."],
  ["Cool", "Blues, teals and violets for calm, clean and modern designs."],
  ["Earth", "Clay, sand, bark and stone: natural, grounded colors."],
  ["Neon", "Glowing, high-energy colors on deep backgrounds."],
  ["Dark", "Moody, low-light palettes for dark mode and dramatic designs."],
  ["Nature", "Forest, leaf and meadow greens with natural accents."],
  ["Sunset", "Purples, pinks and oranges that blend like the evening sky."],
  ["Ocean", "Deep blues to sea-foam: from the seabed to the shore."],
  ["Summer", "Juicy, sunny colors full of fruit, pool and beach energy."],
  ["Autumn", "Rust, maple, pumpkin and olive for harvest-season projects."],
  ["Spring", "Fresh greens and blossom pinks for new-season designs."],
  ["Winter", "Frosty blues, pine and snow for cold-weather and holiday designs."],
  ["Wedding", "Blush, ivory, sage and gold for invitations and stationery."],
  ["Muted", "Understated, dusty colors that look calm and sophisticated."],
  ["Vibrant", "Saturated, eye-catching colors for posters, kids and party designs."],
  ["Monochrome", "One hue in five shades: easy, harmonious and always on-brand."],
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
const BY_SLUG = new Map(PALETTES.map((p) => [p.slug, p]));
export const getPalette = (slug) => BY_SLUG.get(String(slug).toLowerCase());
export const PALETTE_COUNT = PALETTES.length;
export const PAGE = 36;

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
