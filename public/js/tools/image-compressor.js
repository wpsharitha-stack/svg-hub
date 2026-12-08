(function () {
  const $ = (id) => document.getElementById(id);
  const { dropzone, loadImage, canvasBlob, downloadBlob, fmtBytes } = window.svghub;
  const items = [];
  const EXT = { "image/jpeg": "jpg", "image/webp": "webp" };

  async function compress(it) {
    const img = await loadImage(it.url);
    const maxw = parseInt($("maxw").value, 10);
    const k = maxw && img.naturalWidth > maxw ? maxw / img.naturalWidth : 1;
    const c = document.createElement("canvas");
    c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    const g = c.getContext("2d");
    let type = $("fmt").value;
    if (type === "same") type = it.file.type === "image/jpeg" ? "image/jpeg" : "image/webp";
    if (type === "image/jpeg") { g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); }
    g.drawImage(img, 0, 0, c.width, c.height);
    const blob = await canvasBlob(c, type, parseInt($("q").value, 10) / 100);
    it.blob = blob && blob.type === type ? blob : null;
    it.type = type;
    it.name = it.file.name.replace(/\.[^.]+$/, "") + "-compressed." + EXT[type];
  }

  function render() {
    const box = $("results");
    box.replaceChildren();
    if (!items.length) { box.innerHTML = '<p class="stat">Your compressed images will appear here.</p>'; $("zip").hidden = true; return; }
    $("zip").hidden = items.length < 2;
    items.forEach((it) => {
      const row = document.createElement("div"); row.className = "res-row";
      const im = document.createElement("img"); im.src = it.url; im.alt = ""; im.width = 56; im.height = 56;
      const info = document.createElement("div"); info.className = "res-info";
      const b = document.createElement("b"); b.textContent = it.file.name;
      const s = document.createElement("span"); s.className = "stat";
      if (!it.blob) s.textContent = "This browser could not create that format. Try JPG.";
      else if (it.blob.size >= it.file.size) s.textContent = fmtBytes(it.file.size) + " → " + fmtBytes(it.blob.size) + " (not smaller, keep the original or lower the quality)";
      else s.textContent = fmtBytes(it.file.size) + " → " + fmtBytes(it.blob.size) + "  (" + Math.round((1 - it.blob.size / it.file.size) * 100) + "% smaller)";
      info.append(b, s); row.append(im, info);
      if (it.blob) {
        const d = document.createElement("button"); d.className = "btn small"; d.type = "button"; d.textContent = "Download";
        d.addEventListener("click", () => downloadBlob(it.blob, it.name));
        row.append(d);
      }
      box.append(row);
    });
  }
  async function run() { for (const it of items) { try { await compress(it); } catch (e) { it.blob = null; } } render(); }
  dropzone($("drop"), $("file"), async (files) => {
    files.filter((f) => f.type.startsWith("image/") && f.type !== "image/svg+xml").forEach((f) => items.push({ file: f, url: URL.createObjectURL(f) }));
    await run();
  });
  let t; ["q", "fmt", "maxw"].forEach((id) => $(id).addEventListener("input", () => { $("q-v").textContent = $("q").value + "%"; clearTimeout(t); t = setTimeout(run, 250); }));
  $("zip").addEventListener("click", async () => {
    const files = [];
    for (const it of items) if (it.blob) files.push({ name: it.name, data: new Uint8Array(await it.blob.arrayBuffer()) });
    downloadBlob(await window.svghubZip(files), "compressed-images.zip");
  });
})();
