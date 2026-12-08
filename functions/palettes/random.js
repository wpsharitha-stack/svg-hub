import { PALETTES, PAGE, syncPalettes } from "../../lib/palettes.js";
import { paletteListPage } from "../../lib/palette-pages.js";

export async function onRequestGet({ request, env }) {
  await syncPalettes(env);
  const url = new URL(request.url);
  const pool = PALETTES.slice();
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  return paletteListPage({
    url, page: 1, list: pool.slice(0, PAGE), pagerBase: false, active: "random", path: "/palettes/random", noindex: true,
    h1: "Random color palettes", lead: `A fresh random selection every time. <a href="/palettes/random">Shuffle again</a>`,
    title: "Random Color Palettes", description: "A random selection of free color palettes.",
    cache: "no-store",
  });
}
