(function () {
  const h = window.svghub;
  const $ = (id) => document.getElementById(id);
  const DEFAULT = ["#264653", "#2A9D8F", "#E9C46A", "#F4A261", "#E76F51"];
  let colors = DEFAULT.slice();
  let shuffleN = 0;
  let tab = "logo";

  // ---------- colour maths ----------
  const hexOk = (v) => /^#[0-9a-fA-F]{6}$/.test(v);
  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const toHex = (a) => "#" + a.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("").toUpperCase();
  const lum = (hex) => {
    const c = rgb(hex).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  const sat = (hex) => {
    const [r, g, b] = rgb(hex).map((v) => v / 255);
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    const l = (mx + mn) / 2;
    return mx === mn ? 0 : (mx - mn) / (1 - Math.abs(2 * l - 1));
  };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return toHex(x.map((v, i) => v + (y[i] - v) * t)); };
  const bestOn = (bg) => (ratio("#111111", bg) >= ratio("#FFFFFF", bg) ? "#111111" : "#FFFFFF");
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // ---------- roles ----------
  function roles() {
    const dark = $("cp-dark").checked;
    const sorted = colors.slice().sort((a, b) => lum(a) - lum(b));
    const darkest = sorted[0], lightest = sorted[sorted.length - 1];
    // The extreme color becomes the background only when it is light/dark enough;
    // otherwise a softened version is used and the color stays available as a brand color.
    let bg, ink, pool;
    if (!dark) {
      ink = darkest;
      if (lum(lightest) >= 0.7) { bg = lightest; pool = sorted.slice(1, -1); }
      else { bg = mix(lightest, "#FFFFFF", 0.88); pool = sorted.slice(1); }
    } else {
      ink = lightest;
      if (lum(darkest) <= 0.06) { bg = darkest; pool = sorted.slice(1, -1); }
      else { bg = mix(darkest, "#000000", 0.6); pool = sorted.slice(0, -1); }
    }
    if (ratio(ink, bg) < 4.5) ink = bestOn(bg);
    let mids = pool.slice().sort((a, b) => sat(b) - sat(a));
    const k = shuffleN % mids.length;
    mids = mids.slice(k).concat(mids.slice(0, k));
    // keep the primary readable against the background when possible
    const ok = mids.findIndex((c) => ratio(c, bg) >= 3);
    if (ok > 0) { const t = mids[0]; mids[0] = mids[ok]; mids[ok] = t; }
    const primary = mids[0], secondary = mids[1] || mids[0], accent = mids[2] || mids[1] || mids[0];
    const alt = dark ? lightest : darkest;
    return {
      bg, ink, primary, secondary, accent,
      surface: mix(bg, ink, 0.07),
      muted: mix(ink, bg, 0.38),
      onPrimary: bestOn(primary), onSecondary: bestOn(secondary), onAccent: bestOn(accent),
      alt,
    };
  }

  function applyVars(r) {
    const s = $("cp-stage");
    const map = { bg: r.bg, ink: r.ink, primary: r.primary, secondary: r.secondary, accent: r.accent, surface: r.surface, muted: r.muted, "on-primary": r.onPrimary, "on-secondary": r.onSecondary, "on-accent": r.onAccent, alt: r.alt, "on-alt": bestOn(r.alt) };
    Object.entries(map).forEach(([k, v]) => s.style.setProperty("--p-" + k, v));
  }

  // ---------- reusable pieces ----------
  const emblem = (size = 56) =>
    `<svg width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true"><circle cx="25" cy="34" r="18" style="fill:var(--p-primary)"/><circle cx="40" cy="34" r="18" style="fill:var(--p-secondary);opacity:.92"/><circle cx="32" cy="13" r="6.5" style="fill:var(--p-accent)"/></svg>`;
  const emblemMono = (size, color) =>
    `<svg width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true"><circle cx="25" cy="34" r="18" fill="${color}"/><circle cx="40" cy="34" r="18" fill="${color}" opacity=".7"/><circle cx="32" cy="13" r="6.5" fill="${color}"/></svg>`;
  const brand = () => esc($("cp-brand").value.trim() || "Brand");

  // ---------- views ----------
  const views = {
    logo() {
      const b = brand();
      return `<div class="pv-grid pv-logo">
  <div class="pv-tile" style="background:var(--p-bg);color:var(--p-ink)"><div class="pv-lockup">${emblem(64)}<b>${b}</b></div><small>Main logo</small></div>
  <div class="pv-tile" style="background:var(--p-primary);color:var(--p-on-primary)"><div class="pv-lockup">${emblemMono(64, "currentColor")}<b>${b}</b></div><small>On primary</small></div>
  <div class="pv-tile" style="background:var(--p-alt);color:var(--p-on-alt)"><div class="pv-lockup">${emblem(64)}<b>${b}</b></div><small>On ${$("cp-dark").checked ? "light" : "dark"} background</small></div>
  <div class="pv-tile" style="background:var(--p-surface);color:var(--p-ink)"><div class="pv-lockup col">${emblem(72)}<b>${b}</b><span style="color:var(--p-muted)">Studio</span></div><small>Stacked</small></div>
  <div class="pv-tile" style="background:var(--p-secondary);color:var(--p-on-secondary)"><div class="pv-lockup">${emblemMono(64, "currentColor")}<b>${b}</b></div><small>On secondary</small></div>
  <div class="pv-tile" style="background:var(--p-accent);color:var(--p-on-accent)"><div class="pv-lockup">${emblemMono(64, "currentColor")}<b>${b}</b></div><small>On accent</small></div>
  <div class="pv-tile pv-icons" style="background:var(--p-bg)">
    <span class="pv-appicon" style="background:var(--p-primary)">${emblemMono(40, "var(--p-on-primary)")}</span>
    <span class="pv-appicon" style="background:var(--p-ink)">${emblem(40)}</span>
    <span class="pv-appicon round" style="background:var(--p-accent)">${emblemMono(36, "var(--p-on-accent)")}</span>
    <small>App icons &amp; avatar</small></div>
</div>`;
    },

    web() {
      const b = brand();
      const bars = [46, 70, 38, 86, 62, 92, 54].map((v, i) => `<i style="height:${v}%;background:var(--p-${["primary", "secondary", "accent"][i % 3]})"></i>`).join("");
      const rows = [["Spring launch", "Active", "primary"], ["Brand refresh", "Review", "accent"], ["Mobile update", "Draft", "secondary"]]
        .map((r) => `<div class="pw-row"><span>${r[0]}</span><em style="background:var(--p-${r[2]});color:var(--p-on-${r[2]})">${r[1]}</em></div>`).join("");
      return `<div class="pv-browser"><div class="pv-chrome"><i></i><i></i><i></i><span>app.${esc(b.toLowerCase().replace(/[^a-z0-9]/g, ""))}.com</span></div>
<div class="pw-app" style="background:var(--p-bg);color:var(--p-ink)">
  <aside style="background:var(--p-primary);color:var(--p-on-primary)">
    <div class="pw-brand">${emblemMono(26, "currentColor")}<b>${b}</b></div>
    <a class="on">Dashboard</a><a>Projects</a><a>Team</a><a>Billing</a>
  </aside>
  <section>
    <header><h3>Welcome back</h3><button type="button" style="background:var(--p-accent);color:var(--p-on-accent)">+ New project</button></header>
    <div class="pw-stats">
      <div style="background:var(--p-surface)"><small style="color:var(--p-muted)">Revenue</small><b>$24.8k</b><span style="color:var(--p-primary)">▲ 12%</span></div>
      <div style="background:var(--p-surface)"><small style="color:var(--p-muted)">Users</small><b>8,430</b><span style="color:var(--p-secondary)">▲ 5%</span></div>
      <div style="background:var(--p-surface)"><small style="color:var(--p-muted)">Orders</small><b>312</b><span style="color:var(--p-accent)">▲ 9%</span></div>
    </div>
    <div class="pw-cols">
      <div class="pw-chart" style="background:var(--p-surface)"><small style="color:var(--p-muted)">Weekly activity</small><div class="pw-bars">${bars}</div></div>
      <div class="pw-list" style="background:var(--p-surface)"><small style="color:var(--p-muted)">Projects</small>${rows}
        <button type="button" style="background:var(--p-primary);color:var(--p-on-primary)">View all</button></div>
    </div>
  </section>
</div></div>`;
    },

    mobile() {
      const b = brand();
      const items = [["Morning plan", "primary"], ["Design review", "secondary"], ["Team lunch", "accent"]]
        .map((i) => `<div class="pm-item" style="background:var(--p-surface)"><span style="background:var(--p-${i[1]});color:var(--p-on-${i[1]})">${esc(i[0][0])}</span><div><b>${i[0]}</b><small style="color:var(--p-muted)">Today · 3 tasks</small></div></div>`).join("");
      return `<div class="pv-phones">
  <div class="pv-phone" style="background:var(--p-bg);color:var(--p-ink)">
    <div class="pm-top"><span>9:41</span><span>●●●</span></div>
    <div class="pm-head"><small style="color:var(--p-muted)">Good morning</small><h4>${b}</h4></div>
    <div class="pm-hero" style="background:linear-gradient(135deg,var(--p-primary),var(--p-secondary));color:var(--p-on-primary)"><small>Today's goal</small><b>72%</b><div class="pm-bar"><i style="width:72%;background:var(--p-accent)"></i></div></div>
    ${items}
    <nav class="pm-tabs" style="background:var(--p-surface)"><i style="background:var(--p-primary)"></i><i></i><i></i><i></i></nav>
  </div>
  <div class="pv-phone" style="background:var(--p-bg);color:var(--p-ink)">
    <div class="pm-top"><span>9:41</span><span>●●●</span></div>
    <div class="pm-login">${emblem(64)}<h4>Sign in to ${b}</h4>
      <div class="pm-input" style="background:var(--p-surface);color:var(--p-muted)">Email address</div>
      <div class="pm-input" style="background:var(--p-surface);color:var(--p-muted)">Password</div>
      <div class="pm-btn" style="background:var(--p-primary);color:var(--p-on-primary)">Sign in</div>
      <div class="pm-btn ghost" style="border-color:var(--p-secondary);color:var(--p-secondary)">Create account</div>
      <small style="color:var(--p-accent)"><b>Forgot password?</b></small>
    </div>
  </div>
  <div class="pv-phone" style="background:var(--p-ink);color:var(--p-bg)">
    <div class="pm-top"><span>9:41</span><span>●●●</span></div>
    <div class="pm-head"><small style="opacity:.7">Premium</small><h4>Go further with ${b}</h4></div>
    <div class="pm-plan" style="background:var(--p-accent);color:var(--p-on-accent)"><b>Pro</b><span>$4.99 / month</span></div>
    <div class="pm-plan" style="background:var(--p-secondary);color:var(--p-on-secondary)"><b>Team</b><span>$9.99 / month</span></div>
    <div class="pm-btn" style="background:var(--p-primary);color:var(--p-on-primary);margin-top:auto">Start free trial</div>
  </div>
</div>`;
    },

    brand() {
      const b = brand();
      const R = roles();
      const swatches = [["Background", R.bg], ["Text", R.ink], ["Primary", R.primary], ["Secondary", R.secondary], ["Accent", R.accent]]
        .map((s) => `<div class="pb-sw" style="background:${s[1]};color:${bestOn(s[1])}"><b>${s[0]}</b><span>${s[1]}</span></div>`).join("");
      return `<div class="pv-grid pv-brand">
  <div class="pb-card" style="background:var(--p-primary);color:var(--p-on-primary)"><div class="pv-lockup">${emblemMono(44, "currentColor")}<b>${b}</b></div><small>Business card · front</small></div>
  <div class="pb-card" style="background:var(--p-bg);color:var(--p-ink);border:1px solid var(--p-surface)"><div><b>Alex Morgan</b><span style="color:var(--p-primary)">Creative Director</span></div><small>hello@${esc(b.toLowerCase().replace(/[^a-z0-9]/g, ""))}.com<br>+1 555 010 2030</small></div>
  <div class="pb-letter" style="background:#fff;color:#222"><div class="pb-lh" style="border-bottom:3px solid var(--p-primary)">${emblem(30)}<b style="color:var(--p-ink)">${b}</b></div><i></i><i></i><i></i><i class="s"></i><div class="pb-foot" style="background:var(--p-accent)"></div></div>
  <div class="pb-pack" style="background:var(--p-surface)"><div class="pb-box" style="background:var(--p-secondary);color:var(--p-on-secondary)">${emblemMono(46, "currentColor")}<b>${b}</b><small>Packaging</small></div>
    <div class="pb-tag" style="background:var(--p-accent);color:var(--p-on-accent)">New</div></div>
  <div class="pb-social" style="background:var(--p-ink);color:var(--p-bg)"><span class="pv-appicon round" style="background:var(--p-primary)">${emblemMono(34, "var(--p-on-primary)")}</span><div><b>${b}</b><small>@${esc(b.toLowerCase().replace(/[^a-z0-9]/g, ""))}</small></div><em style="background:var(--p-accent);color:var(--p-on-accent)">Follow</em></div>
  <div class="pb-swatches">${swatches}</div>
</div>`;
    },

    illustration() {
      return `<div class="pv-illus"><svg viewBox="0 0 800 460" role="img" aria-label="Landscape illustration using the palette" preserveAspectRatio="xMidYMid slice">
  <rect width="800" height="460" style="fill:var(--p-bg)"/>
  <circle cx="610" cy="120" r="64" style="fill:var(--p-accent)"/>
  <circle cx="610" cy="120" r="92" style="fill:var(--p-accent);opacity:.18"/>
  <g style="fill:var(--p-surface)"><ellipse cx="170" cy="100" rx="70" ry="22"/><ellipse cx="215" cy="86" rx="46" ry="20"/><ellipse cx="330" cy="150" rx="58" ry="18"/></g>
  <path d="M0 330 Q120 210 260 290 T520 270 T800 300 V460 H0Z" style="fill:var(--p-secondary)"/>
  <path d="M0 380 Q160 290 330 360 T640 350 T800 370 V460 H0Z" style="fill:var(--p-primary)"/>
  <rect x="120" y="318" width="120" height="86" rx="6" style="fill:var(--p-bg)"/>
  <path d="M104 322 L180 262 L256 322Z" style="fill:var(--p-ink)"/>
  <rect x="164" y="354" width="32" height="50" rx="4" style="fill:var(--p-accent)"/>
  <rect x="132" y="336" width="22" height="22" rx="3" style="fill:var(--p-secondary)"/>
  <g><rect x="470" y="318" width="12" height="60" style="fill:var(--p-ink)"/><circle cx="476" cy="300" r="42" style="fill:var(--p-ink)"/><circle cx="476" cy="300" r="42" style="fill:var(--p-secondary);opacity:.55"/></g>
  <g><rect x="560" y="338" width="10" height="46" style="fill:var(--p-ink)"/><circle cx="565" cy="326" r="30" style="fill:var(--p-accent)"/></g>
  <g><rect x="660" y="322" width="12" height="62" style="fill:var(--p-ink)"/><circle cx="666" cy="304" r="38" style="fill:var(--p-secondary)"/></g>
  <path d="M0 420 Q200 390 400 420 T800 410 V460 H0Z" style="fill:var(--p-ink)"/>
</svg></div>`;
    },

    texts() {
      const R = roles();
      const b = brand();
      const sample = [["ink", "Text"], ["primary", "Primary"], ["secondary", "Secondary"], ["accent", "Accent"]];
      const tiles = sample.map(([k, label]) => {
        const col = R[k];
        const r = ratio(col, R.bg);
        return `<div class="pt-aa" style="background:var(--p-bg)"><b style="color:${col}">Aa</b><span style="color:${col}">${label}</span><small style="color:var(--p-muted)">${r.toFixed(1)}:1 ${r >= 4.5 ? "✓ AA" : r >= 3 ? "large text only" : "✗ low"}</small></div>`;
      }).join("");
      return `<div class="pv-texts">
  <article class="pt-article" style="background:var(--p-bg);color:var(--p-ink)">
    <small style="color:var(--p-primary);letter-spacing:.12em;text-transform:uppercase;font-weight:700">Design journal</small>
    <h3>Color sets the mood before a single word is read</h3>
    <p class="pt-sub" style="color:var(--p-secondary)">How ${b} chose a palette that feels calm, clear and a little bit bold.</p>
    <p>Good typography needs good contrast. Body text should be comfortable to read for long stretches, while headlines can use a more expressive color. <a style="color:var(--p-accent);font-weight:600">Read the full story →</a></p>
    <blockquote style="border-left:4px solid var(--p-accent);color:var(--p-muted)">“Color is a power which directly influences the soul.”</blockquote>
    <div class="pt-btns"><span style="background:var(--p-primary);color:var(--p-on-primary)">Primary button</span><span style="background:var(--p-secondary);color:var(--p-on-secondary)">Secondary</span><span style="background:var(--p-accent);color:var(--p-on-accent)">Accent</span></div>
  </article>
  <div class="pt-blocks">
    <div style="background:var(--p-primary);color:var(--p-on-primary)"><b>Headline on primary</b><span>Supporting text on your primary color.</span></div>
    <div style="background:var(--p-secondary);color:var(--p-on-secondary)"><b>Headline on secondary</b><span>Supporting text on your secondary color.</span></div>
    <div style="background:var(--p-accent);color:var(--p-on-accent)"><b>Headline on accent</b><span>Supporting text on your accent color.</span></div>
    <div style="background:var(--p-alt);color:var(--p-on-alt)"><b>Headline on ${$("cp-dark").checked ? "light" : "dark"}</b><span>Supporting text on the opposite extreme.</span></div>
  </div>
  <div class="pt-tiles">${tiles}</div>
</div>`;
    },
  };

  // ---------- render ----------
  function renderRoles(r) {
    const tb = $("cp-roles").querySelector("tbody");
    tb.replaceChildren();
    const rows = [
      ["Background", r.bg, "Page and screen background", null],
      ["Text", r.ink, "Body text and headings", [r.ink, r.bg]],
      ["Primary", r.primary, "Main buttons and key shapes", [r.onPrimary, r.primary]],
      ["Secondary", r.secondary, "Supporting elements", [r.onSecondary, r.secondary]],
      ["Accent", r.accent, "Highlights and calls to action", [r.onAccent, r.accent]],
    ];
    rows.forEach(([name, col, use, pair]) => {
      const tr = document.createElement("tr");
      const sw = document.createElement("span");
      sw.style.cssText = "display:inline-block;width:18px;height:18px;border-radius:5px;vertical-align:middle;margin-right:8px;border:1px solid rgba(0,0,0,.2);background:" + col;
      const td2 = document.createElement("td");
      td2.append(sw, document.createTextNode(col));
      td2.className = "mono";
      let check = "—";
      if (pair) {
        const rt = ratio(pair[0], pair[1]);
        check = rt.toFixed(1) + ":1 " + (rt >= 7 ? "AAA ✓" : rt >= 4.5 ? "AA ✓" : rt >= 3 ? "large text only" : "fails");
      }
      [name, null, use, check].forEach((v, i) => {
        if (i === 1) { tr.append(td2); return; }
        const td = document.createElement("td");
        td.textContent = v;
        tr.append(td);
      });
      tb.append(tr);
    });
  }

  function render() {
    const r = roles();
    applyVars(r);
    $("cp-stage").innerHTML = views[tab]();
    renderRoles(r);
  }

  // ---------- colour inputs ----------
  function buildInputs() {
    const box = $("cp-colors");
    box.replaceChildren();
    colors.forEach((c, i) => {
      const wrap = document.createElement("div");
      wrap.className = "cp-color";
      const pick = document.createElement("input");
      pick.type = "color"; pick.value = c.toLowerCase();
      pick.setAttribute("aria-label", "Color " + (i + 1));
      const txt = document.createElement("input");
      txt.type = "text"; txt.value = c; txt.maxLength = 7; txt.className = "mono";
      txt.setAttribute("aria-label", "HEX code " + (i + 1));
      pick.addEventListener("input", () => { colors[i] = pick.value.toUpperCase(); txt.value = colors[i]; render(); });
      txt.addEventListener("input", () => {
        let v = txt.value.trim();
        if (v && v[0] !== "#") v = "#" + v;
        if (hexOk(v)) { colors[i] = v.toUpperCase(); pick.value = v.toLowerCase(); render(); }
      });
      wrap.append(pick, txt);
      box.append(wrap);
    });
  }

  function randomColors() {
    const base = Math.random() * 360;
    const mode = Math.floor(Math.random() * 3);
    const hs = [0, 1, 2, 3, 4].map((i) => base + (mode === 0 ? (i - 2) * 24 : mode === 1 ? (i % 2 ? 180 : 0) + i * 8 : (i % 3) * 120 + i * 6));
    const ls = [92, 78, 55, 42, 18];
    return hs.map((hh, i) => {
      const s = 0.45 + Math.random() * 0.4, l = ls[i] / 100;
      const a = s * Math.min(l, 1 - l);
      const f = (n) => { const k = (n + hh / 30) % 12; return l - a * Math.max(-1, Math.min(k - 3, Math.min(9 - k, 1))); };
      return toHex([f(0) * 255, f(8) * 255, f(4) * 255]);
    }).sort(() => Math.random() - 0.5);
  }

  // ---------- events ----------
  $("cp-tabs").addEventListener("click", (e) => {
    const b = e.target.closest("[data-tab]");
    if (!b) return;
    tab = b.dataset.tab;
    $("cp-tabs").querySelectorAll("[data-tab]").forEach((x) => x.setAttribute("aria-selected", x === b ? "true" : "false"));
    render();
  });
  $("cp-shuffle").addEventListener("click", () => { shuffleN++; render(); });
  $("cp-random").addEventListener("click", () => { colors = randomColors(); shuffleN = 0; buildInputs(); render(); });
  $("cp-dark").addEventListener("change", render);
  $("cp-brand").addEventListener("input", render);
  $("cp-copy").addEventListener("click", () => h.copyText(colors.join(", "), "HEX codes"));

  // ---------- palette library picker ----------
  let pickTimer;
  async function loadPicker(q) {
    const list = $("cp-pick-list");
    try {
      const res = await fetch("/api/palettes?limit=36&q=" + encodeURIComponent(q || ""));
      if (!res.ok) throw new Error("HTTP " + res.status);
      const { items } = await res.json();
      list.replaceChildren();
      if (!items.length) { const p = document.createElement("p"); p.className = "empty"; p.textContent = "No palettes found."; list.append(p); return; }
      items.forEach((it) => {
        const b = document.createElement("button");
        b.type = "button"; b.className = "pick-item";
        const strip = document.createElement("div"); strip.className = "strip";
        it.colors.forEach((c) => { const i = document.createElement("i"); i.style.background = c; strip.append(i); });
        const name = document.createElement("span"); name.textContent = it.name;
        b.append(strip, name);
        b.addEventListener("click", () => {
          colors = it.colors.slice(0, 5); shuffleN = 0; buildInputs(); render();
          h.toast("Loaded " + it.name);
          $("cp-stage").scrollIntoView({ behavior: "smooth", block: "start" });
        });
        list.append(b);
      });
    } catch (e) {
      list.replaceChildren();
      const p = document.createElement("p"); p.className = "empty"; p.textContent = "Could not load the palette library right now.";
      list.append(p);
    }
  }
  $("cp-pick-btn").addEventListener("click", () => {
    const panel = $("cp-pick");
    const open = panel.hidden;
    panel.hidden = !open;
    $("cp-pick-btn").setAttribute("aria-expanded", open ? "true" : "false");
    if (open && !$("cp-pick-list").children.length) loadPicker("");
  });
  $("cp-pick-q").addEventListener("input", () => { clearTimeout(pickTimer); pickTimer = setTimeout(() => loadPicker($("cp-pick-q").value), 250); });
  const chipBox = $("cp-pick-chips");
  ["pastel", "vintage", "retro", "neon", "earthy", "luxury", "boho", "dark", "forest", "sky"].forEach((t) => {
    const a = document.createElement("button");
    a.type = "button"; a.className = "chip"; a.textContent = t;
    a.addEventListener("click", () => { $("cp-pick-q").value = t; loadPicker(t); });
    chipBox.append(a);
  });

  // preload from ?c=aaaaaa-bbbbbb-...
  try {
    const c = new URLSearchParams(location.search).get("c");
    const list = c ? c.split("-").filter((x) => /^[0-9a-fA-F]{6}$/.test(x)).slice(0, 5) : [];
    if (list.length === 5) colors = list.map((x) => "#" + x.toUpperCase());
  } catch (e) {}
  buildInputs();
  render();
})();
