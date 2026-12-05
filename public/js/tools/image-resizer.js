(function () {
  const $ = (id) => document.getElementById(id);
  const { dropzone, downloadBlob, canvasBlob, loadImage, toast, fmtBytes } = window.svghub;
  let img = null, file = null, ratio = 1, result = null;

  const EXT = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

  async function load(f) {
    if (!/^image\/(jpeg|png|webp|gif|bmp)/.test(f.type)) { toast("Please choose a JPG, PNG or WebP image"); return; }
    file = f;
    const url = URL.createObjectURL(f);
    try { img = await loadImage(url); } catch (e) { toast(e.message); return; }
    ratio = img.naturalHeight / img.naturalWidth;
    $("w").value = img.naturalWidth;
    $("h").value = img.naturalHeight;
    $("fmt").value = f.type === "image/png" ? "image/png" : f.type === "image/webp" ? "image/webp" : "image/jpeg";
    $("tool-body").hidden = false;
    $("orig").textContent = `${img.naturalWidth} × ${img.naturalHeight}px · ${fmtBytes(f.size)}`;
    update();
  }

  async function update() {
    if (!img) return;
    const w = Math.max(1, Math.min(10000, parseInt($("w").value, 10) || 1));
    const h = Math.max(1, Math.min(10000, parseInt($("h").value, 10) || 1));
    const type = $("fmt").value;
    const q = parseInt($("q").value, 10) / 100;
    $("qv").textContent = Math.round(q * 100);
    $("q-wrap").hidden = type === "image/png";
    const canvas = document.createElement("canvas");
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (type === "image/jpeg") { ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, w, h); }
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, w, h);
    const blob = await canvasBlob(canvas, type, q);
    if (!blob) { $("new").textContent = "Your browser could not create this format."; return; }
    result = blob;
    const delta = Math.round((1 - blob.size / file.size) * 100);
    $("new").innerHTML = "";
    $("new").append(`${w} × ${h}px · ${fmtBytes(blob.size)} `);
    const b = document.createElement("b");
    b.className = delta >= 0 ? "good" : "bad";
    b.textContent = delta >= 0 ? `(${delta}% smaller)` : `(${-delta}% larger)`;
    $("new").append(b);
    if (blob.type !== type) { $("new").append(" · This browser saved it as " + blob.type); }
    const stage = $("stage");
    stage.replaceChildren();
    const out = new Image();
    out.alt = "Resized preview";
    out.src = URL.createObjectURL(blob);
    stage.append(out);
    $("dl").disabled = false;
  }

  dropzone($("drop"), $("file"), (files) => load(files[0]));
  $("w").addEventListener("input", () => {
    if ($("lock").checked && img) $("h").value = Math.max(1, Math.round($("w").value * ratio));
    update();
  });
  $("h").addEventListener("input", () => {
    if ($("lock").checked && img) $("w").value = Math.max(1, Math.round($("h").value / ratio));
    update();
  });
  $("fmt").addEventListener("change", update);
  $("q").addEventListener("input", update);
  document.querySelectorAll("[data-scale]").forEach((b) =>
    b.addEventListener("click", () => {
      if (!img) return;
      const s = parseFloat(b.dataset.scale);
      $("w").value = Math.max(1, Math.round(img.naturalWidth * s));
      $("h").value = Math.max(1, Math.round(img.naturalHeight * s));
      update();
    })
  );
  $("dl").addEventListener("click", () => {
    if (!result) return;
    const base = file.name.replace(/\.[^.]+$/, "") || "image";
    downloadBlob(result, `${base}-resized.${EXT[result.type] || "img"}`);
  });
})();
