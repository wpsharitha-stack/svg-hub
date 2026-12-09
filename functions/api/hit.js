import { recordHit } from "../../lib/stats.js";

// POST /api/hit  { p: "/path", r: "referrer" }  -> counts one page view (sent by /js/site.js)
export async function onRequestPost({ request, env }) {
  try {
    if (!env.DB) return new Response(null, { status: 204 });
    const b = await request.json().catch(() => ({}));
    await recordHit(env, request, { path: b.p, ref: b.r });
  } catch (e) {}
  return new Response(null, { status: 204 });
}
