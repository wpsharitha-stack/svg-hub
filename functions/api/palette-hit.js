import { getPalette, recordHit, syncPalettes } from "../../lib/palettes.js";

// POST {slug}: counts one interaction (copy / download / save) for the "Popular" list.
export async function onRequestPost({ request, env }) {
  await syncPalettes(env);
  let b;
  try { b = await request.json(); } catch { return new Response(null, { status: 204 }); }
  const p = getPalette(String(b?.slug || ""));
  if (p) { try { await recordHit(env, p.slug); } catch (err) { console.error("hit failed", err); } }
  return new Response(null, { status: 204 });
}
