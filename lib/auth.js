// Admin auth: the password lives in the ADMIN_PASSWORD secret (Cloudflare dashboard).
// The browser sends it in the X-Admin-Password header. Because this is a custom header,
// other websites cannot trigger these endpoints from a visitor's browser.

const enc = new TextEncoder();

async function digest(s) {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(s)));
}

async function safeEqual(a, b) {
  const [x, y] = await Promise.all([digest(a), digest(b)]);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}

export function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

// Returns a Response when the request must be rejected, otherwise null.
export async function requireAdmin(request, env) {
  if (!env.ADMIN_PASSWORD) {
    return json({ error: "ADMIN_PASSWORD is not set. Add it as a secret in Cloudflare Pages settings." }, 503);
  }
  const given = request.headers.get("X-Admin-Password") || "";
  if (!(await safeEqual(given, env.ADMIN_PASSWORD))) {
    await new Promise((r) => setTimeout(r, 600)); // slow down guessing
    return json({ error: "Wrong password." }, 401);
  }
  return null;
}
