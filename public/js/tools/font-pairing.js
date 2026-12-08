(function () {
  const $ = (id) => document.getElementById(id);
  const { copyText } = window.svghub;
  // [heading, heading weight, body, moods, generic]
  const PAIRS = [
    ["Playfair Display", 700, "Source Sans 3", ["Elegant", "Wedding"], "serif"],
    ["Montserrat", 700, "Merriweather", ["Modern", "Classic"], "sans-serif"],
    ["Poppins", 700, "Lora", ["Friendly", "Modern"], "sans-serif"],
    ["Abril Fatface", 400, "Lato", ["Bold", "Elegant"], "serif"],
    ["Oswald", 700, "Open Sans", ["Bold", "Modern"], "sans-serif"],
    ["DM Serif Display", 400, "DM Sans", ["Elegant", "Modern"], "serif"],
    ["Raleway", 700, "Roboto", ["Modern", "Tech"], "sans-serif"],
    ["Lobster", 400, "Cabin", ["Playful", "Vintage"], "cursive"],
    ["Bebas Neue", 400, "Montserrat", ["Bold", "Modern"], "sans-serif"],
    ["Pacifico", 400, "Nunito", ["Playful", "Friendly"], "cursive"],
    ["Josefin Sans", 700, "Libre Baskerville", ["Vintage", "Wedding"], "sans-serif"],
    ["Cormorant Garamond", 700, "Work Sans", ["Wedding", "Elegant"], "serif"],
    ["Space Grotesk", 700, "Inter", ["Tech", "Modern"], "sans-serif"],
    ["Fraunces", 700, "Work Sans", ["Friendly", "Vintage"], "serif"],
    ["Rubik", 700, "PT Serif", ["Friendly", "Classic"], "sans-serif"],
    ["Quicksand", 700, "Open Sans", ["Playful", "Friendly"], "sans-serif"],
    ["Archivo Black", 400, "Karla", ["Bold", "Modern"], "sans-serif"],
    ["Playfair Display", 700, "Lato", ["Wedding", "Elegant"], "serif"],
    ["Merriweather", 700, "Open Sans", ["Classic", "Friendly"], "serif"],
    ["Manrope", 700, "Inter", ["Tech", "Modern"], "sans-serif"],
    ["Anton", 400, "Roboto", ["Bold"], "sans-serif"],
    ["Syne", 700, "DM Sans", ["Modern", "Playful"], "sans-serif"],
    ["Caveat", 700, "Montserrat", ["Playful", "Friendly"], "cursive"],
    ["Great Vibes", 400, "Lato", ["Wedding", "Elegant"], "cursive"],
  ];
  const MOODS = ["All", "Elegant", "Modern", "Playful", "Bold", "Vintage", "Wedding", "Tech", "Friendly", "Classic"];
  let mood = "All", cur = 0;
  const loaded = new Set();
  const fam = (n) => n.replace(/ /g, "+");
  const url = (p) => `https://fonts.googleapis.com/css2?family=${fam(p[0])}:wght@${p[1]}&family=${fam(p[2])}:wght@400;700&display=swap`;
  function load(p, headingOnly) {
    const u = headingOnly ? `https://fonts.googleapis.com/css2?family=${fam(p[0])}:wght@${p[1]}&display=swap` : url(p);
    if (loaded.has(u)) return;
    loaded.add(u);
    const l = document.createElement("link");
    l.rel = "stylesheet"; l.href = u;
    document.head.append(l);
  }
  const visible = () => PAIRS.map((p, i) => [p, i]).filter(([p]) => mood === "All" || p[3].includes(mood));

  function apply() {
    const p = PAIRS[cur];
    load(p);
    $("p-h").style.fontFamily = `'${p[0]}', ${p[4]}`; $("p-h").style.fontWeight = p[1];
    $("p-b").style.fontFamily = `'${p[2]}', sans-serif`;
    $("prev").style.color = $("fg").value; $("prev").style.background = $("bg").value;
    $("names").textContent = `Heading: ${p[0]}  ·  Body: ${p[2]}  ·  ${p[3].join(", ")}`;
    $("code").value = `@import url('${url(p)}');\n\nh1, h2, h3 {\n  font-family: '${p[0]}', ${p[4]};\n  font-weight: ${p[1]};\n}\n\nbody {\n  font-family: '${p[2]}', sans-serif;\n  font-weight: 400;\n}`;
    document.querySelectorAll("#list button").forEach((b) => b.setAttribute("aria-selected", b.dataset.i === String(cur) ? "true" : "false"));
  }
  function renderList() {
    const list = $("list"); list.replaceChildren();
    visible().forEach(([p, i]) => {
      load(p, true);
      const b = document.createElement("button");
      b.type = "button"; b.dataset.i = i; b.setAttribute("role", "option");
      const h = document.createElement("span"); h.className = "fp-h"; h.textContent = p[0]; h.style.fontFamily = `'${p[0]}', ${p[4]}`; h.style.fontWeight = p[1];
      const s = document.createElement("small"); s.textContent = "+ " + p[2];
      b.append(h, s);
      b.addEventListener("click", () => { cur = i; apply(); });
      list.append(b);
    });
  }
  MOODS.forEach((m) => {
    const c = document.createElement("button");
    c.type = "button"; c.className = "chip" + (m === mood ? " on" : ""); c.textContent = m;
    c.addEventListener("click", () => {
      mood = m;
      document.querySelectorAll("#moods .chip").forEach((x) => x.classList.toggle("on", x === c));
      const v = visible(); if (v.length && !v.some(([, i]) => i === cur)) cur = v[0][1];
      renderList(); apply();
    });
    $("moods").append(c);
  });
  $("shuffle").addEventListener("click", () => { const v = visible(); cur = v[Math.floor(Math.random() * v.length)][1]; apply(); });
  ["fg", "bg"].forEach((id) => $(id).addEventListener("input", apply));
  $("copy").addEventListener("click", () => copyText($("code").value, "CSS"));
  renderList(); apply();
})();
