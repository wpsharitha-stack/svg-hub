import { SITE } from "../lib/config.js";

export async function onRequestGet({ request }) {
  const url = new URL(request.url);
  const base = (SITE.url || url.origin).replace(/\/$/, "");
  const body = `User-agent: *
Allow: /
Disallow: /api/
Disallow: /admin
Disallow: /search
Disallow: /favorites

Sitemap: ${base}/sitemap.xml
`;
  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  });
}
