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

  // ---- advanced controls: flip / rotate / stroke / size (applied on a copy, the colour document stays untouched) ----
  const adv = { fx: 1, fy: 1, rot: 0, sw: 0, all: false, sc: "#222222", w: 0, h: 0, lock: true, max: 1024 };
  const NSV = "http://www.w3.org/2000/svg";
  const KEEP = /^(defs|style|title|desc|metadata|linearGradient|radialGradient|clipPath|mask|pattern|filter|symbol)$/i;
  function baseBox(root) {
    const vb = (root.getAttribute("viewBox") || "").split(/[\s,]+/).map(Number);
    if (vb.length === 4 && vb.every(isFinite) && vb[2] > 0 && vb[3] > 0) return vb;
    const w = parseFloat(root.getAttribute("width")) || 512, h = parseFloat(root.getAttribute("height")) || 512;
    return [0, 0, w, h];
  }
  function hasStroke(el) {
    for (let n = el; n && n.nodeType === 1; n = n.parentNode) {
      const st = n.getAttribute && (n.getAttribute("style") || "");
      const m = st.match(/(?:^|;)\s*stroke\s*:\s*([^;]+)/i);
      const v = m ? m[1].trim() : n.getAttribute && n.getAttribute("stroke");
      if (v != null && v !== "") return !/^none$/i.test(v);
    }
    return false;
  }
  function view(raster) {
    const root = doc.documentElement.cloneNode(true);
    const origW = parseFloat(root.getAttribute("width")), origH = parseFloat(root.getAttribute("height"));
    const [x, y, w, h] = baseBox(root);
    const cx = x + w / 2, cy = y + h / 2;
    // stroke
    if (adv.sw > 0) {
      const wd = adv.sw * (Math.max(w, h) / 512);
      root.querySelectorAll(SHAPES).forEach((el) => {
        if (el.closest("defs,clipPath,mask,symbol,pattern")) return;
        if (adv.all || hasStroke(el)) {
          if (adv.all && !hasStroke(el)) { el.style.setProperty("stroke", adv.sc); }
          el.style.setProperty("stroke-width", String(wd));
          el.style.setProperty("stroke-linejoin", "round");
          el.style.setProperty("stroke-linecap", "round");
        }
      });
    }
    // flip + rotate around the centre
    const rad = (adv.rot * Math.PI) / 180, c = Math.abs(Math.cos(rad)), sn = Math.abs(Math.sin(rad));
    let nw = w * c + h * sn, nh = w * sn + h * c;
    const turned = adv.fx !== 1 || adv.fy !== 1 || adv.rot % 360 !== 0;
    if (turned) {
      const g = doc.createElementNS(NSV, "g");
      g.setAttribute("transform", `translate(${cx} ${cy}) rotate(${adv.rot}) scale(${adv.fx} ${adv.fy}) translate(${-cx} ${-cy})`);
      Array.from(root.childNodes).forEach((n) => { if (!(n.nodeType === 1 && KEEP.test(n.localName)) && !(n.nodeType === 3 && !n.nodeValue.trim())) g.appendChild(n); });
      root.appendChild(g);
    } else { nw = w; nh = h; }
    root.setAttribute("viewBox", `${cx - nw / 2} ${cy - nh / 2} ${nw} ${nh}`);
    root.setAttribute("xmlns", NSV);
    // output size
    const ratio = nw / nh;
    let ow = adv.w, oh = adv.h;
    if (!(ow > 0 && oh > 0)) {
      if (!raster && origW > 0 && origH > 0) { const f = origW / w; ow = nw * f; oh = nh * f; }
      else { const m = raster ? adv.max : 512; ow = ratio >= 1 ? m : m * ratio; oh = ow / ratio; }
    }
    root.setAttribute("width", String(Math.round(ow))); root.setAttribute("height", String(Math.round(oh)));
    root.removeAttribute("x"); root.removeAttribute("y");
    return { root, ratio, w: Math.round(ow * 100) / 100, h: Math.round(oh * 100) / 100 };
  }
  const viewSvg = () => new XMLSerializer().serializeToString(view().root);

  function refresh() {
    if (!doc || !doc.documentElement) return;
    const out = viewSvg();
    const u = URL.createObjectURL(new Blob([out], { type: "image/svg+xml" }));
    urls.push(u);
    img.src = u;
    while (urls.length > 3) URL.revokeObjectURL(urls.shift());
    const ps = $("pv-size"); if (ps) { const vv = view(true); ps.textContent = Math.round(vv.w) + " × " + Math.round(vv.h) + " px"; }
    try { window.dispatchEvent(new CustomEvent("svgeditor:change", { detail: { svg: out } })); } catch (e) {}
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
      const chk = $("ed-incbg");
      if (fmt === "jpg") { chk.checked = true; chk.disabled = true; } else { chk.disabled = false; }
    })
  );
  function save(blob, filename) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = filename;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 3000);
    if (box.dataset.id) { try { fetch("/api/download/" + box.dataset.id, { method: "POST" }); } catch (e) {} }
    if (window.svghubCoffee) window.svghubCoffee.bump("svg");
  }
  const solid = () => (bg === "none" ? "#ffffff" : bg);
  $("ed-go").addEventListener("click", () => {
    if (!doc) { alert("Please wait a moment and try again."); return; }
    const withBg = $("ed-incbg").checked || fmt === "jpg";
    const V = view(fmt !== "svg"), root = V.root;
    const vb = root.getAttribute("viewBox").split(/\s+/).map(Number);
    if (fmt === "svg") {
      if (withBg && bg !== "none") {
        const rect = doc.createElementNS(NSV, "rect");
        rect.setAttribute("x", vb[0]); rect.setAttribute("y", vb[1]); rect.setAttribute("width", vb[2]); rect.setAttribute("height", vb[3]); rect.setAttribute("fill", bg);
        const first = Array.from(root.childNodes).find((n) => !(n.nodeType === 1 && KEEP.test(n.localName))) || null;
        root.insertBefore(rect, first);
      }
      save(new Blob([new XMLSerializer().serializeToString(root)], { type: "image/svg+xml" }), NAME + ".svg");
      return;
    }
    const W = Math.min(8000, Math.round(V.w)), H = Math.min(8000, Math.round(V.h));
    const im = new Image();
    im.onload = () => {
      const c = document.createElement("canvas");
      c.width = Math.max(1, W); c.height = Math.max(1, H);
      const g = c.getContext("2d");
      if (withBg || fmt === "jpg") { g.fillStyle = solid(); g.fillRect(0, 0, c.width, c.height); }
      g.drawImage(im, 0, 0, c.width, c.height);
      c.toBlob((b) => { if (b) save(b, NAME + "." + (fmt === "jpg" ? "jpg" : "png")); }, fmt === "jpg" ? "image/jpeg" : "image/png", 0.95);
    };
    im.onerror = () => alert("Could not create the image. Please try the SVG download.");
    im.src = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(root)], { type: "image/svg+xml" }));
  });

  // ---- build the advanced block (so the design page and the SVG Color Editor tool share it) ----
  function resetAdv() {
    Object.assign(adv, { fx: 1, fy: 1, rot: 0, sw: 0, all: false, w: 0, h: 0, lock: true });
    syncAdvUi();
  }
  let advUi = {};
  function syncAdvUi() {
    if (!advUi.rot) return;
    advUi.rot.value = adv.rot; advUi.rotN.value = adv.rot;
    advUi.sw.value = adv.sw; advUi.swN.textContent = adv.sw ? adv.sw : "Original";
    advUi.all.checked = adv.all; advUi.sc.value = adv.sc; advUi.scRow.hidden = !adv.all;
    advUi.fh.classList.toggle("on", adv.fx === -1); advUi.fv.classList.toggle("on", adv.fy === -1);
    advUi.lock.classList.toggle("on", adv.lock); advUi.lock.textContent = adv.lock ? "🔗" : "⛓️‍💥";
    if (!doc) return;
    const V = view(true); // effective size
    advUi.w.value = adv.w ? Math.round(adv.w) : ""; advUi.h.value = adv.h ? Math.round(adv.h) : "";
    advUi.w.placeholder = Math.round(V.w); advUi.h.placeholder = Math.round(V.h);
    const ps = $("pv-size"); if (ps) ps.textContent = Math.round(V.w) + " × " + Math.round(V.h) + " px";
  }
  function buildAdv() {
    const dl = box.querySelector(".ed-dl");
    if (!dl || $("ed-adv")) return;
    const wrap = document.createElement("div");
    wrap.id = "ed-adv";
    wrap.innerHTML = `
<div class="ed-block"><span class="ed-label">Flip &amp; rotate</span>
  <div class="ed-tools">
    <button type="button" class="ed-btn" id="adv-fh" title="Flip horizontally">⇆ Flip H</button>
    <button type="button" class="ed-btn" id="adv-fv" title="Flip vertically">⇅ Flip V</button>
    <button type="button" class="ed-btn" id="adv-l" title="Rotate 90° left">⟲ 90°</button>
    <button type="button" class="ed-btn" id="adv-r" title="Rotate 90° right">⟳ 90°</button>
  </div>
  <div class="ed-range"><input type="range" id="adv-rot" min="0" max="359" step="1" value="0" aria-label="Rotation angle"><span class="ed-num"><input type="number" id="adv-rotn" min="0" max="359" step="1" value="0" aria-label="Angle in degrees">°</span></div>
</div>
<div class="ed-block"><span class="ed-label">Stroke <small>(outline thickness)</small></span>
  <div class="ed-range"><input type="range" id="adv-sw" min="0" max="30" step="0.5" value="0" aria-label="Stroke width"><span class="ed-val" id="adv-swn">Original</span></div>
  <label class="ed-chk"><input type="checkbox" id="adv-all"> Add outline to every shape</label>
  <div class="ed-inline" id="adv-scrow" hidden><label for="adv-sc">Stroke colour</label><input type="color" id="adv-sc" value="#222222"></div>
</div>
<div class="ed-block"><span class="ed-label">Size <small>(width × height in px)</small></span>
  <div class="ed-size"><input type="number" id="adv-w" min="1" max="8000" aria-label="Width in pixels"><button type="button" class="ed-btn icon on" id="adv-lock" title="Keep proportions" aria-label="Keep proportions">🔗</button><input type="number" id="adv-h" min="1" max="8000" aria-label="Height in pixels"><button type="button" class="ed-link" id="adv-size-reset">Reset</button></div>
</div>`;
    dl.parentNode.insertBefore(wrap, dl);
    const g = (id) => $(id);
    advUi = { fh: g("adv-fh"), fv: g("adv-fv"), rot: g("adv-rot"), rotN: g("adv-rotn"), sw: g("adv-sw"), swN: g("adv-swn"), all: g("adv-all"), sc: g("adv-sc"), scRow: g("adv-scrow"), w: g("adv-w"), h: g("adv-h"), lock: g("adv-lock") };
    const go = () => { syncAdvUi(); refresh(); };
    const turn = (d) => { adv.rot = (((adv.rot + d) % 360) + 360) % 360; go(); };
    advUi.fh.addEventListener("click", () => { adv.fx *= -1; go(); });
    advUi.fv.addEventListener("click", () => { adv.fy *= -1; go(); });
    g("adv-l").addEventListener("click", () => turn(-90));
    g("adv-r").addEventListener("click", () => turn(90));
    advUi.rot.addEventListener("input", () => { adv.rot = +advUi.rot.value; go(); });
    advUi.rotN.addEventListener("change", () => { adv.rot = (((Math.round(+advUi.rotN.value) || 0) % 360) + 360) % 360; go(); });
    advUi.sw.addEventListener("input", () => { adv.sw = +advUi.sw.value; go(); });
    advUi.all.addEventListener("change", () => { adv.all = advUi.all.checked; if (adv.all && !adv.sw) adv.sw = 4; go(); });
    advUi.sc.addEventListener("input", () => { adv.sc = advUi.sc.value; go(); });
    advUi.lock.addEventListener("click", () => { adv.lock = !adv.lock; syncAdvUi(); });
    const sizeIn = (which) => () => {
      const v = Math.max(1, Math.min(8000, parseFloat(advUi[which].value) || 0));
      if (!v) { adv.w = adv.h = 0; go(); return; }
      if (!doc) return;
      const r = view(true).ratio;
      if (which === "w") { adv.w = v; adv.h = adv.lock ? v / r : (adv.h || v / r); }
      else { adv.h = v; adv.w = adv.lock ? v * r : (adv.w || v * r); }
      go();
    };
    advUi.w.addEventListener("change", sizeIn("w")); advUi.h.addEventListener("change", sizeIn("h"));
    g("adv-size-reset").addEventListener("click", () => { adv.w = adv.h = 0; go(); });
    syncAdvUi();
  }
  buildAdv();
  // sticky preview sits just under the (sticky) site header
  const hdr = document.querySelector("header.site");
  const setHdr = () => document.documentElement.style.setProperty("--hdr", (hdr ? hdr.offsetHeight : 60) + "px");
  setHdr(); addEventListener("resize", setHdr);
  // the quick size list sets a custom size by longest side
  $("ed-size").addEventListener("change", () => {
    if (!doc) return;
    const m = parseInt($("ed-size").value, 10) || 1024, r = view(true).ratio;
    adv.max = m;
    if (adv.w || adv.h) { adv.w = r >= 1 ? m : m * r; adv.h = adv.w / r; }
    syncAdvUi();
  });

  $("ed-reset").addEventListener("click", () => {
    entries = scan(text0); resetAdv(); drawSwatches(); refresh(); setBg("#ffffff");
  });

  setBg("#ffffff");
  loadPalettes();
  // Used by the SVG Color Editor tool: load the visitor's own SVG text.
  window.svgEditorLoad = function (text, name) {
    const list = scan(text);
    if (!doc || !doc.documentElement || doc.documentElement.nodeName.toLowerCase() !== "svg" || doc.querySelector("parsererror")) return false;
    text0 = text; entries = list; NAME = name || "design";
    resetAdv(); drawSwatches(); refresh(); setBg("#ffffff");
    return true;
  };
  if (box.dataset.src) {
    fetch(box.dataset.src).then((r) => (r.ok ? r.text() : Promise.reject())).then((t) => { text0 = t; entries = scan(t); drawSwatches(); syncAdvUi(); }).catch(() => { $("ed-colors-block").hidden = true; });
  }
})();
