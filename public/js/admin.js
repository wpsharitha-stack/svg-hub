(function () {
  const $ = (id) => document.getElementById(id);
  const KEY = "svghub.adminpw";
  let password = "";
  try { password = sessionStorage.getItem(KEY) || ""; } catch (e) {}

  function show(el, text, kind) {
    el.hidden = !text;
    el.textContent = text || "";
    el.className = "msg" + (kind ? " " + kind : "");
  }

  async function api(path, opts = {}) {
    const headers = Object.assign({ "X-Admin-Password": password }, opts.headers || {});
    const res = await fetch(path, Object.assign({}, opts, { headers }));
    let data = {};
    try { data = await res.json(); } catch (e) {}
    if (!res.ok) throw Object.assign(new Error(data.error || "Request failed (" + res.status + ")"), { status: res.status });
    return data;
  }

  function el(tag, props = {}, ...kids) {
    const e = document.createElement(tag);
    Object.entries(props).forEach(([k, v]) => {
      if (k === "class") e.className = v;
      else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v);
    });
    kids.forEach((k) => e.append(k));
    return e;
  }
  let CATS = [];
  // category dropdown: the fixed list (from lib/config.js) plus the current value if it is an older name
  function catSelect(value) {
    const sel = el("select", {});
    sel.append(el("option", { value: "" }, "Choose category..."));
    const list = CATS.slice();
    if (value && !list.includes(value)) list.push(value);
    list.forEach((c) => sel.append(el("option", { value: c }, c)));
    sel.value = value || "";
    return sel;
  }
  const input = (value, attrs = {}) => { const i = el("input", Object.assign({ type: "text" }, attrs)); i.value = value || ""; return i; };

  // ---------- login ----------
  async function login() {
    show($("login-msg"), "");
    try {
      await api("/api/admin/list");
      try { sessionStorage.setItem(KEY, password); } catch (e) {}
      $("login").hidden = true;
      $("panel").hidden = false;
      route();
      loadAnalytics();
      await loadList();
      loadPosts();
      loadPals(1); loadHidden();
    } catch (err) {
      password = "";
      show($("login-msg"), err.message, "err");
    }
  }
  $("login-btn").addEventListener("click", () => { password = $("pw").value; login(); });
  $("pw").addEventListener("keydown", (e) => { if (e.key === "Enter") { password = $("pw").value; login(); } });
  $("logout").addEventListener("click", () => {
    try { sessionStorage.removeItem(KEY); } catch (e) {}
    location.reload();
  });
  if (password) login();

  function fillDefaultCat() {
    const d = $("def-cat");
    if (d.tagName !== "SELECT" || d.options.length > 1) return;
    CATS.forEach((c) => d.append(el("option", { value: c }, c)));
  }

  // ---------- manage list ----------
  const newIds = new Set(); // ids uploaded in this session
  let ALL = [];
  const DAY = 24 * 3600 * 1000;
  const isRecent = (it) => { const t = Date.parse(String(it.created_at || "").replace(" ", "T") + "Z"); return t && Date.now() - t < DAY; };
  async function loadList() {
    show($("list-msg"), "Loading...");
    try {
      const { items, categories } = await api("/api/admin/list");
      CATS = categories || CATS;
      fillDefaultCat();
      fillLibCat();
      ALL = items;
      show($("list-msg"), items.length ? "" : "No designs yet.");
      renderLists();
      renderStats();
    } catch (err) {
      show($("list-msg"), err.message, "err");
    }
  }
  function fillLibCat() {
    const d = $("lib-cat");
    if (d.options.length > 1) return;
    CATS.forEach((c) => d.append(el("option", { value: c }, c)));
  }
  function renderLists() {
    const q = $("lib-q").value.trim().toLowerCase(), cat = $("lib-cat").value;
    const match = (it) => (!cat || it.category === cat) && (!q || (it.title + " " + it.tags + " " + it.category).toLowerCase().includes(q));
    const fresh = ALL.filter((it) => (newIds.has(it.id) || isRecent(it)) && match(it));
    const old = ALL.filter((it) => !(newIds.has(it.id) || isRecent(it)) && match(it));
    const fill = (tbl, arr) => { const tb = $(tbl).querySelector("tbody"); tb.replaceChildren(); arr.forEach((it) => tb.append(listRow(it))); };
    fill("list-new", fresh); fill("list", old);
    $("new-card").hidden = !fresh.length;
    $("new-count").textContent = "(" + fresh.length + ")";
    $("old-count").textContent = "(" + old.length + ")";
    $("nav-count").textContent = ALL.length;
  }
  $("lib-q").addEventListener("input", renderLists);
  $("lib-cat").addEventListener("change", renderLists);
  $("reload").addEventListener("click", loadList);

  function renderStats() {
    $("st-total").textContent = ALL.length.toLocaleString();
    $("st-dl").textContent = ALL.reduce((n, it) => n + (it.downloads || 0), 0).toLocaleString();
    const counts = {};
    ALL.forEach((it) => { counts[it.category] = (counts[it.category] || 0) + 1; });
    $("st-cats").textContent = Object.keys(counts).length;
    $("st-new").textContent = ALL.filter((it) => newIds.has(it.id) || isRecent(it)).length;
    const top = ALL.slice().sort((a, b) => b.downloads - a.downloads).slice(0, 5).filter((it) => it.downloads > 0);
    const ol = $("top-list"); ol.replaceChildren();
    if (!top.length) ol.append(el("li", {}, "No downloads yet."));
    top.forEach((it) => ol.append(el("li", {}, el("a", { href: "/svg/" + it.id, target: "_blank" }, it.title), " ", el("span", {}, "· " + it.downloads))));
    const max = Math.max(1, ...Object.values(counts));
    const bars = $("cat-bars"); bars.replaceChildren();
    Object.entries(counts).sort((a, b) => b[1] - a[1]).forEach(([c, n]) => {
      const i = el("i", {}); i.style.width = Math.round((n / max) * 100) + "%";
      bars.append(el("div", { class: "cat-bar" }, el("span", {}, c || "Other"), el("div", {}, i), el("b", {}, String(n))));
    });
  }

  // ---------- website performance (visitors / page views / downloads) ----------
  let anDays = 30, anData = null;
  const SERIES = [["visitors", "Visitors", "#2f8f6b"], ["views", "Page views", "#e08a5b"], ["downloads", "Downloads", "#4a7fd1"]];
  const on = { visitors: true, views: true, downloads: true };
  const fmt = (n) => (n || 0).toLocaleString();
  const NS = "http://www.w3.org/2000/svg";
  const sv = (tag, attrs = {}, text) => { const e = document.createElementNS(NS, tag); Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v)); if (text != null) e.textContent = text; return e; };

  async function loadAnalytics() {
    try {
      anData = await api("/api/admin/stats?days=" + anDays);
      renderAnalytics();
    } catch (err) {
      $("an-note").textContent = "Could not load statistics: " + err.message;
    }
  }
  function delta(now, before) {
    if (!before) return now ? "new" : "";
    const p = Math.round(((now - before) / before) * 100);
    return (p > 0 ? "▲ " : p < 0 ? "▼ " : "") + Math.abs(p) + "% vs previous " + anDays + " days";
  }
  function renderAnalytics() {
    const d = anData; if (!d) return;
    [["v", "visitors"], ["p", "views"], ["d", "downloads"]].forEach(([k, m]) => {
      $("an-" + k).textContent = fmt(d.totals[m]);
      const e = $("an-" + k + "-d"); e.textContent = delta(d.totals[m], d.prevTotals[m]);
      e.className = d.totals[m] >= d.prevTotals[m] ? "up" : "down";
      $("an-" + k + "-t").textContent = "Today: " + fmt(d.today[m]);
    });
    // legend (click to hide / show a line)
    const lg = $("an-legend"); lg.replaceChildren();
    SERIES.forEach(([k, name, c]) => {
      const b = el("button", { type: "button", class: "lg" + (on[k] ? "" : " off") }, el("i", { style: "background:" + c }), name);
      b.addEventListener("click", () => { on[k] = !on[k]; renderAnalytics(); });
      lg.append(b);
    });
    drawChart();
    const none = !d.totals.views && !d.totals.downloads;
    $("an-note").textContent = none ? "No data yet. Statistics start counting from the first visit after this update." : (d.since ? "Counting since " + d.since + ". Visitors are counted once per person per day, without cookies." : "");
    const list = (id, rows, label) => {
      const box = $(id); box.replaceChildren();
      if (!rows.length) { box.append(el("p", { class: "md-help" }, "No data yet.")); return; }
      const max = Math.max(1, ...rows.map((r) => r.n));
      rows.forEach((r) => {
        const i = el("i", {}); i.style.width = Math.max(3, Math.round((r.n / max) * 100)) + "%";
        box.append(el("div", { class: "bl-row" }, el("span", { class: "bl-l", title: label(r) }, label(r)), el("div", { class: "bl-b" }, i), el("b", {}, fmt(r.n))));
      });
    };
    list("an-pages", d.pages, (r) => r.k);
    list("an-dl", d.topDownloads, (r) => r.title);
    list("an-refs", d.refs, (r) => r.k);
    let names = null; try { names = new Intl.DisplayNames(["en"], { type: "region" }); } catch (e) {}
    list("an-cc", d.countries, (r) => { let n = r.k; try { if (names) n = names.of(r.k) || r.k; } catch (e) {} return n; });
  }
  function drawChart() {
    const box = $("an-chart"); box.replaceChildren();
    const S = anData.series, W = 900, H = 280, L = 44, R = 12, T = 12, B = 28;
    const act = SERIES.filter(([k]) => on[k]);
    const max = Math.max(1, ...act.flatMap(([k]) => S.map((x) => x[k])));
    const nice = (v) => { const p = Math.pow(10, Math.floor(Math.log10(v))); const f = v / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p; };
    const top = nice(max);
    const X = (i) => L + (S.length === 1 ? (W - L - R) / 2 : (i * (W - L - R)) / (S.length - 1));
    const Y = (v) => T + (1 - v / top) * (H - T - B);
    const svg = sv("svg", { viewBox: `0 0 ${W} ${H}`, class: "an-svg", role: "img", "aria-label": "Visitors, page views and downloads per day" });
    for (let g = 0; g <= 4; g++) {
      const v = (top / 4) * g, y = Y(v);
      svg.append(sv("line", { x1: L, x2: W - R, y1: y, y2: y, class: "grid" }), sv("text", { x: L - 6, y: y + 4, class: "ax", "text-anchor": "end" }, fmt(Math.round(v))));
    }
    const step = Math.max(1, Math.ceil(S.length / 8));
    S.forEach((x, i) => { if ((i % step === 0 && S.length - 1 - i >= step / 2) || i === S.length - 1) svg.append(sv("text", { x: X(i), y: H - 8, class: "ax", "text-anchor": i === 0 ? "start" : i === S.length - 1 ? "end" : "middle" }, x.day.slice(5))); });
    act.forEach(([k, , c], idx) => {
      const pts = S.map((x, i) => X(i) + "," + Y(x[k])).join(" ");
      if (idx === 0) svg.append(sv("polygon", { points: `${X(0)},${Y(0)} ${pts} ${X(S.length - 1)},${Y(0)}`, fill: c, opacity: ".12" }));
      svg.append(sv("polyline", { points: pts, fill: "none", stroke: c, "stroke-width": 2.5, "stroke-linejoin": "round", "stroke-linecap": "round" }));
      if (S.length <= 31) S.forEach((x, i) => svg.append(sv("circle", { cx: X(i), cy: Y(x[k]), r: 3, fill: c })));
    });
    const hov = sv("line", { y1: T, y2: H - B, class: "hov", opacity: 0 }); svg.append(hov);
    const tip = el("div", { class: "an-tip", hidden: "" }); 
    box.append(svg, tip);
    svg.addEventListener("mousemove", (e) => {
      const r = svg.getBoundingClientRect(), px = ((e.clientX - r.left) / r.width) * W;
      const i = Math.max(0, Math.min(S.length - 1, Math.round(((px - L) / (W - L - R)) * (S.length - 1))));
      hov.setAttribute("x1", X(i)); hov.setAttribute("x2", X(i)); hov.setAttribute("opacity", 1);
      tip.hidden = false; tip.replaceChildren(el("b", {}, S[i].day), ...act.map(([k, n, c]) => el("div", {}, el("i", { style: "background:" + c }), n + ": " + fmt(S[i][k]))));
      const tx = (X(i) / W) * r.width; tip.style.left = Math.min(r.width - 150, Math.max(0, tx + 10)) + "px";
    });
    svg.addEventListener("mouseleave", () => { hov.setAttribute("opacity", 0); tip.hidden = true; });
  }
  $("an-range").addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    anDays = +b.dataset.d;
    $("an-range").querySelectorAll("button").forEach((x) => x.classList.toggle("on", x === b));
    loadAnalytics();
  });

  // ---------- views / sidebar ----------
  const TITLES = { dash: "Dashboard", upload: "Upload SVGs", library: "Library", palettes: "Palettes", blog: "Blog" };
  function route() {
    let v = (location.hash || "#dash").slice(1);
    if (!TITLES[v]) v = "dash";
    Object.keys(TITLES).forEach((k) => { $("view-" + k).hidden = k !== v; });
    document.querySelectorAll("#side-nav a").forEach((a) => a.classList.toggle("on", a.dataset.view === v));
    $("view-title").textContent = TITLES[v];
    $("side").classList.remove("open");
    window.scrollTo(0, 0);
  }
  window.addEventListener("hashchange", () => { if (!$("panel").hidden) route(); });
  $("menu-btn").addEventListener("click", () => $("side").classList.toggle("open"));

  function listRow(it) {
    const title = input(it.title, { maxlength: 120 });
    const cat = catSelect(it.category);
    const tags = input(it.tags);
    const desc = input(it.description, { maxlength: 400 });
    const status = el("span", { class: "stat" });
    const save = el("button", { class: "btn small", type: "button", onclick: async () => {
      status.textContent = "Saving...";
      try {
        await api("/api/admin/update", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: it.id, title: title.value, category: cat.value, tags: tags.value, description: desc.value }),
        });
        status.textContent = "Saved ✓";
      } catch (err) { status.textContent = err.message; }
    } }, "Save");
    const del = el("button", { class: "btn ghost small", type: "button", onclick: async () => {
      if (!confirm('Delete "' + it.title + '" permanently? This also removes the file.')) return;
      try {
        await api("/api/admin/delete", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: it.id }) });
        tr.remove(); ALL = ALL.filter((x) => x.id !== it.id); renderStats(); $("nav-count").textContent = ALL.length;
      } catch (err) { status.textContent = err.message; }
    } }, "Delete");
    const tr = el("tr", {},
      el("td", {}, el("a", { href: "/svg/" + it.id, target: "_blank" }, el("img", { src: "/api/file/" + it.id, alt: "" }))),
      el("td", {}, title), el("td", {}, cat), el("td", {}, tags), el("td", {}, desc),
      el("td", {}, String(it.downloads)),
      el("td", {}, el("div", { class: "row", style: "margin:0" }, save, del), status)
    );
    return tr;
  }

  // ---------- upload queue ----------
  const queue = []; // { file, title, cat, tags, desc, status, tr, done }
  const MAX = 1.5 * 1024 * 1024;
  const CONCURRENCY = 3;
  let stopping = false, running = false;

  function titleFromName(name) {
    return name.replace(/\.svg$/i, "").replace(/[-_]+/g, " ").replace(/\s+/g, " ").trim()
      .replace(/\b\w/g, (c) => c.toUpperCase());
  }
  function cleanTitle(t) {
    return t.replace(/\(\d+\)/g, " ").replace(/\b(copy|final|new|svg|file)\b/gi, " ")
      .replace(/\s+\d+$/g, "").replace(/\s+/g, " ").trim();
  }

  function updateCount() {
    const pending = queue.filter((q) => !q.done).length;
    $("q-count").textContent = queue.length ? queue.length + " file" + (queue.length === 1 ? "" : "s") + " in the list" + (pending !== queue.length ? " (" + pending + " waiting)" : "") : "";
    $("queue").hidden = !queue.length;
    $("upload-btn").hidden = !queue.length || running;
    $("remove-failed").hidden = !queue.some((q) => q.failed);
    $("stop-btn").hidden = !running;
  }

  function addFiles(files) {
    let skipped = 0;
    files.forEach((file) => {
      if (!/\.svg$/i.test(file.name) && file.type !== "image/svg+xml") { skipped++; return; }
      if (queue.some((q) => !q.done && q.file.name === file.name && q.file.size === file.size)) { skipped++; return; }
      const q = {
        file,
        title: input(titleFromName(file.name), { maxlength: 120 }),
        cat: catSelect($("def-cat").value),
        tags: input($("def-tags").value),
        desc: input($("def-desc").value, { maxlength: 400, placeholder: "optional" }),
        status: el("span", { class: "stat" }, file.size > MAX ? "Too large (max 1.5 MB)" : "Ready"),
      };
      if (file.size > MAX) q.status.className = "stat bad";
      const remove = el("button", { class: "btn ghost small", type: "button", onclick: () => {
        if (running && !q.done) return;
        queue.splice(queue.indexOf(q), 1); q.tr.remove(); updateCount();
      } }, "Remove");
      q.tr = el("tr", {},
        el("td", {}, el("img", { src: URL.createObjectURL(file), alt: "" })),
        el("td", {}, q.title), el("td", {}, q.cat), el("td", {}, q.tags), el("td", {}, q.desc),
        el("td", {}, q.status), el("td", {}, remove));
      $("queue").querySelector("tbody").append(q.tr);
      queue.push(q);
    });
    updateCount();
    if (skipped) show($("up-msg"), skipped + " file(s) skipped (not SVG, or already in the list).", "err");
    else show($("up-msg"), "");
  }

  const files = $("files");
  files.addEventListener("change", () => { addFiles(Array.from(files.files)); files.value = ""; });
  $("folder").addEventListener("change", (e) => { addFiles(Array.from(e.target.files)); e.target.value = ""; });
  const drop = $("drop");
  ["dragenter", "dragover"].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add("over"); }));
  ["dragleave", "drop"].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove("over"); }));
  drop.addEventListener("drop", (e) => { e.stopPropagation(); addFiles(Array.from(e.dataTransfer.files || [])); });
  // drop anywhere on the page
  window.addEventListener("dragover", (e) => { if (e.dataTransfer && Array.from(e.dataTransfer.types || []).includes("Files")) e.preventDefault(); });
  window.addEventListener("drop", (e) => {
    if (!e.dataTransfer || !e.dataTransfer.files.length) return;
    e.preventDefault();
    if ($("panel").hidden) return;
    addFiles(Array.from(e.dataTransfer.files));
  });

  $("apply-all").addEventListener("click", () => {
    queue.filter((q) => !q.done).forEach((q) => {
      if ($("def-cat").value) q.cat.value = $("def-cat").value;
      if ($("def-tags").value) q.tags.value = $("def-tags").value;
      if ($("def-desc").value) q.desc.value = $("def-desc").value;
    });
    show($("up-msg"), "Applied to all rows in the list.", "ok");
  });
  $("clean-titles").addEventListener("click", () => {
    queue.filter((q) => !q.done).forEach((q) => { q.title.value = cleanTitle(q.title.value) || q.title.value; });
  });
  // ---- bulk titles ----
  const pending = () => queue.filter((q) => !q.done);
  $("bt-apply").addEventListener("click", () => {
    const lines = $("bt-lines").value.split(/\r?\n/).map((x) => x.trim()).filter(Boolean);
    const rows = pending();
    if (!lines.length) { $("bt-info").textContent = "Type some titles first."; return; }
    rows.forEach((q, i) => { if (lines[i]) q.title.value = lines[i]; });
    $("bt-info").textContent = Math.min(lines.length, rows.length) + " titles applied" + (lines.length !== rows.length ? " (" + lines.length + " titles, " + rows.length + " rows)" : "") + ".";
  });
  $("bt-number").addEventListener("click", () => {
    const base = $("bt-base").value.trim();
    if (!base) { $("bt-info").textContent = "Type a name first."; return; }
    pending().forEach((q, i) => { q.title.value = base + " " + (i + 1); });
    $("bt-info").textContent = "Numbered " + pending().length + " rows.";
  });
  $("bt-fix").addEventListener("click", () => {
    const pre = $("bt-prefix").value, suf = $("bt-suffix").value;
    pending().forEach((q) => { q.title.value = (pre + q.title.value.trim() + suf).trim().slice(0, 120); });
    $("bt-info").textContent = "Added to " + pending().length + " rows.";
  });
  $("remove-all").addEventListener("click", () => {
    if (running) return;
    if (queue.length > 3 && !confirm("Remove all " + queue.length + " files from the list? (Files already uploaded stay on the site.)")) return;
    queue.splice(0).forEach((q) => q.tr.remove()); updateCount(); show($("up-msg"), "");
  });
  $("remove-failed").addEventListener("click", () => {
    queue.filter((q) => q.failed).forEach((q) => { queue.splice(queue.indexOf(q), 1); q.tr.remove(); }); updateCount();
  });
  $("stop-btn").addEventListener("click", () => { stopping = true; $("stop-btn").disabled = true; });

  async function uploadOne(q) {
    q.status.className = "stat"; q.status.textContent = "Uploading...";
    const fd = new FormData();
    fd.append("file", q.file);
    fd.append("title", q.title.value);
    fd.append("category", q.cat.value);
    fd.append("tags", q.tags.value);
    fd.append("description", q.desc.value);
    try {
      const r = await api("/api/admin/upload", { method: "POST", body: fd });
      if (r && r.id) newIds.add(r.id);
      q.done = true; q.failed = false;
      q.status.className = "stat good"; q.status.textContent = "Uploaded ✓";
      return true;
    } catch (err) {
      q.failed = true;
      q.status.className = "stat bad"; q.status.textContent = err.message;
      return false;
    }
  }

  $("upload-btn").addEventListener("click", async () => {
    const todo = queue.filter((q) => !q.done && q.file.size <= MAX);
    if (!todo.length) { show($("up-msg"), "Nothing to upload.", "err"); return; }
    const missing = todo.filter((q) => !q.cat.value).length;
    if (missing && !confirm(missing + " file(s) have no category and will appear under \"Other\". Upload anyway?")) return;
    running = true; stopping = false; $("stop-btn").disabled = false; updateCount();
    $("progress").hidden = false;
    let ok = 0, failed = 0, i = 0;
    const total = todo.length;
    const tick = () => {
      const n = ok + failed;
      $("bar").style.width = Math.round((n / total) * 100) + "%";
      $("bar-text").textContent = n + " of " + total + (failed ? " (" + failed + " failed)" : "");
    };
    tick();
    async function worker() {
      while (!stopping) {
        const q = todo[i++];
        if (!q) return;
        (await uploadOne(q)) ? ok++ : failed++;
        tick();
      }
    }
    await Promise.all(Array.from({ length: Math.min(CONCURRENCY, total) }, worker));
    running = false;
    // remove finished rows so only the failed / waiting ones stay
    setTimeout(() => {
      queue.filter((q) => q.done).forEach((q) => { queue.splice(queue.indexOf(q), 1); q.tr.remove(); });
      updateCount();
    }, 1500);
    updateCount();
    show($("up-msg"), ok + " uploaded" + (failed ? ", " + failed + " failed (see the red rows, fix and press Upload again)" : "") + (stopping ? ". Stopped early." : "."), failed ? "err" : "ok");
    if (ok) { loadList(); }
  });

  // ---------- palettes ----------
  const PAL = { page: 1, total: 0, loaded: false };
  const hexOk = (v) => /^#?[0-9a-fA-F]{6}$/.test(String(v).trim());
  const normHex = (v) => "#" + String(v).trim().replace(/^#/, "").toLowerCase();
  const slots = [];
  (function buildSlots() {
    const wrap = $("pal-inputs");
    const start = ["#264653", "#2a9d8f", "#e9c46a", "#f4a261", "#e76f51"];
    for (let i = 0; i < 5; i++) {
      const pick = el("input", { type: "color", "aria-label": "Color " + (i + 1) });
      const txt = el("input", { type: "text", maxlength: 7, placeholder: "#RRGGBB", "aria-label": "Code " + (i + 1) });
      pick.value = start[i]; txt.value = start[i].toUpperCase();
      pick.addEventListener("input", () => { txt.value = pick.value.toUpperCase(); paint(); });
      txt.addEventListener("input", () => { if (hexOk(txt.value)) { pick.value = normHex(txt.value); paint(); } });
      wrap.append(el("div", { class: "pal-slot" }, pick, txt));
      slots.push({ pick, txt });
    }
    paint();
  })();
  function paint() {
    const st = $("pal-strip");
    st.replaceChildren();
    slots.forEach((s) => { const i = el("i", {}); i.style.background = s.pick.value; st.append(i); });
  }
  $("pal-random").addEventListener("click", () => {
    slots.forEach((s) => {
      const h = Math.floor(Math.random() * 360), l = 35 + Math.floor(Math.random() * 45), sat = 40 + Math.floor(Math.random() * 45);
      const c = document.createElement("canvas").getContext("2d");
      c.fillStyle = "hsl(" + h + "," + sat + "%," + l + "%)";
      s.pick.value = c.fillStyle; s.txt.value = c.fillStyle.toUpperCase();
    });
    paint();
  });
  function fillPalCats(cats) {
    [$("pal-cat"), $("pals-cat")].forEach((sel) => {
      if (sel.options.length > 1) return;
      cats.forEach((c) => sel.append(el("option", { value: c }, c)));
    });
  }
  $("pal-save").addEventListener("click", async () => {
    const btn = $("pal-save");
    const colors = slots.map((s) => s.txt.value.trim());
    if (colors.some((c) => !hexOk(c))) { show($("pal-msg"), "One of the 5 color codes is not valid.", "err"); return; }
    btn.disabled = true;
    show($("pal-msg"), "Saving...");
    try {
      const res = await api("/api/admin/palette-save", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: $("pal-name").value, category: $("pal-cat").value, colors: colors.map(normHex) }) });
      show($("pal-msg"), "Added ✓  Live at /palettes/" + res.slug, "ok");
      $("pal-name").value = "";
      loadPals(1);
    } catch (err) { show($("pal-msg"), err.message, "err"); }
    btn.disabled = false;
  });

  async function loadPals(page) {
    PAL.page = page || 1;
    show($("pals-msg"), "Loading...");
    try {
      const qs = "?page=" + PAL.page + "&q=" + encodeURIComponent($("pals-q").value) + "&category=" + encodeURIComponent($("pals-cat").value);
      const d = await api("/api/admin/palettes" + qs);
      fillPalCats(d.categories || []);
      PAL.total = d.total;
      show($("pals-msg"), d.items.length ? "" : "No palettes found.");
      $("pals-info").textContent = d.total + " palettes. Added by you are shown first (marked \"yours\").";
      const box = $("pals");
      box.replaceChildren();
      d.items.forEach((p) => {
        const strip = el("div", { class: "pal-mini" });
        p.colors.forEach((c) => { const i = el("i", { title: c }); i.style.background = c; strip.append(i); });
        const del = el("button", { class: "btn ghost small", type: "button", onclick: async () => {
          if (!confirm('Delete the palette "' + p.name + '"?' + (p.custom ? "" : " (built-in: it will be hidden and can be restored below)"))) return;
          try {
            await api("/api/admin/palette-delete", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slug: p.slug }) });
            loadPals(PAL.page); loadHidden();
          } catch (err) { show($("pals-msg"), err.message, "err"); }
        } }, "Delete");
        box.append(el("div", { class: "pal-row" }, strip,
          el("div", { class: "pal-meta" }, el("b", {}, p.name), el("small", {}, p.category + (p.custom ? " · yours" : ""))), del));
      });
      $("pals-prev").hidden = PAL.page <= 1;
      $("pals-next").hidden = PAL.page * 60 >= PAL.total;
    } catch (err) { show($("pals-msg"), err.message, "err"); }
  }
  async function loadHidden() {
    const box = $("pals-hidden");
    try {
      const { hidden } = await api("/api/admin/palettes?hidden=1");
      box.replaceChildren();
      if (!hidden.length) { box.textContent = "None deleted."; return; }
      hidden.forEach((slug) => box.append(el("div", { class: "pal-row" }, el("span", {}, slug),
        el("button", { class: "btn ghost small", type: "button", onclick: async () => {
          try { await api("/api/admin/palette-delete", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slug, restore: true }) }); loadHidden(); loadPals(PAL.page); }
          catch (err) { show($("pals-msg"), err.message, "err"); }
        } }, "Restore"))));
    } catch (err) { box.textContent = err.message; }
  }
  let palTimer;
  $("pals-q").addEventListener("input", () => { clearTimeout(palTimer); palTimer = setTimeout(() => loadPals(1), 350); });
  $("pals-cat").addEventListener("change", () => loadPals(1));
  $("pals-reload").addEventListener("click", () => { loadPals(PAL.page); loadHidden(); });
  $("pals-prev").addEventListener("click", () => loadPals(PAL.page - 1));
  $("pals-next").addEventListener("click", () => loadPals(PAL.page + 1));

  // ---------- blog posts ----------
  async function loadPosts() {
    show($("posts-msg"), "Loading...");
    try {
      const { items } = await api("/api/admin/posts");
      show($("posts-msg"), items.length ? "" : "No posts yet. Write your first one above.");
      const tbody = $("posts").querySelector("tbody");
      tbody.replaceChildren();
      items.forEach((p) => {
        const del = el("button", { class: "btn ghost small", type: "button", onclick: async () => {
          if (!confirm('Delete the post "' + p.title + '" permanently?')) return;
          try {
            await api("/api/admin/post-delete", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: p.id }) });
            if ($("post-id").value === String(p.id)) clearPost();
            loadPosts();
          } catch (err) { show($("posts-msg"), err.message, "err"); }
        } }, "Delete");
        const edit = el("button", { class: "btn small", type: "button", onclick: async () => {
          try {
            const { post } = await api("/api/admin/posts?id=" + p.id);
            $("post-id").value = post.id;
            $("post-title").value = post.title;
            $("post-slug").value = post.slug;
            $("post-desc").value = post.description || "";
            $("post-body").value = post.body;
            $("post-heading").textContent = "Edit post";
            $("post-save").textContent = "Save changes";
            $("post-clear").hidden = false;
            $("blog-card").scrollIntoView({ behavior: "smooth" });
          } catch (err) { show($("posts-msg"), err.message, "err"); }
        } }, "Edit");
        tbody.append(el("tr", {},
          el("td", {}, p.title),
          el("td", {}, el("a", { href: "/blog/" + p.slug, target: "_blank" }, "/blog/" + p.slug)),
          el("td", {}, (p.created_at || "").slice(0, 10)),
          el("td", {}, el("div", { class: "row", style: "margin:0" }, edit, del))));
      });
    } catch (err) {
      show($("posts-msg"), err.message, "err");
    }
  }
  $("posts-reload").addEventListener("click", loadPosts);

  function clearPost() {
    ["post-id", "post-title", "post-slug", "post-desc", "post-body"].forEach((i) => ($(i).value = ""));
    $("post-heading").textContent = "Write a blog post";
    $("post-save").textContent = "Publish post";
    $("post-clear").hidden = true;
  }
  $("post-clear").addEventListener("click", () => { clearPost(); show($("post-msg"), ""); });

  $("post-save").addEventListener("click", async () => {
    const btn = $("post-save");
    btn.disabled = true;
    show($("post-msg"), "Saving...");
    try {
      const payload = {
        title: $("post-title").value, slug: $("post-slug").value,
        description: $("post-desc").value, body: $("post-body").value,
      };
      if ($("post-id").value) payload.id = Number($("post-id").value);
      const res = await api("/api/admin/post-save", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      show($("post-msg"), "Saved ✓  Live at /blog/" + res.slug, "ok");
      clearPost();
      loadPosts();
    } catch (err) {
      show($("post-msg"), err.message, "err");
    }
    btn.disabled = false;
  });
})();
