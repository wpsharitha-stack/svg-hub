(function () {
  const $ = (id) => document.getElementById(id);
  const { copyText, downloadBlob, loadImage, canvasBlob } = window.svghub;
  let type = "dots";
  const P = {
    dots: (s, t, c) => `<circle cx="${s / 2}" cy="${s / 2}" r="${t}" fill="${c}"/>`,
    grid: (s, t, c) => `<path d="M${s / 2} 0V${s}M0 ${s / 2}H${s}" stroke="${c}" stroke-width="${t}" fill="none"/>`,
    lines: (s, t, c) => `<path d="M0 ${s / 2}H${s}" stroke="${c}" stroke-width="${t}"/>`,
    vlines: (s, t, c) => `<path d="M${s / 2} 0V${s}" stroke="${c}" stroke-width="${t}"/>`,
    diagonal: (s, t, c) => `<path d="M0 ${s}L${s} 0M${-s / 2} ${s / 2}L${s / 2} ${-s / 2}M${s / 2} ${s * 1.5}L${s * 1.5} ${s / 2}" stroke="${c}" stroke-width="${t}"/>`,
    zigzag: (s, t, c) => `<path d="M0 ${s * 0.75}L${s / 2} ${s * 0.25}L${s} ${s * 0.75}" stroke="${c}" stroke-width="${t}" fill="none"/>`,
    waves: (s, t, c) => `<path d="M0 ${s / 2}Q${s / 4} 0 ${s / 2} ${s / 2}T${s} ${s / 2}" stroke="${c}" stroke-width="${t}" fill="none"/>`,
    checker: (s, t, c) => `<path d="M0 0H${s / 2}V${s / 2}H0zM${s / 2} ${s / 2}H${s}V${s}H${s / 2}z" fill="${c}"/>`,
    plus: (s, t, c) => { const a = s * 0.3; return `<path d="M${s / 2 - a / 2} ${s / 2}H${s / 2 + a / 2}M${s / 2} ${s / 2 - a / 2}V${s / 2 + a / 2}" stroke="${c}" stroke-width="${t}"/>`; },
    triangles: (s, t, c) => `<path d="M${s / 2} ${s * 0.2}L${s * 0.8} ${s * 0.8}H${s * 0.2}z" fill="${c}"/>`,
    rings: (s, t, c) => `<circle cx="${s / 2}" cy="${s / 2}" r="${s * 0.3}" stroke="${c}" stroke-width="${t}" fill="none"/>`,
    cross: (s, t, c) => `<path d="M${s * 0.25} ${s * 0.25}L${s * 0.75} ${s * 0.75}M${s * 0.75} ${s * 0.25}L${s * 0.25} ${s * 0.75}" stroke="${c}" stroke-width="${t}"/>`,
  };
  const NAMES = { dots: "Dots", grid: "Grid", lines: "Lines", vlines: "Vertical", diagonal: "Diagonal", zigzag: "Zigzag", waves: "Waves", checker: "Checker", plus: "Plus", triangles: "Triangles", rings: "Rings", cross: "Crosses" };
  const num = (id) => parseInt($(id).value, 10);

  function tile() {
    const s = num("size"), t = num("thick"), c = $("fg").value, o = num("op") / 100;
    const inner = P[type](s, type === "dots" ? t * 0.6 + 0.5 : t, c);
    return { s, c, o, svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}" viewBox="0 0 ${s} ${s}"><g opacity="${o}" stroke-linecap="round" stroke-linejoin="round">${inner}</g></svg>` };
  }
  const uri = (svg) => "data:image/svg+xml," + encodeURIComponent(svg).replace(/%20/g, " ").replace(/%3D/g, "=").replace(/%3A/g, ":").replace(/%2F/g, "/").replace(/"/g, "'");
  function pageSvg(w, h) {
    const t = tile();
    const inner = t.svg.replace(/^<svg[^>]*>/, "").replace(/<\/svg>$/, "");
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs><pattern id="p" width="${t.s}" height="${t.s}" patternUnits="userSpaceOnUse">${inner}</pattern></defs><rect width="100%" height="100%" fill="${$("bg").value}"/><rect width="100%" height="100%" fill="url(#p)"/></svg>`;
  }
  function update() {
    ["size", "thick"].forEach((k) => ($(k + "-v").textContent = $(k).value + "px"));
    $("op-v").textContent = $("op").value + "%";
    const t = tile();
    const css = `background-color: ${$("bg").value};\nbackground-image: url("${uri(t.svg)}");\nbackground-size: ${t.s}px ${t.s}px;`;
    $("code").value = css;
    $("prev").style.cssText = css.replace(/\n/g, " ");
    document.querySelectorAll("#types button").forEach((b) => b.setAttribute("aria-selected", b.dataset.t === type ? "true" : "false"));
  }
  const wrap = $("types");
  Object.keys(P).forEach((k) => {
    const b = document.createElement("button");
    b.type = "button"; b.dataset.t = k; b.textContent = NAMES[k];
    b.addEventListener("click", () => { type = k; update(); });
    wrap.append(b);
  });
  ["fg", "bg", "size", "thick", "op"].forEach((id) => $(id).addEventListener("input", update));
  $("copy").addEventListener("click", () => copyText($("code").value, "CSS"));
  $("rand").addEventListener("click", () => {
    const h = Math.floor(Math.random() * 360);
    const hsl = (h, s, l) => { const c = document.createElement("canvas").getContext("2d"); c.fillStyle = `hsl(${h},${s}%,${l}%)`; return c.fillStyle; };
    $("fg").value = hsl(h, 55, 42); $("bg").value = hsl((h + 20) % 360, 45, 93); update();
  });
  $("dl-svg").addEventListener("click", () => downloadBlob(new Blob([pageSvg(1600, 1000)], { type: "image/svg+xml" }), "pattern-" + type + ".svg"));
  $("dl-png").addEventListener("click", async () => {
    const im = await loadImage(URL.createObjectURL(new Blob([pageSvg(1600, 1000)], { type: "image/svg+xml" })));
    const c = document.createElement("canvas"); c.width = 1600; c.height = 1000;
    c.getContext("2d").drawImage(im, 0, 0);
    downloadBlob(await canvasBlob(c, "image/png"), "pattern-" + type + ".png");
  });
  update();
})();
