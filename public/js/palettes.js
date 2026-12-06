// Palette cards: copy single colors, download PNG / CSS / TXT, close menus.
(function () {
  const h = window.svghub;

  function parse(el) {
    const art = el.closest("[data-colors]");
    if (!art) return null;
    const colors = art.dataset.colors.split("-").map((c) => "#" + c.toUpperCase());
    const name = art.dataset.name || "palette";
    const slug = art.dataset.slug || "palette";
    return { colors, name, slug };
  }

  // count interactions (once per palette per kind per session) for the "Popular" list
  function hit(el, kind) {
    try {
      const art = el.closest("[data-slug]");
      if (!art) return;
      const key = "svghub.hit." + kind + "." + art.dataset.slug;
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
      fetch("/api/palette-hit", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slug: art.dataset.slug }), keepalive: true }).catch(() => {});
    } catch (e) {}
  }

  function makeCss(p) {
    return ":root {\n" + p.colors.map((c, i) => "  --color-" + (i + 1) + ": " + c + ";").join("\n") + "\n}\n";
  }
  function makeTxt(p) {
    return p.name + "\n" + p.colors.join("\n") + "\n";
  }
  function inkFor(hex) {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.4 ? "#111111" : "#ffffff";
  }
  async function makePng(p) {
    const W = 1200, H = 630, bar = 70;
    const c = document.createElement("canvas");
    c.width = W; c.height = H;
    const g = c.getContext("2d");
    g.fillStyle = "#ffffff"; g.fillRect(0, 0, W, H);
    const w = W / p.colors.length;
    p.colors.forEach((col, i) => {
      g.fillStyle = col;
      g.fillRect(Math.round(i * w), 0, Math.ceil(w), H - bar);
      g.fillStyle = inkFor(col);
      g.font = "600 30px ui-monospace, Menlo, Consolas, monospace";
      g.textAlign = "center";
      g.fillText(col, i * w + w / 2, H - bar - 28);
    });
    g.fillStyle = "#1d1d1f";
    g.textAlign = "left";
    g.font = "600 28px system-ui, -apple-system, Segoe UI, Roboto, sans-serif";
    g.fillText(p.name, 28, H - 24);
    g.textAlign = "right";
    g.fillStyle = "#777777";
    g.font = "20px system-ui, -apple-system, Segoe UI, Roboto, sans-serif";
    g.fillText(location.host || "erasvg.com", W - 28, H - 26);
    return h.canvasBlob(c, "image/png");
  }

  async function download(p, fmt) {
    if (fmt === "png") h.downloadBlob(await makePng(p), p.slug + ".png");
    else if (fmt === "css") h.downloadBlob(new Blob([makeCss(p)], { type: "text/css" }), p.slug + ".css");
    else h.downloadBlob(new Blob([makeTxt(p)], { type: "text/plain" }), p.slug + ".txt");
    h.toast("Downloaded " + fmt.toUpperCase());
  }

  document.addEventListener("click", (e) => {
    const sw = e.target.closest(".pal-c");
    if (sw && sw.dataset.hex) {
      h.copyText(sw.dataset.hex);
      hit(sw, "copy");
      sw.classList.add("copied");
      setTimeout(() => sw.classList.remove("copied"), 900);
      return;
    }
    const cp = e.target.closest("[data-copy]");
    if (cp) { h.copyText(cp.dataset.copy); hit(cp, "copy"); return; }
    const fmtBtn = e.target.closest("[data-fmt]");
    if (fmtBtn) {
      const p = parse(fmtBtn);
      const d = fmtBtn.closest("details");
      if (d) d.open = false;
      if (p) { download(p, fmtBtn.dataset.fmt); hit(fmtBtn, "dl"); }
      return;
    }
    // close any open download menu when clicking elsewhere
    document.querySelectorAll("details.dl[open]").forEach((d) => { if (!d.contains(e.target)) d.open = false; });
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") document.querySelectorAll("details.dl[open]").forEach((d) => (d.open = false));
  });
})();
