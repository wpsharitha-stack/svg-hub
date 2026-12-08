(function () {
  const $ = (id) => document.getElementById(id);
  const { dropzone, loadImage, canvasBlob, downloadBlob, copyText } = window.svghub;
  const SIZES = [16, 32, 48, 64, 96, 128, 180, 192, 256, 512];
  let img = null, shape = "square";
  const NAMES = { 16: "favicon-16.png", 32: "favicon-32.png", 48: "favicon-48.png", 64: "favicon-64.png", 96: "favicon-96.png", 128: "favicon-128.png", 180: "apple-touch-icon.png", 192: "favicon-192.png", 256: "favicon-256.png", 512: "favicon-512.png" };

  function draw(size) {
    const c = document.createElement("canvas");
    c.width = c.height = size;
    const g = c.getContext("2d");
    g.imageSmoothingQuality = "high";
    g.save();
    g.beginPath();
    if (shape === "circle") g.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
    else if (shape === "rounded") { const r = size * 0.22; g.moveTo(r, 0); g.arcTo(size, 0, size, size, r); g.arcTo(size, size, 0, size, r); g.arcTo(0, size, 0, 0, r); g.arcTo(0, 0, size, 0, r); }
    else g.rect(0, 0, size, size);
    g.closePath(); g.clip();
    if ($("usebg").checked) { g.fillStyle = $("bgc").value; g.fillRect(0, 0, size, size); }
    const pad = size * (parseInt($("pad").value, 10) / 100);
    const box = size - pad * 2;
    const w = img.naturalWidth || img.width || 1, h = img.naturalHeight || img.height || 1;
    const k = Math.min(box / w, box / h);
    g.drawImage(img, (size - w * k) / 2, (size - h * k) / 2, w * k, h * k);
    g.restore();
    return c;
  }
  const png = (size) => canvasBlob(draw(size), "image/png");

  async function ico() {
    const sizes = [16, 32, 48];
    const bufs = [];
    for (const s of sizes) bufs.push(new Uint8Array(await (await png(s)).arrayBuffer()));
    const head = new DataView(new ArrayBuffer(6 + 16 * sizes.length));
    head.setUint16(2, 1, true); head.setUint16(4, sizes.length, true);
    let off = 6 + 16 * sizes.length;
    sizes.forEach((s, i) => {
      const o = 6 + i * 16;
      head.setUint8(o, s); head.setUint8(o + 1, s); head.setUint16(o + 4, 1, true); head.setUint16(o + 6, 32, true);
      head.setUint32(o + 8, bufs[i].length, true); head.setUint32(o + 12, off, true);
      off += bufs[i].length;
    });
    return new Blob([head, ...bufs], { type: "image/x-icon" });
  }

  const SNIPPET = `<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="icon" href="/favicon-32.png" type="image/png" sizes="32x32">
<link rel="icon" href="/favicon-192.png" type="image/png" sizes="192x192">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">`;
  const MANIFEST = JSON.stringify({ name: "My Website", short_name: "Site", icons: [{ src: "/favicon-192.png", sizes: "192x192", type: "image/png" }, { src: "/favicon-512.png", sizes: "512x512", type: "image/png" }], theme_color: "#ffffff", background_color: "#ffffff", display: "standalone" }, null, 2);

  function preview() {
    const wrap = $("prev"); wrap.replaceChildren();
    [16, 32, 64, 128].forEach((s) => {
      const c = draw(s * 2); c.style.width = s + "px"; c.style.height = s + "px";
      const f = document.createElement("figure"); f.append(c);
      const cap = document.createElement("figcaption"); cap.textContent = s + " px"; f.append(cap); wrap.append(f);
    });
    $("pad-v").textContent = $("pad").value + "%";
  }
  function renderSizes() {
    const box = $("sizes"); box.replaceChildren();
    SIZES.forEach((s) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "btn ghost small"; b.textContent = NAMES[s];
      b.addEventListener("click", async () => downloadBlob(await png(s), NAMES[s]));
      box.append(b);
    });
  }
  async function start(files) {
    const f = files.find((x) => x.type.startsWith("image/"));
    if (!f) return;
    try { img = await loadImage(URL.createObjectURL(f)); } catch (e) { return; }
    $("body").hidden = false; $("code").value = SNIPPET;
    renderSizes(); preview();
  }
  dropzone($("drop"), $("file"), start);
  document.querySelectorAll("#shape button").forEach((b) => b.addEventListener("click", () => {
    shape = b.dataset.s;
    document.querySelectorAll("#shape button").forEach((x) => x.setAttribute("aria-selected", x === b ? "true" : "false"));
    preview();
  }));
  ["pad", "usebg", "bgc"].forEach((id) => $(id).addEventListener("input", preview));
  $("ico").addEventListener("click", async () => downloadBlob(await ico(), "favicon.ico"));
  $("copy").addEventListener("click", () => copyText(SNIPPET, "code"));
  $("zip").addEventListener("click", async () => {
    const files = [];
    for (const s of SIZES) files.push({ name: NAMES[s], data: new Uint8Array(await (await png(s)).arrayBuffer()) });
    files.push({ name: "favicon.ico", data: new Uint8Array(await (await ico()).arrayBuffer()) });
    const enc = new TextEncoder();
    files.push({ name: "site.webmanifest", data: enc.encode(MANIFEST) });
    files.push({ name: "paste-in-head.html", data: enc.encode(SNIPPET + "\n") });
    downloadBlob(await window.svghubZip(files), "favicons.zip");
  });
})();
