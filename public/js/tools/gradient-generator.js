(function () {
  const $ = (id) => document.getElementById(id);
  const { copyText, downloadBlob, canvasBlob } = window.svghub;

  const PRESETS = [
    { name: "Sunset", type: "linear", angle: 135, stops: [["#ff512f", 0], ["#f09819", 100]] },
    { name: "Ocean", type: "linear", angle: 160, stops: [["#2193b0", 0], ["#6dd5ed", 100]] },
    { name: "Mint", type: "linear", angle: 90, stops: [["#00b09b", 0], ["#96c93d", 100]] },
    { name: "Grape", type: "linear", angle: 45, stops: [["#8e2de2", 0], ["#4a00e0", 100]] },
    { name: "Peach", type: "linear", angle: 120, stops: [["#ffecd2", 0], ["#fcb69f", 100]] },
    { name: "Spot", type: "radial", angle: 0, stops: [["#fff3b0", 0], ["#5BA084", 100]] },
    { name: "Rainbow", type: "conic", angle: 0, stops: [["#ff0000", 0], ["#ffff00", 20], ["#00ff00", 40], ["#00ffff", 60], ["#0000ff", 80], ["#ff00ff", 100]] },
  ];

  let state = { type: "linear", angle: 90, stops: [["#5BA084", 0], ["#ffd43b", 100]] };

  function stopsCss() {
    return state.stops.slice().sort((a, b) => a[1] - b[1]).map((s) => `${s[0]} ${s[1]}%`).join(", ");
  }
  function css() {
    const s = stopsCss();
    if (state.type === "radial") return `radial-gradient(circle at center, ${s})`;
    if (state.type === "conic") return `conic-gradient(from ${state.angle}deg at 50% 50%, ${s})`;
    return `linear-gradient(${state.angle}deg, ${s})`;
  }

  function render() {
    const g = css();
    $("prev").style.background = g;
    $("code").value = `background: ${g};`;
    $("angle-wrap").hidden = state.type === "radial";
    $("angle-v").textContent = state.angle + "°";
    $("angle").value = state.angle;
    document.querySelectorAll("#types button").forEach((b) => b.setAttribute("aria-selected", b.dataset.type === state.type ? "true" : "false"));
    const list = $("stops");
    list.replaceChildren();
    state.stops.forEach((s, i) => {
      const row = document.createElement("div");
      row.className = "stop";
      const c = document.createElement("input"); c.type = "color"; c.value = s[0]; c.setAttribute("aria-label", "Stop color " + (i + 1));
      c.addEventListener("input", () => { s[0] = c.value; update(); });
      const r = document.createElement("input"); r.type = "range"; r.min = 0; r.max = 100; r.value = s[1]; r.setAttribute("aria-label", "Stop position " + (i + 1));
      const v = document.createElement("span"); v.className = "stat"; v.style.width = "42px"; v.textContent = s[1] + "%";
      r.addEventListener("input", () => { s[1] = parseInt(r.value, 10); v.textContent = s[1] + "%"; update(); });
      const del = document.createElement("button"); del.type = "button"; del.className = "btn ghost small"; del.textContent = "✕";
      del.setAttribute("aria-label", "Remove stop " + (i + 1));
      del.disabled = state.stops.length <= 2;
      del.addEventListener("click", () => { state.stops.splice(i, 1); render(); });
      row.append(c, r, v, del);
      list.append(row);
    });
    $("add").disabled = state.stops.length >= 8;
  }
  function update() { // refresh preview + code without rebuilding the stop controls
    const g = css();
    $("prev").style.background = g;
    $("code").value = `background: ${g};`;
  }

  document.querySelectorAll("#types button").forEach((b) =>
    b.addEventListener("click", () => { state.type = b.dataset.type; render(); })
  );
  $("angle").addEventListener("input", () => { state.angle = parseInt($("angle").value, 10); $("angle-v").textContent = state.angle + "°"; update(); });
  $("add").addEventListener("click", () => {
    state.stops.push(["#" + Math.floor(Math.random() * 0xffffff).toString(16).padStart(6, "0"), 50]);
    render();
  });
  $("rand").addEventListener("click", () => {
    const rc = () => "#" + Math.floor(Math.random() * 0xffffff).toString(16).padStart(6, "0");
    state.stops = state.stops.map((s) => [rc(), s[1]]);
    state.angle = Math.floor(Math.random() * 360);
    render();
  });
  $("copy").addEventListener("click", () => copyText($("code").value, "CSS"));

  const pr = $("presets");
  PRESETS.forEach((p) => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "chip"; b.textContent = p.name;
    b.style.background = `linear-gradient(90deg, ${p.stops.map((s) => s[0]).join(",")})`;
    b.style.color = "#fff"; b.style.textShadow = "0 1px 2px rgba(0,0,0,.6)"; b.style.borderColor = "transparent";
    b.addEventListener("click", () => { state = JSON.parse(JSON.stringify(p)); render(); });
    pr.append(b);
  });

  // PNG export drawn with the canvas gradient APIs
  $("png").addEventListener("click", async () => {
    const w = 1920, h = 1080;
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    const ctx = c.getContext("2d");
    let g;
    const rad = ((state.angle - 90) * Math.PI) / 180;
    if (state.type === "radial") g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.hypot(w, h) / 2);
    else if (state.type === "conic" && ctx.createConicGradient) g = ctx.createConicGradient(((state.angle - 90) * Math.PI) / 180, w / 2, h / 2);
    else {
      // CSS linear-gradient: line length = |w sin a| + |h cos a| for CSS angle a (0deg = up)
      const a = (state.angle * Math.PI) / 180;
      const len = Math.abs(w * Math.sin(a)) + Math.abs(h * Math.cos(a));
      const dx = (Math.sin(a) * len) / 2, dy = (-Math.cos(a) * len) / 2;
      g = ctx.createLinearGradient(w / 2 - dx, h / 2 - dy, w / 2 + dx, h / 2 + dy);
    }
    state.stops.slice().sort((a, b) => a[1] - b[1]).forEach((s) => g.addColorStop(s[1] / 100, s[0]));
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    downloadBlob(await canvasBlob(c, "image/png"), "gradient.png");
  });

  render();
})();
