// SVG colour editor: everything runs in the visitor's browser, the stored file is never changed.
(function () {
  const box = document.getElementById("svg-editor");
  const img = document.getElementById("svg-preview");
  if (!box || !img || !window.DOMParser) return;

  const SKIP = /^(none|transparent|currentcolor|inherit|initial|unset|context-fill|context-stroke)$/i;
  const PROPS = ["fill", "stroke", "stop-color", "flood-color", "lighting-color"];
  const SHAPES = "path,rect,circle,ellipse,polygon,polyline,text,line";
  const MAX = 12;
  const ctx = document.createElement("canvas").getContext("2d");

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

  let doc, entries, original, text0;
  const urlToRevoke = [];

  function add(map, hex, setter) {
    if (!map.has(hex)) map.set(hex, { hex, now: hex, setters: [] });
    map.get(hex).setters.push(setter);
  }

  function scan(svgText) {
    doc = new DOMParser().parseFromString(svgText, "image/svg+xml");
    const root = doc.documentElement;
    if (!root || root.nodeName.toLowerCase() !== "svg" || doc.querySelector("parsererror")) return null;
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
        const css = el.textContent;
        const re = new RegExp("(" + PROPS.join("|") + ")\\s*:\\s*([^;}]+)", "gi");
        const seen = new Map();
        let m;
        while ((m = re.exec(css))) {
          const hex = toHex(m[2]);
          if (hex) seen.set(m[2].trim(), hex);
        }
        seen.forEach((hex, raw) =>
          add(map, hex, (c) => {
            const esc = raw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
            el.textContent = el.textContent.replace(new RegExp("((?:" + PROPS.join("|") + ")\\s*:\\s*)" + esc, "gi"), "$1" + c);
            raw = c;
          })
        );
      }
    });
    // shapes that get the default black fill
    const bare = Array.from(root.querySelectorAll(SHAPES)).filter(
      (el) => !el.closest("defs,clipPath,mask,symbol") && !el.hasAttribute("fill") && !/fill\s*:/.test(el.getAttribute("style") || "") && !el.closest("[fill]") && !el.getAttribute("class") && root.getAttribute("fill") == null
    );
    if (bare.length) bare.forEach((el) => add(map, "#000000", (c) => el.setAttribute("fill", c)));
    const list = Array.from(map.values());
    return list.length ? list : null;
  }

  function serialize() { return new XMLSerializer().serializeToString(doc.documentElement); }

  function refresh() {
    const blob = new Blob([serialize()], { type: "image/svg+xml" });
    const u = URL.createObjectURL(blob);
    urlToRevoke.push(u);
    img.src = u;
    while (urlToRevoke.length > 3) URL.revokeObjectURL(urlToRevoke.shift());
  }

  function setColor(e, hex) {
    e.setters.forEach((s) => s(hex));
    e.now = hex;
  }

  const swWrap = document.getElementById("ed-swatches");
  function draw() {
    swWrap.replaceChildren();
    entries.forEach((e) => {
      const lab = document.createElement("label");
      lab.className = "ed-sw";
      lab.title = e.now;
      const sp = document.createElement("span");
      sp.style.background = e.now;
      const inp = document.createElement("input");
      inp.type = "color";
      inp.value = e.now;
      inp.setAttribute("aria-label", "Change color " + e.now);
      inp.addEventListener("input", () => { setColor(e, inp.value); sp.style.background = inp.value; lab.title = inp.value; refresh(); });
      lab.append(sp, inp);
      swWrap.append(lab);
    });
  }

  function applyColors(cols) {
    entries.forEach((e, i) => setColor(e, cols[i % cols.length]));
    draw(); refresh();
  }

  function bumpCoffee() { if (window.svghubCoffee) window.svghubCoffee.bump("svg"); }
  function save(blob, name) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  const name = box.dataset.name || "design";

  document.getElementById("ed-reset").addEventListener("click", () => {
    const list = scan(text0);
    entries = list.slice(0, MAX); original = entries.map((e) => e.hex); draw(); refresh();
  });
  document.getElementById("ed-shuffle").addEventListener("click", () => {
    const cols = entries.map((e) => e.now);
    for (let i = cols.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [cols[i], cols[j]] = [cols[j], cols[i]]; }
    entries.forEach((e, i) => setColor(e, cols[i]));
    draw(); refresh();
  });
  const palBox = document.getElementById("ed-pal");
  document.getElementById("ed-palette").addEventListener("click", async () => {
    if (!palBox.hidden) { palBox.hidden = true; return; }
    palBox.hidden = false;
    if (palBox.childElementCount) return;
    try {
      const r = await fetch("/api/palettes?limit=24&q=" + encodeURIComponent(["pastel", "vintage", "nature", "retro", "neon", "boho"][Math.floor(Math.random() * 6)]));
      const { items } = await r.json();
      items.forEach((p) => {
        const b = document.createElement("button");
        b.type = "button"; b.title = p.name;
        p.colors.forEach((c) => { const i = document.createElement("i"); i.style.background = "#" + c.replace("#", ""); b.append(i); });
        b.addEventListener("click", () => applyColors(p.colors.map((c) => "#" + c.replace("#", "").toLowerCase())));
        palBox.append(b);
      });
    } catch (e) { palBox.hidden = true; }
  });
  document.getElementById("ed-svg").addEventListener("click", () => {
    save(new Blob([serialize()], { type: "image/svg+xml" }), name + "-edited.svg");
    bumpCoffee();
  });
  document.getElementById("ed-png").addEventListener("click", () => {
    const vb = (doc.documentElement.getAttribute("viewBox") || "").split(/[\s,]+/).map(Number);
    let w = parseFloat(doc.documentElement.getAttribute("width")) || vb[2] || 512;
    let h = parseFloat(doc.documentElement.getAttribute("height")) || vb[3] || 512;
    const scale = 1000 / Math.max(w, h);
    const im = new Image();
    im.onload = () => {
      const c = document.createElement("canvas");
      c.width = Math.round(w * scale); c.height = Math.round(h * scale);
      c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
      c.toBlob((b) => { if (b) { save(b, name + "-edited.png"); bumpCoffee(); } }, "image/png");
    };
    im.src = img.src;
  });

  fetch(box.dataset.src)
    .then((r) => (r.ok ? r.text() : Promise.reject()))
    .then((t) => {
      text0 = t;
      const list = scan(t);
      if (!list) return;
      entries = list.slice(0, MAX);
      original = entries.map((e) => e.hex);
      draw();
      box.hidden = false;
    })
    .catch(() => {});
})();
