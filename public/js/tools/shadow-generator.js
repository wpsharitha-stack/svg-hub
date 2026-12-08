(function () {
  const $ = (id) => document.getElementById(id);
  const { copyText } = window.svghub;
  let kind = "box", cur = 0;
  const mk = () => ({ x: 0, y: 12, blur: 30, spread: -6, op: 25, col: "#1f3b2f", inset: false });
  let layers = [mk()];
  const rgba = (h, o) => { const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16}, ${(n >> 8) & 255}, ${n & 255}, ${(o / 100).toFixed(2).replace(/\.?0+$/, "")})`; };
  const L = () => layers[cur];

  function css() {
    const parts = layers.map((l) => kind === "box"
      ? `${l.inset ? "inset " : ""}${l.x}px ${l.y}px ${l.blur}px ${l.spread}px ${rgba(l.col, l.op)}`
      : `${l.x}px ${l.y}px ${l.blur}px ${rgba(l.col, l.op)}`);
    return parts.join(",\n    ");
  }
  function sync() {
    const l = L();
    ["x", "y", "blur", "spread", "op"].forEach((k) => { $(k).value = l[k]; $(k + "-v").textContent = l[k] + (k === "op" ? "%" : "px"); });
    $("col").value = l.col; $("inset").checked = l.inset;
    $("spread-wrap").hidden = kind === "text"; $("inset-wrap").hidden = kind === "text";
    const prop = kind === "box" ? "box-shadow" : "text-shadow";
    const v = css();
    $("code").value = `${prop}:\n    ${v};`;
    const box = $("box"), st = $("stage");
    st.style.background = $("pbg").value;
    if (kind === "box") { box.style.boxShadow = v.replace(/\n\s*/g, " "); box.style.textShadow = "none"; box.style.background = $("pfg").value; box.style.color = "#555"; box.classList.remove("txt"); }
    else { box.style.boxShadow = "none"; box.style.background = "transparent"; box.style.textShadow = v.replace(/\n\s*/g, " "); box.style.color = $("pfg").value; box.classList.add("txt"); }
    const row = $("layers"); row.replaceChildren();
    layers.forEach((_, i) => { const b = document.createElement("button"); b.type = "button"; b.className = "chip" + (i === cur ? " on" : ""); b.textContent = "Layer " + (i + 1); b.addEventListener("click", () => { cur = i; sync(); }); row.append(b); });
  }
  ["x", "y", "blur", "spread", "op"].forEach((k) => $(k).addEventListener("input", () => { L()[k] = parseInt($(k).value, 10); sync(); }));
  $("col").addEventListener("input", () => { L().col = $("col").value; sync(); });
  $("inset").addEventListener("change", () => { L().inset = $("inset").checked; sync(); });
  ["pbg", "pfg"].forEach((id) => $(id).addEventListener("input", sync));
  $("add").addEventListener("click", () => { if (layers.length < 5) { layers.push(Object.assign(mk(), { y: 4 + layers.length * 6, blur: 12 + layers.length * 12, op: 14 })); cur = layers.length - 1; sync(); } });
  $("del").addEventListener("click", () => { if (layers.length > 1) { layers.splice(cur, 1); cur = Math.max(0, cur - 1); sync(); } });
  $("soft").addEventListener("click", () => { layers = [1, 2, 4, 8, 16].map((n) => ({ x: 0, y: n, blur: n * 2, spread: 0, op: 12, col: "#1f2a24", inset: false })); cur = 0; sync(); });
  $("hard").addEventListener("click", () => { layers = [{ x: 8, y: 8, blur: 0, spread: 0, op: 90, col: "#111111", inset: false }]; cur = 0; sync(); });
  document.querySelectorAll("#kind button").forEach((b) => b.addEventListener("click", () => {
    kind = b.dataset.k;
    document.querySelectorAll("#kind button").forEach((x) => x.setAttribute("aria-selected", x === b ? "true" : "false"));
    if (kind === "text") { $("pfg").value = "#ffffff"; $("pbg").value = "#5ba084"; } else { $("pfg").value = "#ffffff"; $("pbg").value = "#f4f1e8"; }
    sync();
  }));
  $("copy").addEventListener("click", () => copyText($("code").value, "CSS"));
  sync();
})();
