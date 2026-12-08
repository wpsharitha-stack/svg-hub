(function () {
  const $ = (id) => document.getElementById(id);
  const ok = (v) => /^#[0-9a-f]{6}$/i.test(v);
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const lum = (h) => { const c = rgb(h).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const toHex = (r) => "#" + r.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, "0")).join("");
  function update() {
    const f = $("fg-hex").value, b = $("bg-hex").value;
    if (!ok(f) || !ok(b)) return;
    $("fg").value = f.toLowerCase(); $("bg").value = b.toLowerCase();
    const r = ratio(f, b);
    $("ratio").textContent = (Math.floor(r * 100) / 100).toFixed(2);
    const rows = [["AA normal text", 4.5], ["AA large text", 3], ["AAA normal text", 7], ["AAA large text", 4.5], ["UI components", 3]];
    $("badges").replaceChildren(...rows.map(([n, min]) => {
      const d = document.createElement("div");
      d.className = "ct-b " + (r >= min ? "pass" : "fail");
      d.innerHTML = "<span></span><b></b>";
      d.firstChild.textContent = n; d.lastChild.textContent = r >= min ? "Pass" : "Fail";
      return d;
    }));
    const p = $("prev");
    p.style.background = b; p.style.color = f;
    $("ct-btn").style.background = f; $("ct-btn").style.color = b;
  }
  $("fg").addEventListener("input", () => { $("fg-hex").value = $("fg").value.toUpperCase(); update(); });
  $("bg").addEventListener("input", () => { $("bg-hex").value = $("bg").value.toUpperCase(); update(); });
  ["fg-hex", "bg-hex"].forEach((id) => $(id).addEventListener("input", () => { if (!/^#/.test($(id).value)) $(id).value = "#" + $(id).value; update(); }));
  $("swap").addEventListener("click", () => { const t = $("fg-hex").value; $("fg-hex").value = $("bg-hex").value; $("bg-hex").value = t; update(); });
  $("fix").addEventListener("click", () => {
    const b = $("bg-hex").value; let f = $("fg-hex").value;
    if (!ok(f) || !ok(b) || ratio(f, b) >= 4.5) return;
    const goDark = lum(b) > 0.4;
    let c = rgb(f);
    for (let i = 0; i < 60 && ratio(toHex(c), b) < 4.5; i++) c = c.map((v) => (goDark ? v * 0.93 : v + (255 - v) * 0.07));
    $("fg-hex").value = toHex(c).toUpperCase(); update();
  });
  update();
})();
