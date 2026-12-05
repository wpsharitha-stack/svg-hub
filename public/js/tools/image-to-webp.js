(function () {
  const $ = (id) => document.getElementById(id);
  const { dropzone, downloadBlob, canvasBlob, loadImage, toast, fmtBytes } = window.svghub;
  const items = []; // { name, blob, orig, row }

  async function convert(file) {
    const url = URL.createObjectURL(file);
    try {
      const img = await loadImage(url);
      const canvas = document.createElement("canvas");
      canvas.width = img.naturalWidth; canvas.height = img.naturalHeight;
      canvas.getContext("2d").drawImage(img, 0, 0);
      const blob = await canvasBlob(canvas, "image/webp", parseInt($("q").value, 10) / 100);
      if (!blob || blob.type !== "image/webp") throw new Error("This browser cannot create WebP files.");
      return blob;
    } finally { URL.revokeObjectURL(url); }
  }

  function addRow(file) {
    const row = document.createElement("div");
    row.className = "file-item";
    const thumb = new Image();
    thumb.alt = "";
    thumb.src = URL.createObjectURL(file);
    const info = document.createElement("div");
    info.className = "grow";
    const name = document.createElement("div");
    name.textContent = file.name;
    const stat = document.createElement("div");
    stat.className = "stat";
    stat.textContent = "Converting...";
    info.append(name, stat);
    const btn = document.createElement("button");
    btn.className = "btn small";
    btn.type = "button";
    btn.textContent = "Download";
    btn.disabled = true;
    row.append(thumb, info, btn);
    $("list").append(row);
    const it = { file, name: file.name.replace(/\.[^.]+$/, "") + ".webp", blob: null, stat, btn };
    btn.addEventListener("click", () => it.blob && downloadBlob(it.blob, it.name));
    items.push(it);
    return it;
  }

  async function run(it) {
    it.stat.className = "stat";
    it.stat.textContent = "Converting...";
    try {
      it.blob = await convert(it.file);
      const d = Math.round((1 - it.blob.size / it.file.size) * 100);
      it.stat.innerHTML = "";
      it.stat.append(`${fmtBytes(it.file.size)} → ${fmtBytes(it.blob.size)} `);
      const b = document.createElement("b");
      b.className = d >= 0 ? "good" : "bad";
      b.textContent = d >= 0 ? `(${d}% smaller)` : `(${-d}% larger)`;
      it.stat.append(b);
      it.btn.disabled = false;
    } catch (err) {
      it.stat.className = "stat bad";
      it.stat.textContent = err.message;
    }
    $("all").hidden = !items.some((x) => x.blob);
  }

  dropzone($("drop"), $("file"), (files) => {
    files.forEach((f) => {
      if (!/^image\/(jpeg|png|gif|bmp|webp)/.test(f.type)) { toast(f.name + " is not a supported image"); return; }
      run(addRow(f));
    });
  });
  $("q").addEventListener("input", () => {
    $("qv").textContent = $("q").value;
    clearTimeout(window.__qt);
    window.__qt = setTimeout(() => items.forEach(run), 250);
  });
  $("all").addEventListener("click", () => {
    items.filter((i) => i.blob).forEach((i, n) => setTimeout(() => downloadBlob(i.blob, i.name), n * 300));
  });
  $("clear").addEventListener("click", () => { items.length = 0; $("list").replaceChildren(); $("all").hidden = true; });
})();
