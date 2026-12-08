(function () {
  const $ = (id) => document.getElementById(id);
  const { copyText } = window.svghub;
  let rgb = [91, 160, 132];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const hex = ([r, g, b]) => "#" + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("").toUpperCase();
  function toHsl([r, g, b]) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min, l = (max + min) / 2;
    let h = 0, s = 0;
    if (d) { s = d / (1 - Math.abs(2 * l - 1)); h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4; h = (h * 60 + 360) % 360; }
    return [h, s * 100, l * 100];
  }
  function fromHsl([h, s, l]) {
    s /= 100; l /= 100;
    const k = (n) => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
    const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
    return [f(0) * 255, f(8) * 255, f(4) * 255];
  }
  function toHsv([r, g, b]) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
    let h = 0;
    if (d) { h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4; h = (h * 60 + 360) % 360; }
    return [h, max ? (d / max) * 100 : 0, max * 100];
  }
  function fromHsv([h, s, v]) {
    s /= 100; v /= 100;
    const f = (n) => { const k = (n + h / 60) % 6; return v - v * s * Math.max(0, Math.min(k, 4 - k, 1)); };
    return [f(5) * 255, f(3) * 255, f(1) * 255];
  }
  function toCmyk([r, g, b]) {
    r /= 255; g /= 255; b /= 255;
    const k = 1 - Math.max(r, g, b);
    if (k === 1) return [0, 0, 0, 100];
    return [((1 - r - k) / (1 - k)) * 100, ((1 - g - k) / (1 - k)) * 100, ((1 - b - k) / (1 - k)) * 100, k * 100];
  }
  function fromCmyk([c, m, y, k]) {
    c /= 100; m /= 100; y /= 100; k /= 100;
    return [255 * (1 - c) * (1 - k), 255 * (1 - m) * (1 - k), 255 * (1 - y) * (1 - k)];
  }
  const cvs = document.createElement("canvas").getContext("2d");
  function parseAny(str) {
    cvs.fillStyle = "#010203"; cvs.fillStyle = str;
    const v = cvs.fillStyle;
    if (v === "#010203" && !/^#?010203$/i.test(str.trim())) return null;
    if (v[0] === "#") return [1, 3, 5].map((i) => parseInt(v.slice(i, i + 2), 16));
    const m = v.match(/(\d+),\s*(\d+),\s*(\d+)/);
    return m ? [+m[1], +m[2], +m[3]] : null;
  }
  const r0 = (a) => a.map((v) => Math.round(v));
  const set = (ids, vals) => ids.forEach((id, i) => ($(id).value = vals[i]));

  function show(skip) {
    rgb = rgb.map((v) => clamp(Math.round(v), 0, 255));
    const h = hex(rgb), hs = r0(toHsl(rgb)), hv = r0(toHsv(rgb)), cm = r0(toCmyk(rgb));
    $("big").style.background = h;
    $("pick").value = h.toLowerCase();
    if (skip !== "hex") $("f-hex").value = h;
    if (skip !== "rgb") set(["f-r", "f-g", "f-b"], rgb);
    if (skip !== "hsl") set(["f-hh", "f-hs", "f-hl"], hs);
    if (skip !== "hsv") set(["f-vh", "f-vs", "f-vv"], hv);
    if (skip !== "cmyk") set(["f-c", "f-m", "f-y", "f-k"], cm);
    $("css").textContent = `color: ${h};\ncolor: rgb(${rgb.join(", ")});\ncolor: hsl(${hs[0]}, ${hs[1]}%, ${hs[2]}%);\n/* HSV: ${hv[0]}°, ${hv[1]}%, ${hv[2]}%   CMYK: ${cm.join("%, ")}% */`;
  }
  const num = (id) => parseFloat($(id).value) || 0;
  $("pick").addEventListener("input", () => { rgb = parseAny($("pick").value); show(); });
  $("f-hex").addEventListener("input", () => { const v = $("f-hex").value.trim().replace(/^#/, ""); if (/^[0-9a-f]{3}$/i.test(v) || /^[0-9a-f]{6}$/i.test(v)) { const f = v.length === 3 ? v.replace(/./g, "$&$&") : v; rgb = [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16)); show("hex"); } });
  ["f-r", "f-g", "f-b"].forEach((id) => $(id).addEventListener("input", () => { rgb = [num("f-r"), num("f-g"), num("f-b")]; show("rgb"); }));
  ["f-hh", "f-hs", "f-hl"].forEach((id) => $(id).addEventListener("input", () => { rgb = fromHsl([num("f-hh"), clamp(num("f-hs"), 0, 100), clamp(num("f-hl"), 0, 100)]); show("hsl"); }));
  ["f-vh", "f-vs", "f-vv"].forEach((id) => $(id).addEventListener("input", () => { rgb = fromHsv([num("f-vh"), clamp(num("f-vs"), 0, 100), clamp(num("f-vv"), 0, 100)]); show("hsv"); }));
  ["f-c", "f-m", "f-y", "f-k"].forEach((id) => $(id).addEventListener("input", () => { rgb = fromCmyk(["f-c", "f-m", "f-y", "f-k"].map((i) => clamp(num(i), 0, 100))); show("cmyk"); }));
  $("f-name").addEventListener("input", () => { const c = parseAny($("f-name").value.trim()); if (c) { rgb = c; show(); } });
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-copy]"); if (!b) return;
    const h = r0(toHsl(rgb)), v = r0(toHsv(rgb)), c = r0(toCmyk(rgb));
    const t = { hex: hex(rgb), rgb: `rgb(${rgb.join(", ")})`, hsl: `hsl(${h[0]}, ${h[1]}%, ${h[2]}%)`, hsv: `hsv(${v[0]}, ${v[1]}%, ${v[2]}%)`, cmyk: `cmyk(${c.join("%, ")}%)` }[b.dataset.copy];
    copyText(t);
  });
  show();
})();
