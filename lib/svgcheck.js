// Validate an uploaded SVG before it is stored. Returns an error string, or "" if OK.
// SVGs are only ever shown through <img> (which cannot run scripts) and are served with a
// sandbox CSP, but we still refuse anything that looks active or loads outside content.
export const MAX_SVG_BYTES = 1.5 * 1024 * 1024;

export function checkSvg(text) {
  if (!/<svg[\s>]/i.test(text)) return "This does not look like an SVG file (no <svg> tag).";
  if (/<script/i.test(text)) return "SVG contains a <script> tag. Re-export it from Illustrator as a plain SVG.";
  if (/<foreignObject/i.test(text)) return "SVG contains <foreignObject>, which is not allowed.";
  if (/<(iframe|embed|object)\b/i.test(text)) return "SVG contains an embedded object, which is not allowed.";
  if (/\son[a-z]+\s*=/i.test(text)) return "SVG contains event attributes (like onload=), which are not allowed.";
  if (/javascript:/i.test(text)) return "SVG contains a javascript: link, which is not allowed.";
  if (/<!ENTITY/i.test(text)) return "SVG contains DOCTYPE entities. Re-export it without the DOCTYPE section.";
  if (/href\s*=\s*["']\s*(https?:|\/\/)/i.test(text)) return "SVG links to an outside web address, which is not allowed.";
  if (/url\(\s*["']?\s*(https?:|\/\/)/i.test(text)) return "SVG loads an outside resource, which is not allowed.";
  return "";
}

export function cleanText(s, max) {
  return String(s ?? "")
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .trim()
    .slice(0, max);
}

export function cleanTags(s) {
  return String(s ?? "")
    .split(",")
    .map((t) => cleanText(t, 30).toLowerCase())
    .filter(Boolean)
    .slice(0, 15)
    .join(",");
}
