(function () {
  const $ = (id) => document.getElementById(id);
  const { dropzone, loadImage, toast, copyText } = window.svghub;
  const canvas = $("cv");
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const picked = [];

  const hex = (r, g, b) => "#" + [r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("").toUpperCase();
  function hsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, d = max - min;
    let h = 0, s = 0;
    if (d) {
      s = d / (1 - Math.abs(2 * l - 1));
      h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
      h *= 60; if (h < 0) h += 360;
    }
    return `hsl(${Math.round(h)}, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%)`;
  }

  function show(r, g, b) {
    const h = hex(r, g, b);
    $("cur").style.background = h;
    $("cur-hex").textContent = h;
    $("cur-rgb").textContent = `rgb(${r}, ${g}, ${b})`;
    $("cur-hsl").textContent = hsl(r, g, b);
    $("cur-box").hidden = false;
  }

  function swatch(h, onclick) {
    const b = document.createElement("button");
    b.type = "button"; b.className = "sw"; b.title = "Click to copy " + h;
    const i = document.createElement("i"); i.style.background = h;
    const s = document.createElement("span"); s.textContent = h;
    b.append(i, s);
    b.addEventListener("click", onclick || (() => copyText(h)));
    return b;
  }

  function pickAt(evt) {
    const rect = canvas.getBoundingClientRect();
    const x = Math.floor(((evt.clientX - rect.left) / rect.width) * canvas.width);
    const y = Math.floor(((evt.clientY - rect.top) / rect.height) * canvas.height);
    if (x < 0 || y < 0 || x >= canvas.width || y >= canvas.height) return null;
    const [r, g, b] = ctx.getImageData(x, y, 1, 1).data;
    return [r, g, b];
  }
  canvas.addEventListener("mousemove", (e) => { const c = pickAt(e); if (c) show(...c); });
  canvas.addEventListener("click", (e) => {
    const c = pickAt(e);
    if (!c) return;
    show(...c);
    const h = hex(...c);
    copyText(h);
    if (!picked.includes(h)) {
      picked.push(h);
      $("picked").append(swatch(h));
    }
  });
  canvas.addEventListener("touchstart", (e) => {
    const t = e.touches[0];
    const c = pickAt(t);
    if (c) show(...c);
  }, { passive: true });

  // Palette extraction by median cut on a downscaled copy.
  function extract(n) {
    const w = Math.min(120, canvas.width), h = Math.max(1, Math.round((w / canvas.width) * canvas.height));
    const tmp = document.createElement("canvas");
    tmp.width = w; tmp.height = h;
    const tctx = tmp.getContext("2d", { willReadFrequently: true });
    tctx.drawImage(canvas, 0, 0, w, h);
    const d = tctx.getImageData(0, 0, w, h).data;
    let px = [];
    for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 128) px.push([d[i], d[i + 1], d[i + 2]]);
    if (!px.length) return [];
    let boxes = [px];
    while (boxes.length < n) {
      // split the box with the widest channel range
      let bi = -1, bestRange = 0, bestCh = 0;
      boxes.forEach((box, i) => {
        if (box.length < 2) return;
        for (let ch = 0; ch < 3; ch++) {
          let lo = 255, hi = 0;
          box.forEach((p) => { if (p[ch] < lo) lo = p[ch]; if (p[ch] > hi) hi = p[ch]; });
          if (hi - lo > bestRange) { bestRange = hi - lo; bi = i; bestCh = ch; }
        }
      });
      if (bi < 0) break;
      const box = boxes[bi].sort((a, b) => a[bestCh] - b[bestCh]);
      const mid = box.length >> 1;
      boxes.splice(bi, 1, box.slice(0, mid), box.slice(mid));
    }
    return boxes
      .filter((b) => b.length)
      .map((b) => {
        const avg = [0, 1, 2].map((ch) => Math.round(b.reduce((s, p) => s + p[ch], 0) / b.length));
        return { n: b.length, rgb: avg };
      })
      .sort((a, b) => b.n - a.n)
      .map((o) => hex(...o.rgb));
  }

  function runExtract() {
    const list = extract(parseInt($("count").value, 10));
    const box = $("palette");
    box.replaceChildren();
    list.forEach((h) => box.append(swatch(h)));
    $("copy-pal").hidden = !list.length;
    $("copy-pal").onclick = () => copyText(list.join(", "), "palette");
  }

  async function load(file) {
    if (!/^image\//.test(file.type)) { toast("Please choose an image file"); return; }
    const url = URL.createObjectURL(file);
    try {
      const img = await loadImage(url);
      const scale = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
      canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      $("tool-body").hidden = false;
      runExtract();
    } catch (e) { toast(e.message); }
    finally { URL.revokeObjectURL(url); }
  }

  dropzone($("drop"), $("file"), (files) => load(files[0]));
  $("count").addEventListener("change", runExtract);
  document.querySelectorAll("[data-copy]").forEach((el) =>
    el.addEventListener("click", () => copyText($(el.dataset.copy).textContent))
  );
  if ("EyeDropper" in window) {
    $("eye").hidden = false;
    $("eye").addEventListener("click", async () => {
      try {
        const r = await new window.EyeDropper().open();
        const h = r.sRGBHex.toUpperCase();
        const n = parseInt(h.slice(1), 16);
        show(n >> 16, (n >> 8) & 255, n & 255);
        copyText(h);
        if (!picked.includes(h)) { picked.push(h); $("picked").append(swatch(h)); }
      } catch (e) { /* cancelled */ }
    });
  }
})();
