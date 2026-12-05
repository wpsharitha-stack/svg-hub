import { requireAdmin, json } from "../../../lib/auth.js";
import { checkSvg, cleanText, cleanTags, MAX_SVG_BYTES } from "../../../lib/svgcheck.js";
import { slugify } from "../../../lib/layout.js";

// POST multipart/form-data: file, title, category, tags, description
export async function onRequestPost({ request, env }) {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;

  let form;
  try {
    form = await request.formData();
  } catch {
    return json({ error: "Could not read the upload." }, 400);
  }

  const file = form.get("file");
  if (!file || typeof file === "string") return json({ error: "No file received." }, 400);
  if (file.size > MAX_SVG_BYTES) return json({ error: "File is larger than 1.5 MB." }, 413);

  const text = await file.text();
  const problem = checkSvg(text);
  if (problem) return json({ error: problem }, 400);

  const title = cleanText(form.get("title"), 120);
  const category = cleanText(form.get("category"), 40);
  if (!title) return json({ error: "Title is required." }, 400);
  if (!category) return json({ error: "Category is required." }, 400);
  const tags = cleanTags(form.get("tags"));
  const description = cleanText(form.get("description"), 400);

  // Unique, URL-safe file name in R2.
  const key = `${slugify(title)}-${Date.now().toString(36)}.svg`;
  await env.BUCKET.put(key, text, { httpMetadata: { contentType: "image/svg+xml" } });

  try {
    const res = await env.DB.prepare(
      "INSERT INTO svgs (title, category, tags, description, file_key) VALUES (?, ?, ?, ?, ?)"
    )
      .bind(title, category, tags, description, key)
      .run();
    const id = res.meta?.last_row_id ?? null;
    return json({ ok: true, id, file_key: key });
  } catch (err) {
    await env.BUCKET.delete(key); // don't leave an orphan file behind
    console.error("upload insert failed", err);
    return json({ error: "Database error while saving." }, 500);
  }
}
