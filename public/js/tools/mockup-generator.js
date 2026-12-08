(function () {
  const $ = (id) => document.getElementById(id);
  const { dropzone, downloadBlob } = window.svghub;
  let text = "", name = "design", items = [];
  ERAMockups.categories().forEach((c) => { const o = document.createElement("option"); o.value = c; o.textContent = c; $("cat").append(o); });
  function err(m) { $("err").hidden = !m; $("err").textContent = m || ""; }
  function run() {
    err("");
    if (!text.trim()) { err("Please add an SVG first."); return; }
    items = ERAMockups.render(text, $("cat").value, 6);
    if (!items.length) { err("This does not look like a valid SVG."); return; }
    ERAMockups.mount($("grid"), items, name);
    $("zip").hidden = false;
  }
  async function fromFiles(files) {
    const f = files.find((x) => /\.svg$/i.test(x.name) || x.type === "image/svg+xml");
    if (!f) { err("Please choose an .svg file."); return; }
    if (f.size > 3 * 1024 * 1024) { err("This file is larger than 3 MB."); return; }
    text = await f.text(); name = f.name.replace(/\.svg$/i, "").replace(/[^a-z0-9_-]+/gi, "-").toLowerCase() || "design";
    $("code").value = ""; run();
  }
  dropzone($("drop"), $("file"), fromFiles);
  $("go").addEventListener("click", () => { if ($("code").value.trim()) { text = $("code").value; name = "design"; } run(); });
  $("cat").addEventListener("change", () => { if (text) run(); });
  $("zip").addEventListener("click", async () => {
    const files = [];
    for (const it of items) files.push({ name: name + "-" + it.id + "-mockup.png", data: new Uint8Array(await (await ERAMockups.toPng(it.svg, 1200)).arrayBuffer()) });
    downloadBlob(await window.svghubZip(files), name + "-mockups.zip");
  });
})();
