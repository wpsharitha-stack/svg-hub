// Customize panel on the design page: recolor, background, palettes and PNG / JPG / SVG download.
// Everything happens in the visitor's browser; the stored file is never changed.
(function () {
  const box = document.getElementById("svg-editor");
  const img = document.getElementById("svg-preview");
  const prev = document.querySelector(".detail .preview");
  if (!box || !img || !prev || !window.DOMParser) return;
  const $ = (id) => document.getElementById(id);
  const SKIP = /^(none|transparent|currentcolor|inherit|initial|unset|context-fill|context-stroke)$/i;
  const PROPS = ["fill", "stroke", "stop-color", "flood-color", "lighting-color"];
  const SHAPES = "path,rect,circle,ellipse,polygon,polyline,text,line";
  const MAX = 12;
  const ctx = document.createElement("canvas").getContext("2d");
  let NAME = box.dataset.name || "design";

  function toHex(v) {
    v = (v || "").trim();
    if (!v || SKIP.test(v) || /^url\(/i.test(v) || /var\(/i.test(v)) return null;
    ctx.fillStyle = "#010203";
    ctx.fillStyle = v;
    const r = ctx.fillStyle;
    if (r === "#010203" && v.toLowerCase().replace(/\s/g, "") !== "#010203" && v.toLowerCase() !== "rgb(1,2,3)") return null;
    if (r[0] === "#") return r.toLowerCase();
    const m = r.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
    return m ? "#" + [m[1], m[2], m[3]].map((x) => (+x).toString(16).padStart(2, "0")).join("") : null;
  }
  const lum = (h) => { const n = parseInt(h.slice(1), 16); return 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255); };

  let doc, entries = [], text0 = "", bg = "#ffffff", fmt = "svg";
  const urls = [];

  function add(map, hex, setter) {
    if (!map.has(hex)) map.set(hex, { hex, now: hex, setters: [] });
    map.get(hex).setters.push(setter);
  }

  function scan(svgText) {
    doc = new DOMParser().parseFromString(svgText, "image/svg+xml");
    const root = doc.documentElement;
    if (!root || root.nodeName.toLowerCase() !== "svg" || doc.querySelector("parsererror")) return [];
    const map = new Map();
    const all = [root].concat(Array.from(root.querySelectorAll("*")));
    all.forEach((el) => {
      PROPS.forEach((p) => {
        const v = el.getAttribute(p);
        const hex = v && toHex(v);
        if (hex) add(map, hex, (c) => el.setAttribute(p, c));
      });
      const st = el.getAttribute("style");
      if (st) {
        const re = new RegExp("(^|;|\\s)(" + PROPS.join("|") + ")\\s*:\\s*([^;]+)", "gi");
        let m;
        while ((m = re.exec(st))) {
          const hex = toHex(m[3]);
          if (hex) {
            const prop = m[2].toLowerCase();
            add(map, hex, (c) => {
              const cur = el.getAttribute("style") || "";
              el.setAttribute("style", cur.replace(new RegExp("((?:^|;|\\s)" + prop + "\\s*:\\s*)([^;]+)", "i"), "$1" + c));
            });
          }
        }
      }
      if (el.nodeName.toLowerCase() === "style") {
        const re = new RegExp("(" + PROPS.join("|") + ")\\s*:\\s*([^;}]+)", "gi");
        const seen = new Map();
        let m;
        while ((m = re.exec(el.textContent))) { const hex = toHex(m[2]); if (hex) seen.set(m[2].trim(), hex); }
        seen.forEach((hex, raw) =>
          add(map, hex, (c) => {
            const esc = raw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
            el.textContent = el.textContent.replace(new RegExp("((?:" + PROPS.join("|") + ")\\s*:\\s*)" + esc, "gi"), "$1" + c);
            raw = c;
          })
        );
      }
    });
    const bare = Array.from(root.querySelectorAll(SHAPES)).filter(
      (el) => !el.closest("defs,clipPath,mask,symbol") && !el.hasAttribute("fill") && !/fill\s*:/.test(el.getAttribute("style") || "") && !el.closest("[fill]") && !el.getAttribute("class") && root.getAttribute("fill") == null
    );
    bare.forEach((el) => add(map, "#000000", (c) => el.setAttribute("fill", c)));
    return Array.from(map.values()).slice(0, MAX);
  }

  const serialize = () => new XMLSerializer().serializeToString(doc.documentElement);

  function refresh() {
    const u = URL.createObjectURL(new Blob([serialize()], { type: "image/svg+xml" }));
    urls.push(u);
    img.src = u;
    while (urls.length > 3) URL.revokeObjectURL(urls.shift());
    try { window.dispatchEvent(new CustomEvent("svgeditor:change", { detail: { svg: serialize() } })); } catch (e) {}
  }
  function setColor(e, hex) { e.setters.forEach((s) => s(hex)); e.now = hex; }

  function drawSwatches() {
    const wrap = $("ed-swatches");
    wrap.replaceChildren();
    entries.forEach((e) => {
      const lab = document.createElement("label");
      lab.className = "ed-sw"; lab.title = e.now;
      const sp = document.createElement("span"); sp.style.background = e.now;
      const inp = document.createElement("input");
      inp.type = "color"; inp.value = e.now; inp.setAttribute("aria-label", "Change color " + e.now);
      inp.addEventListener("input", () => { setColor(e, inp.value); sp.style.background = inp.value; lab.title = inp.value; refresh(); });
      lab.append(sp, inp); wrap.append(lab);
    });
    $("ed-colors-block").hidden = !entries.length;
  }

  // ---- palettes: map by light/dark rank so the design keeps its contrast ----
  // Few colours in the design -> spread the palette over the individual shapes so all 5 colours show up.
  function applyPalette(cols) {
    if (entries.length >= 4) {
      const order = entries.map((e, i) => [lum(e.hex), i]).sort((a, b) => a[0] - b[0]);
      const pc = cols.slice().sort((a, b) => lum(a) - lum(b));
      const n = order.length;
      order.forEach(([, idx], rank) => setColor(entries[idx], pc[Math.round((rank * (pc.length - 1)) / (n - 1))]));
    } else {
      const root = doc.documentElement;
      const shapes = Array.from(root.querySelectorAll(SHAPES)).filter((el) => !el.closest("defs,clipPath,mask,symbol,pattern"));
      let i = 0;
      shapes.forEach((el) => {
        const f = (el.getAttribute("fill") || "").trim().toLowerCase();
        const stF = /(^|;)\s*fill\s*:\s*none/i.test(el.getAttribute("style") || "");
        const strokeOnly = f === "none" || stF;
        const c = cols[i++ % cols.length];
        if (strokeOnly) { if (el.getAttribute("stroke") || /stroke\s*:/.test(el.getAttribute("style") || "")) el.style.setProperty("stroke", c); }
        else el.style.setProperty("fill", c);
      });
      entries = scan(serialize());
    }
    drawSwatches(); refresh();
  }
  const TOPICS = ["pastel", "vintage", "nature", "retro", "boho", "ocean", "sunset", "summer", "wedding", "autumn", "luxury", "spring", "minimalist", "cyberpunk"];
  async function loadPalettes() {
    const wrap = $("ed-pals");
    try {
      const q = TOPICS[Math.floor(Math.random() * TOPICS.length)];
      const r = await fetch("/api/palettes?limit=12&q=" + q);
      const { items } = await r.json();
      wrap.replaceChildren();
      items.forEach((p) => {
        const b = document.createElement("button");
        b.type = "button"; b.title = p.name;
        p.colors.forEach((c) => { const i = document.createElement("i"); i.style.background = c; b.append(i); });
        b.addEventListener("click", () => { if (entries.length) applyPalette(p.colors.map((c) => c.toLowerCase())); });
        wrap.append(b);
      });
    } catch (e) { $("ed-pal-block").hidden = true; }
  }
  $("ed-more").addEventListener("click", loadPalettes);

  // ---- background ----
  const bgWrap = $("bg-sw");
  const BGS = ["#ffffff", "#f3f1ea", "#111111", "#5BA084", "#ffd166", "#ef476f", "#118ab2", "#cdb4db"];
  function setBg(c) {
    bg = c;
    prev.classList.toggle("checker", c === "none");
    prev.style.background = c === "none" ? "" : c;
    bgWrap.querySelectorAll("button").forEach((b) => b.classList.toggle("on", b.dataset.c.toLowerCase() === c.toLowerCase()));
  }
  [["none", "none"]].concat(BGS.map((c) => [c, ""])).forEach(([c, cls]) => {
    const b = document.createElement("button");
    b.type = "button"; b.dataset.c = c; if (cls) b.className = cls; else b.style.background = c;
    b.setAttribute("aria-label", c === "none" ? "Transparent background" : "Background " + c);
    b.title = c === "none" ? "Transparent" : c;
    b.addEventListener("click", () => setBg(c));
    bgWrap.append(b);
  });
  (function () {
    const l = document.createElement("label"); l.className = "custom"; l.title = "Custom color";
    const i = document.createElement("input"); i.type = "color"; i.value = "#ffffff"; i.setAttribute("aria-label", "Custom background color");
    i.addEventListener("input", () => setBg(i.value));
    l.append(i); bgWrap.append(l);
  })();

  // ---- download ----
  box.querySelectorAll(".ed-fmt button").forEach((b) =>
    b.addEventListener("click", () => {
      fmt = b.dataset.f;
      box.querySelectorAll(".ed-fmt button").forEach((x) => x.classList.toggle("on", x === b));
      $("ed-size").disabled = fmt === "svg";
      const chk = $("ed-incbg");
      if (fmt === "jpg") { chk.checked = true; chk.disabled = true; } else { chk.disabled = false; }
    })
  );
  $("ed-size").disabled = true;
  function save(blob, filename) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = filename;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 3000);
    if (box.dataset.id) { try { fetch("/api/download/" + box.dataset.id, { method: "POST" }); } catch (e) {} }
    if (window.svghubCoffee) window.svghubCoffee.bump("svg");
  }
  function dims() {
    const r = doc.documentElement, vb = (r.getAttribute("viewBox") || "").split(/[\s,]+/).map(Number);
    const w = parseFloat(r.getAttribute("width")) || vb[2] || 512, h = parseFloat(r.getAttribute("height")) || vb[3] || 512;
    return [w, h, vb.length === 4 && vb.every(isFinite) ? vb : [0, 0, w, h]];
  }
  const solid = () => (bg === "none" ? "#ffffff" : bg);
  $("ed-go").addEventListener("click", () => {
    if (!doc) { alert("Please wait a moment and try again."); return; }
    const withBg = $("ed-incbg").checked || fmt === "jpg";
    if (fmt === "svg") {
      let out = serialize();
      if (withBg && bg !== "none") {
        const [, , vb] = dims();
        const d2 = new DOMParser().parseFromString(out, "image/svg+xml"), root = d2.documentElement;
        const rect = d2.createElementNS("http://www.w3.org/2000/svg", "rect");
        rect.setAttribute("x", vb[0]); rect.setAttribute("y", vb[1]); rect.setAttribute("width", vb[2]); rect.setAttribute("height", vb[3]); rect.setAttribute("fill", bg);
        root.insertBefore(rect, root.firstChild);
        out = new XMLSerializer().serializeToString(root);
      }
      save(new Blob([out], { type: "image/svg+xml" }), NAME + ".svg");
      return;
    }
    const [w, h] = dims();
    const size = parseInt($("ed-size").value, 10) || 1024, k = size / Math.max(w, h);
    const im = new Image();
    im.onload = () => {
      const c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
      const g = c.getContext("2d");
      if (withBg || fmt === "jpg") { g.fillStyle = solid(); g.fillRect(0, 0, c.width, c.height); }
      g.drawImage(im, 0, 0, c.width, c.height);
      c.toBlob((b) => { if (b) save(b, NAME + "." + (fmt === "jpg" ? "jpg" : "png")); }, fmt === "jpg" ? "image/jpeg" : "image/png", 0.95);
    };
    im.onerror = () => alert("Could not create the image. Please try the SVG download.");
    im.src = URL.createObjectURL(new Blob([serialize()], { type: "image/svg+xml" }));
  });

  $("ed-reset").addEventListener("click", () => {
    entries = scan(text0); drawSwatches(); refresh(); setBg("#ffffff");
  });

  setBg("#ffffff");
  loadPalettes();
  // Used by the SVG Color Editor tool: load the visitor's own SVG text.
  window.svgEditorLoad = function (text, name) {
    const list = scan(text);
    if (!doc || !doc.documentElement || doc.documentElement.nodeName.toLowerCase() !== "svg" || doc.querySelector("parsererror")) return false;
    text0 = text; entries = list; NAME = name || "design";
    drawSwatches(); refresh(); setBg("#ffffff");
    return true;
  };
  if (box.dataset.src) {
    fetch(box.dataset.src).then((r) => (r.ok ? r.text() : Promise.reject())).then((t) => { text0 = t; entries = scan(t); drawSwatches(); }).catch(() => { $("ed-colors-block").hidden = true; });
  }
})();
