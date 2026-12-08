(function () {
  const $ = (id) => document.getElementById(id);
  const { dropzone, downloadBlob, fmtBytes, toast, copyText } = window.svghub;
  const results = [];
  const NS_JUNK = /^(inkscape|sodipodi|sketch|serif|dc|cc|rdf|i):|^xmlns:(inkscape|sodipodi|i|sketch|serif|dc|cc|rdf)$|^data-name$/i;

  function round(str, n) {
    if (n < 0) return str;
    return str.replace(/-?\d*\.\d+(?:e-?\d+)?/gi, (m) => {
      const v = parseFloat(m).toFixed(n).replace(/\.?0+$/, "");
      return v === "-0" || v === "" ? "0" : v;
    });
  }

  function optimize(text) {
    const o = { c: $("o-comments").checked, m: $("o-meta").checked, d: $("o-decl").checked, e: $("o-empty").checked, w: $("o-ws").checked, t: $("o-title").checked, r: parseInt($("o-round").value, 10) };
    const doc = new DOMParser().parseFromString(text, "image/svg+xml");
    const root = doc.documentElement;
    if (!root || root.nodeName.toLowerCase() !== "svg" || doc.querySelector("parsererror")) throw new Error("This is not a valid SVG file.");
    root.querySelectorAll("script,foreignObject").forEach((n) => n.remove());
    const walker = doc.createTreeWalker(doc, NodeFilter.SHOW_COMMENT);
    const comments = [];
    while (walker.nextNode()) comments.push(walker.currentNode);
    if (o.c) comments.forEach((n) => n.remove());
    if (o.m) root.querySelectorAll("metadata").forEach((n) => n.remove());
    if (o.t) root.querySelectorAll("title,desc").forEach((n) => n.remove());
    const all = [root].concat(Array.from(root.querySelectorAll("*")));
    all.forEach((el) => {
      Array.from(el.attributes).forEach((a) => {
        const n = a.name;
        if (/^on/i.test(n)) el.removeAttribute(n);
        else if (o.m && (NS_JUNK.test(n) || /^(inkscape|sodipodi):/i.test(n))) el.removeAttribute(n);
        else if (o.m && /^(inkscape|sodipodi|sketch|serif):/i.test(el.nodeName)) { /* removed below */ }
        else if (o.r >= 0 && /^(d|points|transform|viewBox|x|y|x1|x2|y1|y2|cx|cy|r|rx|ry|width|height|stroke-width|offset|stroke-miterlimit|fill-opacity|opacity|stroke-opacity)$/.test(n)) el.setAttribute(n, round(a.value, o.r));
      });
    });
    if (o.m) root.querySelectorAll("*").forEach((el) => { if (/^(inkscape|sodipodi|sketch|serif):/i.test(el.nodeName)) el.remove(); });
    if (o.e) {
      let changed = true;
      while (changed) {
        changed = false;
        root.querySelectorAll("g").forEach((g) => { if (!g.children.length && !g.textContent.trim() && !g.getAttribute("id")) { g.remove(); changed = true; } });
      }
    }
    root.querySelectorAll("style").forEach((st) => { if (o.w) st.textContent = st.textContent.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s+/g, " ").trim(); });
    let out = new XMLSerializer().serializeToString(root);
    if (!o.d) out = '<?xml version="1.0" encoding="UTF-8"?>\n' + out;
    if (o.w) out = out.replace(/>\s+</g, "><").replace(/\s{2,}/g, " ").replace(/\n/g, " ").trim();
    return out;
  }

  function render() {
    const box = $("results");
    box.replaceChildren();
    if (!results.length) { box.innerHTML = '<p class="stat">Your optimized files will appear here.</p>'; $("zip").hidden = true; return; }
    $("zip").hidden = results.length < 2;
    results.forEach((r) => {
      const row = document.createElement("div");
      row.className = "res-row";
      const img = document.createElement("img");
      img.alt = ""; img.width = 56; img.height = 56;
      if (r.out) img.src = URL.createObjectURL(new Blob([r.out], { type: "image/svg+xml" }));
      const info = document.createElement("div");
      info.className = "res-info";
      if (r.error) info.innerHTML = "<b></b><span class='stat'></span>", info.firstChild.textContent = r.name, info.lastChild.textContent = r.error;
      else {
        const saved = Math.max(0, Math.round((1 - r.out.length / r.size) * 100));
        info.innerHTML = "<b></b><span class='stat'></span>";
        info.firstChild.textContent = r.name;
        info.lastChild.textContent = fmtBytes(r.size) + " → " + fmtBytes(new Blob([r.out]).size) + "  (" + saved + "% smaller)";
      }
      row.append(img, info);
      if (!r.error) {
        const dl = document.createElement("button"); dl.className = "btn small"; dl.type = "button"; dl.textContent = "Download";
        dl.addEventListener("click", () => downloadBlob(new Blob([r.out], { type: "image/svg+xml" }), r.name.replace(/\.svg$/i, "") + ".min.svg"));
        const cp = document.createElement("button"); cp.className = "btn ghost small"; cp.type = "button"; cp.textContent = "Copy code";
        cp.addEventListener("click", () => copyText(r.out, "SVG code"));
        row.append(dl, cp);
      }
      box.append(row);
    });
  }

  async function addFiles(files) {
    for (const f of files) {
      if (!/\.svg$/i.test(f.name) && f.type !== "image/svg+xml") continue;
      const text = await f.text();
      const r = { name: f.name, size: new Blob([text]).size, text };
      try { r.out = optimize(text); } catch (e) { r.error = e.message; }
      results.push(r);
    }
    render();
  }
  dropzone($("drop"), $("file"), addFiles);
  document.querySelectorAll(".opt input, #o-round").forEach((i) => i.addEventListener("change", () => {
    results.forEach((r) => { try { r.out = optimize(r.text); delete r.error; } catch (e) { r.error = e.message; } });
    render();
  }));
  $("zip").addEventListener("click", async () => {
    if (!window.svghubZip) return;
    const files = results.filter((r) => !r.error).map((r) => ({ name: r.name.replace(/\.svg$/i, "") + ".min.svg", data: new TextEncoder().encode(r.out) }));
    downloadBlob(await window.svghubZip(files), "optimized-svgs.zip");
    toast("ZIP ready");
  });
})();
