(function () {
  const $ = (id) => document.getElementById(id);
  const { dropzone } = window.svghub;
  function err(m) { $("err").hidden = !m; $("err").textContent = m || ""; }
  function use(text, name) {
    err("");
    if (!text.trim()) { err("Please add an SVG first."); return; }
    if (!window.svgEditorLoad(text, name)) { err("This does not look like a valid SVG."); return; }
    $("sce").hidden = false;
    $("sce-start").hidden = true;
    document.getElementById("sce").scrollIntoView({ behavior: "smooth", block: "start" });
  }
  async function fromFiles(files) {
    const f = files.find((x) => /\.svg$/i.test(x.name) || x.type === "image/svg+xml");
    if (!f) { err("Please choose an .svg file."); return; }
    if (f.size > 3 * 1024 * 1024) { err("This file is larger than 3 MB."); return; }
    use(await f.text(), f.name.replace(/\.svg$/i, "").replace(/[^a-z0-9_-]+/gi, "-").toLowerCase() || "design");
  }
  dropzone($("drop"), $("file"), fromFiles);
  dropzone($("drop2"), $("file2"), fromFiles);
  $("use").addEventListener("click", () => use($("code").value, "design"));
})();
