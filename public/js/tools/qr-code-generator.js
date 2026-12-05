(function () {
  const $ = (id) => document.getElementById(id);
  const { toast, downloadBlob, canvasBlob } = window.svghub;
  let mode = "text";
  let current = null; // { qr, fg, bg, margin }

  function esc(s) { return s.replace(/([\\;,:"])/g, "\\$1"); }

  function payload() {
    if (mode === "wifi") {
      const ssid = $("w-ssid").value.trim();
      if (!ssid) return "";
      const sec = $("w-sec").value;
      const pass = $("w-pass").value;
      const hidden = $("w-hidden").checked ? "H:true;" : "";
      return `WIFI:T:${sec};S:${esc(ssid)};${sec === "nopass" ? "" : "P:" + esc(pass) + ";"}${hidden};`;
    }
    if (mode === "email") {
      const to = $("e-to").value.trim();
      if (!to) return "";
      const q = [];
      if ($("e-sub").value.trim()) q.push("subject=" + encodeURIComponent($("e-sub").value.trim()));
      if ($("e-body").value.trim()) q.push("body=" + encodeURIComponent($("e-body").value.trim()));
      return "mailto:" + to + (q.length ? "?" + q.join("&") : "");
    }
    return $("t-text").value.trim();
  }

  function luminance(hex) {
    const n = parseInt(hex.slice(1), 16);
    const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(n >> 16) + 0.7152 * f((n >> 8) & 255) + 0.0722 * f(n & 255);
  }
  function contrast(a, b) {
    const x = luminance(a), y = luminance(b);
    return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
  }

  function draw() {
    const text = payload();
    const out = $("qr-out");
    const warn = $("qr-warn");
    warn.textContent = "";
    $("dl-png").disabled = $("dl-svg").disabled = true;
    out.replaceChildren();
    if (!text) { out.textContent = "Type something to create a QR code."; current = null; return; }
    let qr;
    try { qr = window.QR.encode(text, $("ecl").value); }
    catch (err) { out.textContent = err.message; current = null; return; }
    const fg = $("fg").value, bg = $("bg").value;
    const margin = Math.max(0, Math.min(10, parseInt($("margin").value, 10) || 0));
    current = { qr, fg, bg, margin };

    const total = qr.size + margin * 2;
    const target = Math.max(100, Math.min(2000, parseInt($("size").value, 10) || 400));
    const scale = Math.max(1, Math.floor(target / total));
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = total * scale;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = bg; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = fg;
    for (let y = 0; y < qr.size; y++) for (let x = 0; x < qr.size; x++)
      if (qr.isDark(x, y)) ctx.fillRect((x + margin) * scale, (y + margin) * scale, scale, scale);
    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-label", "QR code preview");
    out.append(canvas);
    current.canvas = canvas;
    $("dl-png").disabled = $("dl-svg").disabled = false;
    $("qr-info").textContent = `Version ${qr.version} · ${qr.size}×${qr.size} modules · ${canvas.width}×${canvas.height}px`;
    if (contrast(fg, bg) < 3) warn.textContent = "Low contrast: this code may be hard to scan. Use a dark color on a light background.";
    else if (luminance(fg) > luminance(bg)) warn.textContent = "Light-on-dark codes work in many phones but not all. Test before printing.";
  }

  function svgString() {
    const { qr, fg, bg, margin } = current;
    const total = qr.size + margin * 2;
    let d = "";
    for (let y = 0; y < qr.size; y++) {
      let x = 0;
      while (x < qr.size) {
        if (!qr.isDark(x, y)) { x++; continue; }
        let run = 1;
        while (x + run < qr.size && qr.isDark(x + run, y)) run++;
        d += `M${x + margin} ${y + margin}h${run}v1h-${run}z`;
        x += run;
      }
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" shape-rendering="crispEdges"><rect width="${total}" height="${total}" fill="${bg}"/><path d="${d}" fill="${fg}"/></svg>`;
  }

  // tabs
  document.querySelectorAll("#tabs button").forEach((b) =>
    b.addEventListener("click", () => {
      mode = b.dataset.mode;
      document.querySelectorAll("#tabs button").forEach((x) => x.setAttribute("aria-selected", x === b ? "true" : "false"));
      ["text", "wifi", "email"].forEach((m) => ($("pane-" + m).hidden = m !== mode));
      draw();
    })
  );
  document.querySelectorAll("#qr-form input, #qr-form select, #qr-form textarea").forEach((el) =>
    el.addEventListener("input", draw)
  );
  $("dl-png").addEventListener("click", async () => {
    if (!current) return;
    downloadBlob(await canvasBlob(current.canvas, "image/png"), "qr-code.png");
  });
  $("dl-svg").addEventListener("click", () => {
    if (!current) return;
    downloadBlob(new Blob([svgString()], { type: "image/svg+xml" }), "qr-code.svg");
  });
  $("w-sec").addEventListener("change", () => ($("w-pass").disabled = $("w-sec").value === "nopass"));
  draw();
})();
