(function () {
  const $ = (id) => document.getElementById(id);
  const { dropzone, downloadBlob, canvasBlob, loadImage, toast, fmtBytes } = window.svghub;
  let svgText = "";
  let baseName = "image";
  let ratio = 1; // height / width
  let natural = { w: 0, h: 0 };
  let lastBlob = null;

  // Work out the SVG's intrinsic size from width/height or viewBox (via DOMParser, never inserted into the page).
  function measure(text) {
    const doc = new DOMParser().parseFromString(text, "image/svg+xml");
    const root = doc.documentElement;
    if (!root || root.nodeName.toLowerCase() !== "svg" || doc.querySelector("parsererror")) return null;
    const num = (v) => { const n = parseFloat(v); return Number.isFinite(n) && n > 0 && !/%/.test(v || "") ? n : 0; };
    let w = num(root.getAttribute("width")), h = num(root.getAttribute("height"));
    const vb = (root.getAttribute("viewBox") || "").trim().split(/[\s,]+/).map(Number);
    if ((!w || !h) && vb.length === 4 && vb[2] > 0 && vb[3] > 0) { w = vb[2]; h = vb[3]; }
    if (!w || !h) { w = 1000; h = 1000; }
    // make sure the browser has an explicit size to rasterize
    root.setAttribute("width", w);
    root.setAttribute("height", h);
    return { w, h, text: new XMLSerializer().serializeToString(root) };
  }

  async function render() {
    if (!svgText) return;
    const width = Math.max(16, Math.min(8000, parseInt($("width").value, 10) || natural.w));
    const height = Math.round(width * ratio);
    if (height > 8000) { $("info").textContent = "Too tall: reduce the width."; return; }
    const url = URL.createObjectURL(new Blob([svgText], { type: "image/svg+xml" }));
    try {
      const img = await loadImage(url);
      const canvas = document.createElement("canvas");
      canvas.width = width; canvas.height = height;
      const ctx = canvas.getContext("2d");
      const bgMode = $("bg").value;
      if (bgMode !== "transparent") {
        ctx.fillStyle = bgMode === "white" ? "#ffffff" : $("bgc").value;
        ctx.fillRect(0, 0, width, height);
      }
      ctx.drawImage(img, 0, 0, width, height);
      lastBlob = await canvasBlob(canvas, "image/png");
      const prev = $("preview");
      prev.replaceChildren();
      const out = new Image();
      out.src = URL.createObjectURL(lastBlob);
      out.alt = "PNG preview";
      prev.append(out);
      $("info").textContent = `${width} × ${height}px · ${fmtBytes(lastBlob.size)}`;
      $("dl").disabled = false;
    } catch (err) {
      $("info").textContent = "Could not draw this SVG. Is the file valid?";
      $("dl").disabled = true;
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  function load(file) {
    if (!/svg/i.test(file.type) && !/\.svg$/i.test(file.name)) { toast("Please choose an .svg file"); return; }
    const reader = new FileReader();
    reader.onload = () => {
      const m = measure(String(reader.result));
      if (!m) { toast("That file is not a valid SVG."); return; }
      svgText = m.text; natural = { w: m.w, h: m.h }; ratio = m.h / m.w;
      baseName = file.name.replace(/\.svg$/i, "") || "image";
      $("width").value = Math.min(8000, Math.max(16, Math.round(m.w)));
      $("tool-body").hidden = false;
      render();
    };
    reader.readAsText(file);
  }

  dropzone($("drop"), $("file"), (files) => load(files[0]));
  $("width").addEventListener("input", render);
  $("bg").addEventListener("change", () => { $("bgc").hidden = $("bg").value !== "color"; render(); });
  $("bgc").addEventListener("input", render);
  document.querySelectorAll("[data-w]").forEach((b) =>
    b.addEventListener("click", () => { $("width").value = b.dataset.w; render(); })
  );
  $("dl").addEventListener("click", () => { if (lastBlob) downloadBlob(lastBlob, baseName + ".png"); });
})();
