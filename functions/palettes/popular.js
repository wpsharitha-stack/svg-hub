import { popularPalettes, syncPalettes } from "../../lib/palettes.js";
import { paletteListPage, pageNum } from "../../lib/palette-pages.js";

export async function onRequestGet({ request, env }) {
  await syncPalettes(env);
  const url = new URL(request.url);
  const page = pageNum(url);
  return paletteListPage({
    url, page, list: await popularPalettes(env), active: "popular", path: "/palettes/popular",
    h1: "Popular color palettes", lead: "The palettes people copy, download and save the most.",
    title: "Popular Color Palettes", description: "The most popular free color palettes. Copy HEX codes and download as PNG, CSS or TXT.",
    cache: "public, max-age=300",
  });
}
