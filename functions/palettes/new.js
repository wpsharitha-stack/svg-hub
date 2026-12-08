import { PALETTES, syncPalettes } from "../../lib/palettes.js";
import { paletteListPage, pageNum } from "../../lib/palette-pages.js";

export async function onRequestGet({ request, env }) {
  await syncPalettes(env);
  const url = new URL(request.url);
  const page = pageNum(url);
  return paletteListPage({
    url, page, list: PALETTES.slice().reverse(), active: "new", path: "/palettes/new",
    h1: "New color palettes", lead: "The latest palettes added to the library.",
    title: "New Color Palettes", description: "The newest free color palettes, with HEX codes and PNG, CSS and TXT downloads.",
    cache: "public, max-age=300",
  });
}
