
const swEl = document.getElementById("swatches");
const savedEl = document.getElementById("saved");
const modeEl = document.getElementById("mode");
const STORE = "svghub.palettes";

let colors = [];          // array of {h, s, l}
let locked = [false, false, false, false, false];

const rnd = (a, b) => Math.random() * (b - a) + a;

function hslToHex({ h, s, l }) {
  h = ((h % 360) + 360) % 360;
  s /= 100; l /= 100;
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  const to = (x) => Math.round(x * 255).toString(16).padStart(2, "0");
  return ("#" + to(f(0)) + to(f(8)) + to(f(4))).toUpperCase();
}

function textColor({ l }) { return l > 58 ? "#111111" : "#ffffff"; }

function makePalette(mode) {
  const base = rnd(0, 360);
  const out = [];
  for (let i = 0; i < 5; i++) {
    let h;
    if (mode === "analogous") h = base + (i - 2) * 22;
    else if (mode === "complementary") h = base + (i % 2 ? 180 : 0) + rnd(-12, 12);
    else if (mode === "triadic") h = base + (i % 3) * 120 + rnd(-10, 10);
    else if (mode === "mono") h = base;
    else h = rnd(0, 360);
    const s = mode === "mono" ? rnd(35, 70) : rnd(40, 85);
    const l = mode === "mono" ? 22 + i * 15 : rnd(30, 80);
    out.push({ h, s, l });
  }
  return out;
}

function generate() {
  const fresh = makePalette(modeEl.value);
  colors = colors.length ? colors.map((c, i) => (locked[i] ? c : fresh[i])) : fresh;
  render();
}

function render() {
  swEl.replaceChildren();
  colors.forEach((c, i) => {
    const hex = hslToHex(c);
    const b = document.createElement("button");
    b.className = "swatch" + (locked[i] ? " locked" : "");
    b.style.background = hex;
    b.style.color = textColor(c);
    const hx = document.createElement("span");
    hx.className = "hex";
    hx.textContent = hex;
    const lk = document.createElement("span");
    lk.className = "lock";
    lk.textContent = locked[i] ? "Locked" : "Click to lock";
    b.append(hx, lk);
    b.addEventListener("click", () => { locked[i] = !locked[i]; render(); });
    // copy on double-click
    b.addEventListener("dblclick", () => copy(hex));
    swEl.append(b);
  });
}

function copy(text) { window.svghub.copyText(text); if (window.svghubCoffee) window.svghubCoffee.bump("pal"); }
function toast(msg) { window.svghub.toast(msg); }

function readSaved() {
  try { return JSON.parse(localStorage.getItem(STORE) || "[]"); } catch { return []; }
}
function writeSaved(list) {
  try { localStorage.setItem(STORE, JSON.stringify(list)); } catch {}
}

function renderSaved() {
  savedEl.replaceChildren();
  const list = readSaved();
  if (!list.length) {
    const p = document.createElement("p");
    p.className = "empty";
    p.textContent = "Nothing saved yet.";
    savedEl.append(p);
    return;
  }
  list.forEach((p, idx) => {
    const m = document.createElement("div");
    m.className = "mini";
    m.title = "Click to load, right-click to delete";
    p.forEach((hex) => {
      const s = document.createElement("span");
      s.style.background = hex;
      m.append(s);
    });
    m.addEventListener("click", () => {
      colors = p.map(hexToHsl);
      locked = locked.map(() => false);
      render();
    });
    m.addEventListener("contextmenu", (e) => {
      e.preventDefault();
      const l = readSaved(); l.splice(idx, 1); writeSaved(l); renderSaved();
    });
    savedEl.append(m);
  });
}

function hexToHsl(hex) {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  let h = 0, s = 0;
  if (d) {
    s = d / (1 - Math.abs(2 * l - 1));
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
  }
  return { h, s: s * 100, l: l * 100 };
}

document.getElementById("gen").addEventListener("click", generate);
document.getElementById("copyAll").addEventListener("click", () => copy(colors.map(hslToHex).join(", ")));
document.getElementById("save").addEventListener("click", () => {
  const list = readSaved();
  list.unshift(colors.map(hslToHex));
  writeSaved(list.slice(0, 30));
  renderSaved();
  toast("Palette saved");
});
document.addEventListener("keydown", (e) => {
  if (e.code === "Space" && !/INPUT|SELECT|TEXTAREA|BUTTON/.test(document.activeElement.tagName)) {
    e.preventDefault();
    generate();
  }
});

(function preload() {
  try {
    const c = new URLSearchParams(location.search).get("c");
    const list = c ? c.split("-").filter((x) => /^[0-9a-fA-F]{6}$/.test(x)).slice(0, 5) : [];
    if (list.length === 5) { colors = list.map((x) => hexToHsl("#" + x)); render(); return; }
  } catch (e) {}
  generate();
})();
renderSaved();
