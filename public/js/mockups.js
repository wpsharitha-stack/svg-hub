// ERASVG mockup engine. One shared file used by every design page and by the Mockup Generator tool.
// - Scenes are small flat illustrations (600 x 600) with a spot where the design is placed.
// - Every category has its own list of 6 scenes and a colour theme (see COLLECTIONS below).
// - To add a scene: add a function to SCENES. To change a category: edit its row in COLLECTIONS.
// Everything runs in the visitor's browser; nothing is uploaded.
(function () {
  const NS = "http://www.w3.org/2000/svg";

  // ---------- colour helpers ----------
  function shade(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    const f = (v) => Math.max(0, Math.min(255, Math.round(amt < 0 ? v * (1 + amt) : v + (255 - v) * amt)));
    return "#" + [n >> 16, (n >> 8) & 255, n & 255].map((v) => f(v).toString(16).padStart(2, "0")).join("");
  }

  // ---------- preparing the visitor's design ----------
  function prepare(svgText) {
    const doc = new DOMParser().parseFromString(svgText, "image/svg+xml");
    const root = doc.documentElement;
    if (!root || root.nodeName.toLowerCase() !== "svg" || doc.querySelector("parsererror")) return null;
    root.querySelectorAll("script,foreignObject").forEach((n) => n.remove());
    [root].concat(Array.from(root.querySelectorAll("*"))).forEach((el) => {
      Array.from(el.attributes).forEach((a) => { if (/^on/i.test(a.name)) el.removeAttribute(a.name); });
    });
    if (!root.getAttribute("viewBox")) {
      const w = parseFloat(root.getAttribute("width")) || 100, h = parseFloat(root.getAttribute("height")) || 100;
      root.setAttribute("viewBox", `0 0 ${w} ${h}`);
    }
    root.removeAttribute("width"); root.removeAttribute("height");
    root.removeAttribute("x"); root.removeAttribute("y");
    root.setAttribute("preserveAspectRatio", "xMidYMid meet");
    root.setAttribute("overflow", "hidden");
    return root;
  }
  // returns a function art(x, y, w, h) -> markup for the design placed in that box
  function artMaker(root) {
    const ser = new XMLSerializer();
    return (x, y, w, h) => {
      root.setAttribute("x", x); root.setAttribute("y", y); root.setAttribute("width", w); root.setAttribute("height", h);
      return ser.serializeToString(root);
    };
  }

  // ---------- shared pieces ----------
  const DEFS = `<defs>
<linearGradient id="bgG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--b1)"/><stop offset="1" stop-color="var(--b2)"/></linearGradient>
<radialGradient id="vig" cx=".5" cy=".45" r=".75"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".2"/></radialGradient>
<linearGradient id="lit" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".38"/><stop offset=".42" stop-color="#fff" stop-opacity=".02"/><stop offset="1" stop-color="#000" stop-opacity=".2"/></linearGradient>
<linearGradient id="cyl" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".26"/><stop offset=".22" stop-color="#fff" stop-opacity=".34"/><stop offset=".5" stop-color="#fff" stop-opacity=".02"/><stop offset=".85" stop-color="#000" stop-opacity=".18"/><stop offset="1" stop-color="#000" stop-opacity=".32"/></linearGradient>
<linearGradient id="gloss" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".45" stop-color="#fff" stop-opacity=".0"/></linearGradient>
<linearGradient id="shine" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".0"/><stop offset=".5" stop-color="#fff" stop-opacity=".22"/><stop offset="1" stop-color="#000" stop-opacity=".07"/></linearGradient>
<filter id="soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="9"/></filter>
<filter id="soft2" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="4"/></filter>
<filter id="fab" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="4" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .9 -.32" result="a"/><feComposite in="a" in2="SourceAlpha" operator="in"/></filter>
<filter id="pap" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".05 .9" numOctaves="3" seed="9" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 .35  0 0 0 0 .3  0 0 0 0 .22  0 0 0 .7 -.28" result="a"/><feComposite in="a" in2="SourceAlpha" operator="in"/></filter>
<filter id="wood" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".008 .32" numOctaves="3" seed="2" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 .2  0 0 0 0 .1  0 0 0 0 .03  0 0 0 1.1 -.42" result="a"/><feComposite in="a" in2="SourceAlpha" operator="in"/></filter>
<filter id="stk" x="-20%" y="-20%" width="140%" height="140%"><feMorphology in="SourceAlpha" operator="dilate" radius="9" result="d"/><feGaussianBlur in="d" stdDeviation="1.4" result="db"/><feFlood flood-color="#ffffff"/><feComposite in2="db" operator="in" result="w"/><feGaussianBlur in="db" stdDeviation="6" result="sh"/><feOffset in="sh" dy="6" result="sho"/><feFlood flood-color="#000000" flood-opacity=".3"/><feComposite in2="sho" operator="in" result="shadow"/><feMerge><feMergeNode in="shadow"/><feMergeNode in="w"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
</defs>`;
  const rr = (x, y, w, h, r) => `M${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h - r}Q${x + w} ${y + h} ${x + w - r} ${y + h}H${x + r}Q${x} ${y + h} ${x} ${y + h - r}V${y + r}Q${x} ${y} ${x + r} ${y}Z`;
  // a surface: colour + light/shade + material texture (all follow the same outline)
  function S(d, fill, o = {}) {
    const g = o.g === undefined ? "lit" : o.g, t = o.t === undefined ? "fab" : o.t;
    return `<path d="${d}" fill="${fill}"/>` + (g ? `<path d="${d}" fill="url(#${g})"/>` : "") + (t ? `<path d="${d}" fill="#000" filter="url(#${t})" opacity="${o.top || 0.1}"/>` : "");
  }
  const tex = (x, y, w, h, id, op) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#000" filter="url(#${id})" opacity="${op}"/>`;
  const fold = (d, w = 16, o = 0.07) => `<path d="${d}" fill="none" stroke="#000" stroke-opacity="${o}" stroke-width="${w}" stroke-linecap="round" filter="url(#soft2)"/>`;
  const hi = (d, w = 10, o = 0.22) => `<path d="${d}" fill="none" stroke="#fff" stroke-opacity="${o}" stroke-width="${w}" stroke-linecap="round" filter="url(#soft2)"/>`;
  const stitch = (d, c) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="1.6" stroke-dasharray="5 5" stroke-linecap="round" opacity=".6"/>`;
  const bg = () => `<rect width="600" height="600" fill="url(#bgG)"/><path d="M-60 0H230L470 600H170Z" fill="#fff" opacity=".13" filter="url(#soft)"/><path d="M200 0H300L560 600H460Z" fill="#fff" opacity=".07" filter="url(#soft)"/>`;
  const vig = () => `<rect width="600" height="600" fill="url(#vig)" pointer-events="none"/>`;
  // soft ground shadow made of two layers (wide + tight contact shadow)
  const shadow = (cx, cy, rx, ry, o = 0.16) => `<ellipse cx="${cx + 8}" cy="${cy + 4}" rx="${rx * 1.06}" ry="${ry * 1.5}" fill="#000" opacity="${o}" filter="url(#soft)"/><ellipse cx="${cx}" cy="${cy}" rx="${rx * 0.9}" ry="${ry * 0.55}" fill="#000" opacity="${Math.min(0.5, o * 1.6)}" filter="url(#soft2)"/>`;
  const floor = (T, y) => `<rect x="0" y="${y}" width="600" height="${600 - y}" fill="${shade(T.b2, -0.1)}"/><rect x="0" y="${y}" width="600" height="${600 - y}" fill="#000" filter="url(#wood)" opacity=".16"/><rect x="0" y="${y}" width="600" height="3" fill="#fff" opacity=".4"/><rect x="0" y="${y + 3}" width="600" height="26" fill="url(#bgG)" opacity=".0"/><rect x="0" y="${y}" width="600" height="${600 - y}" fill="#000" opacity=".05"/>`;
  const glare = (d) => `<path d="${d}" fill="url(#gloss)" opacity=".55"/>`;

  function deco(T) {
    const c = T.acc, o = 0.22;
    switch (T.deco) {
      case "leaves":
        return `<g fill="${c}" opacity="${o}"><path d="M40 560 C20 500 60 470 110 470 C120 520 90 560 40 560Z"/><path d="M80 575 C70 530 100 505 140 510 C140 545 120 570 80 575Z"/><path d="M560 40 C580 100 540 130 490 130 C480 80 510 40 560 40Z"/><path d="M520 25 C530 70 500 95 460 90 C460 55 480 30 520 25Z"/></g>`;
      case "snow":
        return `<g fill="#fff" opacity=".7">${[[60, 70, 6], [120, 130, 4], [520, 90, 7], [470, 50, 4], [540, 520, 5], [80, 520, 6], [30, 300, 4], [570, 330, 5]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join("")}</g>`;
      case "hearts":
        return `<g fill="${c}" opacity=".25">${[[70, 80, 1], [520, 110, 1.4], [530, 520, 1], [60, 510, 1.3]].map(([x, y, s]) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 8 C-18 -8 -6 -22 0 -10 C6 -22 18 -8 0 8Z"/>`).join("")}</g>`;
      case "stars":
        return `<g fill="${c}" opacity=".3">${[[70, 80, 1], [520, 100, 1.3], [535, 515, 1], [65, 520, 1.2]].map(([x, y, s]) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 -14 L4 -4 L14 -4 L6 3 L9 13 L0 7 L-9 13 L-6 3 L-14 -4 L-4 -4Z"/>`).join("")}</g>`;
      case "waves":
        return `<g fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round" opacity=".25"><path d="M30 540 q20 -20 40 0 t40 0 t40 0"/><path d="M450 70 q20 -20 40 0 t40 0 t40 0"/></g>`;
      default:
        return `<g fill="${c}" opacity=".18" filter="url(#soft2)">${[[70, 80, 14], [530, 110, 9], [540, 520, 16], [60, 500, 8], [490, 40, 6]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join("")}</g>`;
    }
  }
  const end = () => vig();

  // ---------- scenes: (art, T) => inner markup ----------
  const SCENES = {
    tote: {
      name: "Tote bag",
      draw: (a, T) => { const d = "M150 185H450L458 515H142Z"; const dk = shade(T.surf, -0.2); return `${bg()}${deco(T)}${shadow(300, 520, 160, 12, 0.2)}
<path d="M226 195 C222 70 378 70 374 195" fill="none" stroke="${shade(T.surf, -0.28)}" stroke-width="20" stroke-linecap="round"/>
<path d="M226 195 C222 78 378 78 374 195" fill="none" stroke="${shade(T.surf, -0.06)}" stroke-width="15" stroke-linecap="round"/>
<path d="M226 195 C222 78 378 78 374 195" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="3" stroke-dasharray="7 6" stroke-linecap="round" transform="translate(0 -3)"/>
${S(d, T.surf)}
${fold("M175 215 Q215 360 182 505", 22, 0.07)}${fold("M410 240 Q380 380 430 500", 20, 0.07)}${hi("M250 230 Q270 340 240 480", 14, 0.2)}
<path d="M150 185H450L451 215H149Z" fill="${dk}" opacity=".35"/>${stitch("M152 208H448", dk)}${stitch("M147 497H453", dk)}
${a(205, 250, 190, 200)}${tex(205, 250, 190, 200, "fab", 0.07)}${end()}`; },
    },
    mug: {
      name: "Ceramic mug",
      draw: (a, T) => `${bg()}${floor(T, 470)}${deco(T)}${shadow(290, 480, 150, 12, 0.28)}
<path d="M392 290 C490 282 490 428 392 422" fill="none" stroke="${shade(T.surf, -0.25)}" stroke-width="30" stroke-linecap="round"/>
<path d="M392 290 C482 284 482 424 392 420" fill="none" stroke="${shade(T.surf, -0.02)}" stroke-width="24" stroke-linecap="round"/>
<path d="M392 290 C482 284 482 424 392 420" fill="none" stroke="url(#gloss)" stroke-width="8" stroke-linecap="round" opacity=".7"/>
<path d="M185 235 H395 V455 Q395 475 375 475 H205 Q185 475 185 455Z" fill="${T.surf}"/>
<path d="M185 235 H395 V455 Q395 475 375 475 H205 Q185 475 185 455Z" fill="url(#cyl)"/>
<ellipse cx="290" cy="236" rx="105" ry="16" fill="${shade(T.surf, -0.12)}"/>
<ellipse cx="290" cy="238" rx="96" ry="11" fill="#3b2418"/><ellipse cx="290" cy="236" rx="96" ry="9" fill="#5a3a26" opacity=".9"/>
<rect x="204" y="262" width="12" height="190" rx="6" fill="#fff" opacity=".6" filter="url(#soft2)"/>
${a(225, 285, 130, 140)}<path d="M185 235 H395 V455 Q395 475 375 475 H205 Q185 475 185 455Z" fill="url(#cyl)" opacity=".55"/>
<ellipse cx="290" cy="476" rx="92" ry="6" fill="#000" opacity=".18" filter="url(#soft2)"/>${end()}`,
    },
    frame: {
      name: "Framed print",
      draw: (a, T) => { const fr = T.frame || shade(T.acc, -0.35); return `${bg()}${deco(T)}
<rect x="152" y="122" width="320" height="380" fill="#000" opacity=".25" filter="url(#soft)"/>
<rect x="140" y="105" width="320" height="380" fill="${fr}"/>
<path d="M140 105H460L438 127H162Z" fill="#fff" opacity=".22"/><path d="M140 485H460L438 463H162Z" fill="#000" opacity=".28"/><path d="M140 105L162 127V463L140 485Z" fill="#fff" opacity=".1"/><path d="M460 105L438 127V463L460 485Z" fill="#000" opacity=".2"/>
<rect x="140" y="105" width="320" height="380" fill="#000" filter="url(#wood)" opacity=".15"/>
<rect x="162" y="127" width="276" height="336" fill="#fbfaf6"/>
<rect x="162" y="127" width="276" height="336" fill="#000" filter="url(#pap)" opacity=".12"/>
<path d="M162 127H438V140H175V463H162Z" fill="#000" opacity=".12"/>
${a(192, 170, 216, 250)}
<path d="M162 127H438V463H162Z" fill="url(#gloss)" opacity=".28"/><path d="M190 127L300 127L215 463L162 463L162 330Z" fill="#fff" opacity=".1"/>${end()}`; },
    },
    tshirt: {
      name: "T-shirt",
      draw: (a, T) => { const d = "M215 110 L148 145 L92 245 L150 282 L185 245 L185 510 L415 510 L415 245 L450 282 L508 245 L452 145 L385 110 Q300 170 215 110Z"; return `${bg()}${deco(T)}${shadow(300, 520, 160, 12, 0.18)}
${S(d, T.surf)}
${fold("M205 270 Q240 390 210 500", 24, 0.08)}${fold("M395 280 Q360 400 392 500", 22, 0.08)}${fold("M300 330 Q310 420 296 505", 18, 0.05)}${hi("M240 260 Q262 380 238 480", 16, 0.18)}
<path d="M185 245 L150 282 L92 245" fill="none" stroke="#000" stroke-opacity=".12" stroke-width="3"/><path d="M415 245 L450 282 L508 245" fill="none" stroke="#000" stroke-opacity=".12" stroke-width="3"/>
<path d="M215 110 Q300 170 385 110" fill="none" stroke="${shade(T.surf, -0.22)}" stroke-width="13" stroke-linecap="round"/>
<path d="M219 116 Q300 172 381 116" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="2" stroke-dasharray="6 5"/>
${stitch("M187 498H413", shade(T.surf, -0.3))}
${a(222, 235, 156, 180)}${tex(222, 235, 156, 180, "fab", 0.07)}${end()}`; },
    },
    card: {
      name: "Greeting card",
      draw: (a, T) => `${bg()}${deco(T)}
<g transform="rotate(-3 300 300)">
<rect x="172" y="108" width="280" height="400" rx="6" fill="#000" opacity=".3" filter="url(#soft)"/>
<rect x="160" y="90" width="280" height="400" rx="6" fill="#fffdf8"/>
<rect x="160" y="90" width="280" height="400" rx="6" fill="#000" filter="url(#pap)" opacity=".12"/>
<rect x="160" y="90" width="280" height="400" rx="6" fill="url(#lit)" opacity=".5"/>
${a(200, 130, 200, 210)}
<rect x="228" y="372" width="144" height="10" rx="5" fill="${shade(T.acc, 0.3)}"/>
<rect x="254" y="396" width="92" height="8" rx="4" fill="${shade(T.acc, 0.5)}"/>
<rect x="262" y="440" width="76" height="8" rx="4" fill="${shade(T.acc, 0.5)}"/>
<path d="M160 90H165V490H160Z" fill="#000" opacity=".1"/></g>
<g transform="translate(405 470) rotate(12)"><rect width="110" height="70" fill="#000" opacity=".2" filter="url(#soft2)" transform="translate(4 6)"/><rect width="110" height="70" rx="3" fill="${shade(T.surf, -0.04)}"/><rect x="10" y="12" width="70" height="6" rx="3" fill="${shade(T.acc, 0.2)}"/></g>${end()}`,
    },
    phone: {
      name: "Phone case",
      draw: (a, T) => { const d = rr(200, 60, 200, 440, 42); return `${bg()}${deco(T)}${shadow(300, 525, 120, 12, 0.25)}
<path d="${rr(194, 54, 212, 452, 48)}" fill="#1b1b1e"/>
${S(d, T.surf, { t: "fab", top: 0.12 })}
${a(225, 195, 150, 200)}
<path d="${rr(222, 82, 74, 74, 20)}" fill="#202024"/><path d="${rr(222, 82, 74, 74, 20)}" fill="url(#gloss)" opacity=".3"/>
<circle cx="245" cy="106" r="14" fill="#0b0b0d" stroke="#6a6a72" stroke-width="3"/><circle cx="245" cy="106" r="6" fill="#26304a"/><circle cx="273" cy="134" r="14" fill="#0b0b0d" stroke="#6a6a72" stroke-width="3"/><circle cx="273" cy="134" r="6" fill="#26304a"/><circle cx="275" cy="102" r="4" fill="#f7e9b5"/>
<path d="${d}" fill="url(#gloss)" opacity=".4"/><rect x="197" y="180" width="4" height="50" rx="2" fill="#000" opacity=".4"/>${end()}`; },
    },
    sticker: {
      name: "Die-cut sticker",
      draw: (a, T) => `${bg()}${deco(T)}
<g transform="rotate(-6 300 300)" filter="url(#stk)">${a(150, 140, 300, 300)}</g>
<path d="M430 388 Q470 372 486 408 Q470 420 452 414Z" fill="#fff" opacity=".85" transform="rotate(-6 300 300)"/>${end()}`,
    },
    pillow: {
      name: "Cushion",
      draw: (a, T) => { const d = "M115 150 Q300 112 485 150 Q520 300 485 450 Q300 488 115 450 Q80 300 115 150Z"; return `${bg()}${floor(T, 500)}${deco(T)}${shadow(300, 505, 200, 14, 0.24)}
${S(d, T.surf)}
${fold("M130 160 Q200 300 130 440", 30, 0.09)}${fold("M470 160 Q400 300 470 440", 30, 0.1)}${fold("M120 300 Q300 340 480 300", 26, 0.05)}${hi("M200 150 Q150 300 200 450", 22, 0.16)}
<path d="M135 170 Q300 140 465 170" fill="none" stroke="${shade(T.surf, -0.2)}" stroke-width="2.5" stroke-dasharray="3 7" stroke-linecap="round"/>
<path d="M135 432 Q300 462 465 432" fill="none" stroke="${shade(T.surf, -0.2)}" stroke-width="2.5" stroke-dasharray="3 7" stroke-linecap="round"/>
${a(210, 205, 180, 190)}${tex(210, 205, 180, 190, "fab", 0.07)}${end()}`; },
    },
    notebook: {
      name: "Notebook",
      draw: (a, T) => `${bg()}${floor(T, 480)}${deco(T)}
<rect x="184" y="86" width="260" height="420" rx="12" fill="#000" opacity=".28" filter="url(#soft)"/>
<path d="${rr(170, 70, 260, 420, 12)}" fill="#fff" opacity=".9"/><path d="M426 82H436V478H426Z" fill="#eee"/><path d="M430 90H438V484H430Z" fill="#ddd"/>
${S(rr(170, 70, 258, 420, 12), T.surf, { t: "pap", top: 0.2 })}
<rect x="170" y="70" width="28" height="420" rx="12" fill="${shade(T.surf, -0.2)}"/><rect x="196" y="70" width="3" height="420" fill="#000" opacity=".16"/><rect x="190" y="70" width="4" height="420" fill="#fff" opacity=".25"/>
<rect x="408" y="70" width="12" height="420" fill="${T.acc}" opacity=".85"/><rect x="408" y="70" width="3" height="420" fill="#fff" opacity=".3"/>
${a(215, 140, 180, 190)}
<rect x="235" y="370" width="140" height="12" rx="6" fill="${shade(T.surf, -0.16)}"/>
<g transform="translate(470 360) rotate(24)"><rect width="14" height="200" rx="6" fill="#000" opacity=".2" filter="url(#soft2)" transform="translate(5 7)"/><rect width="14" height="190" rx="6" fill="${T.acc}"/><rect width="14" height="190" rx="6" fill="url(#cyl)"/><path d="M0 190H14L7 212Z" fill="#e8c9a0"/></g>${end()}`,
    },
    poster: {
      name: "Wall poster",
      draw: (a, T) => `${bg()}${deco(T)}
<rect x="162" y="90" width="300" height="400" fill="#000" opacity=".26" filter="url(#soft)"/>
<rect x="150" y="70" width="300" height="400" fill="#fff"/>
<rect x="150" y="70" width="300" height="400" fill="#000" filter="url(#pap)" opacity=".1"/>
<path d="M150 70H450V470Q300 440 150 470Z" fill="url(#lit)" opacity=".45"/>
<rect x="135" y="62" width="52" height="20" fill="#f1e3a8" opacity=".85" transform="rotate(-20 160 72)"/>
<rect x="413" y="62" width="52" height="20" fill="#f1e3a8" opacity=".85" transform="rotate(20 440 72)"/>
${a(185, 105, 230, 280)}
<rect x="240" y="418" width="120" height="8" rx="4" fill="${shade(T.acc, 0.4)}"/>
<rect x="40" y="505" width="520" height="14" rx="4" fill="${shade(T.b2, -0.22)}"/><rect x="40" y="505" width="520" height="3" fill="#fff" opacity=".35"/>
<path d="M480 505 L488 436 Q500 424 512 436 L520 505Z" fill="${T.acc}" opacity=".7"/><path d="M488 505 L494 440 Q500 434 502 440 L500 505Z" fill="#fff" opacity=".2"/>
<ellipse cx="500" cy="412" rx="9" ry="9" fill="#2f6b3a" opacity=".8"/>${end()}`,
    },
    sign: {
      name: "Wooden sign",
      draw: (a, T) => `${bg()}${deco(T)}${shadow(300, 480, 200, 12, 0.22)}
<path d="M130 185 Q300 55 470 185" fill="none" stroke="#6e5232" stroke-width="5" stroke-linecap="round"/>
<rect x="104" y="158" width="400" height="310" rx="14" fill="#000" opacity=".22" filter="url(#soft2)"/>
${S(rr(100, 150, 400, 310, 14), "#dcbd90", { g: "lit", t: "wood", top: 0.55 })}
<g stroke="#8d6c41" stroke-width="2.2" opacity=".5" fill="none"><path d="M100 215 Q300 200 500 218"/><path d="M100 285 Q300 300 500 282"/><path d="M100 355 Q300 342 500 358"/><path d="M100 415 Q300 425 500 410"/></g>
<path d="${rr(100, 150, 400, 310, 14)}" fill="none" stroke="#000" stroke-opacity=".25" stroke-width="3"/>
<circle cx="130" cy="182" r="8" fill="#5f4527"/><circle cx="128" cy="180" r="3" fill="#a98757"/><circle cx="470" cy="182" r="8" fill="#5f4527"/><circle cx="468" cy="180" r="3" fill="#a98757"/>
${a(165, 205, 270, 215)}${end()}`,
    },
    bodysuit: {
      name: "Baby bodysuit",
      draw: (a, T) => { const d = "M225 100 Q300 160 375 100 L445 140 L495 215 L432 245 L405 225 L405 350 Q405 425 372 445 L372 520 L328 520 L300 482 L272 520 L228 520 L228 445 Q195 425 195 350 L195 225 L168 245 L105 215 L155 140Z"; return `${bg()}${deco(T)}${shadow(300, 530, 140, 11, 0.2)}
${S(d, T.surf)}
${fold("M215 250 Q235 380 232 440", 18, 0.08)}${fold("M385 250 Q365 380 368 440", 18, 0.08)}${hi("M250 230 Q262 330 252 420", 12, 0.2)}
<path d="M225 100 Q300 160 375 100" fill="none" stroke="${shade(T.surf, -0.24)}" stroke-width="11" stroke-linecap="round"/>
<path d="M272 520 L300 482 L328 520" fill="none" stroke="${shade(T.surf, -0.3)}" stroke-width="6" stroke-linejoin="round"/>
<circle cx="285" cy="502" r="6" fill="#d9d9de" stroke="#9a9aa2"/><circle cx="315" cy="502" r="6" fill="#d9d9de" stroke="#9a9aa2"/>
${a(240, 215, 120, 130)}${tex(240, 215, 120, 130, "fab", 0.07)}${end()}`; },
    },
    invitation: {
      name: "Invitation",
      draw: (a, T) => `${bg()}${deco(T)}
<rect x="120" y="270" width="380" height="240" rx="8" fill="#000" opacity=".25" filter="url(#soft)"/>
<rect x="110" y="250" width="380" height="240" rx="8" fill="${shade(T.surf, -0.1)}"/>
<g transform="rotate(-2 300 260)"><rect x="176" y="92" width="260" height="360" rx="5" fill="#000" opacity=".2" filter="url(#soft2)"/>
<rect x="170" y="80" width="260" height="360" rx="5" fill="#fffdf8"/><rect x="170" y="80" width="260" height="360" fill="#000" filter="url(#pap)" opacity=".13"/>
<rect x="178" y="88" width="244" height="344" rx="3" fill="none" stroke="${T.acc}" stroke-opacity=".5" stroke-width="1.5"/>
${a(205, 115, 190, 170)}
<rect x="225" y="318" width="150" height="10" rx="5" fill="${shade(T.acc, 0.3)}"/>
<rect x="250" y="342" width="100" height="8" rx="4" fill="${shade(T.acc, 0.5)}"/>
<rect x="255" y="378" width="90" height="8" rx="4" fill="${shade(T.acc, 0.5)}"/></g>
<path d="M110 250 L300 400 L490 250 L490 482 Q490 490 482 490 L118 490 Q110 490 110 482Z" fill="${T.surf}"/>
<path d="M110 250 L300 400 L490 250 L490 482 Q490 490 482 490 L118 490 Q110 490 110 482Z" fill="url(#lit)"/>
<path d="M110 250 L300 400 L490 250" fill="none" stroke="#000" stroke-opacity=".15" stroke-width="2"/>
<path d="M110 490 L240 380 M490 490 L360 380" stroke="#000" stroke-opacity=".1" stroke-width="2" fill="none"/>
<circle cx="300" cy="402" r="20" fill="${T.acc}"/><circle cx="300" cy="402" r="20" fill="url(#lit)"/><circle cx="300" cy="402" r="11" fill="none" stroke="#fff" stroke-opacity=".4" stroke-width="2"/>${end()}`,
    },
    candle: {
      name: "Candle jar",
      draw: (a, T) => `${bg()}${floor(T, 478)}${deco(T)}${shadow(300, 486, 140, 12, 0.28)}
<path d="${rr(190, 205, 220, 270, 30)}" fill="#fff" opacity=".55"/>
<path d="${rr(196, 245, 208, 224, 26)}" fill="${shade(T.surf, -0.03)}"/><path d="${rr(196, 245, 208, 224, 26)}" fill="url(#cyl)"/>
<rect x="296" y="200" width="8" height="22" rx="3" fill="#2a2a2a"/><path d="M300 150 Q316 178 300 200 Q284 178 300 150Z" fill="#ffb347" opacity=".95" filter="url(#soft2)"/><path d="M300 164 Q308 182 300 198 Q292 182 300 164Z" fill="#fff3c4"/>
<rect x="198" y="205" width="204" height="40" rx="8" fill="${shade(T.acc, -0.1)}" opacity="0"/>
<path d="${rr(190, 205, 220, 270, 30)}" fill="none" stroke="${shade(T.surf, -0.2)}" stroke-width="3" opacity=".6"/>
<path d="${rr(190, 205, 220, 270, 30)}" fill="url(#gloss)" opacity=".4"/>
<rect x="198" y="205" width="204" height="40" rx="6" fill="#e8d9b8" opacity=".9"/>
<rect x="215" y="285" width="170" height="150" rx="6" fill="#fffdf8"/><rect x="215" y="285" width="170" height="150" rx="6" fill="#000" filter="url(#pap)" opacity=".12"/>
${a(240, 300, 120, 120)}
<rect x="205" y="260" width="10" height="190" rx="5" fill="#fff" opacity=".45" filter="url(#soft2)"/>${end()}`,
    },
    laptop: {
      name: "Laptop",
      draw: (a, T) => `${bg()}${floor(T, 440)}${deco(T)}${shadow(300, 436, 260, 12, 0.3)}
<path d="${rr(120, 105, 360, 262, 14)}" fill="#b9bdc4"/><path d="${rr(120, 105, 360, 262, 14)}" fill="url(#lit)"/>
<path d="M75 372 H525 L508 408 Q503 420 490 420 H110 Q97 420 92 408Z" fill="#a4a8b0"/><path d="M75 372 H525 L522 380 H78Z" fill="#fff" opacity=".5"/>
<rect x="255" y="372" width="90" height="8" rx="4" fill="#8b9097"/>
<g transform="rotate(-5 300 235)" filter="url(#stk)">${a(205, 150, 190, 170)}</g>
<ellipse cx="300" cy="125" rx="3" ry="3" fill="#2a2a2a" opacity=".5"/>
<path d="${rr(120, 105, 360, 262, 14)}" fill="url(#gloss)" opacity=".18"/>
<circle cx="150" cy="330" r="16" fill="${T.acc}" opacity=".9"/><rect x="420" y="140" width="40" height="22" rx="11" fill="${shade(T.acc, 0.3)}"/>${end()}`,
    },
    canvas: {
      name: "Canvas art",
      draw: (a, T) => `${bg()}${deco(T)}
<rect x="168" y="122" width="300" height="300" fill="#000" opacity=".28" filter="url(#soft)"/>
<rect x="150" y="100" width="300" height="300" fill="#fff"/>
${tex(150, 100, 300, 300, "fab", 0.1)}
<path d="M450 100 L472 116 L472 416 L450 400Z" fill="#cfcbc1"/><path d="M450 100 L472 116 L472 416 L450 400Z" fill="url(#cyl)" opacity=".3"/>
<path d="M150 400 L450 400 L472 416 L170 416Z" fill="#bdb9ae"/>
<rect x="85" y="445" width="430" height="95" rx="28" fill="${shade(T.surf, -0.12)}"/><rect x="85" y="445" width="430" height="95" rx="28" fill="url(#lit)"/>
<rect x="105" y="410" width="390" height="70" rx="26" fill="${shade(T.surf, -0.04)}"/><rect x="105" y="410" width="390" height="70" rx="26" fill="url(#lit)"/>
<circle cx="170" cy="445" r="30" fill="${T.acc}" opacity=".65"/><rect x="400" y="418" width="60" height="50" rx="14" fill="${shade(T.acc, 0.35)}"/>
${a(185, 135, 230, 230)}<rect x="150" y="100" width="300" height="300" fill="url(#lit)" opacity=".4"/>${end()}`,
    },
    pouch: {
      name: "Zip pouch",
      draw: (a, T) => { const d = rr(115, 195, 370, 290, 30); return `${bg()}${floor(T, 490)}${deco(T)}${shadow(300, 492, 200, 12, 0.28)}
${S(d, T.surf)}
${fold("M130 240 Q150 360 140 470", 22, 0.07)}${fold("M470 240 Q452 360 462 470", 22, 0.08)}${hi("M200 235 Q215 350 205 470", 16, 0.15)}
<path d="M115 225 Q115 195 145 195 H455 Q485 195 485 225Z" fill="${shade(T.surf, -0.15)}"/>
<rect x="140" y="205" width="320" height="8" rx="4" fill="#2a2a2a" opacity=".4"/>
<path d="M150 209H450" stroke="#c9ccd2" stroke-width="3" stroke-dasharray="3 3"/>
<rect x="424" y="202" width="26" height="14" rx="4" fill="#c0c3c9"/><rect x="418" y="214" width="14" height="38" rx="7" fill="${T.acc}"/><rect x="418" y="214" width="14" height="38" rx="7" fill="url(#cyl)"/>
${stitch("M122 468H478", shade(T.surf, -0.3))}
${a(205, 255, 190, 190)}${tex(205, 255, 190, 190, "fab", 0.07)}${end()}`; },
    },
    coasters: {
      name: "Coasters",
      draw: (a, T) => `${bg()}${floor(T, 160)}${deco(T)}${shadow(240, 478, 135, 12, 0.28)}${shadow(372, 412, 135, 12, 0.28)}
<circle cx="235" cy="350" r="125" fill="${shade(T.surf, -0.2)}" transform="translate(0 6)"/><circle cx="235" cy="350" r="125" fill="${shade(T.surf, -0.04)}"/>
<circle cx="365" cy="285" r="125" fill="${shade(T.surf, -0.2)}" transform="translate(0 6)"/><circle cx="365" cy="285" r="125" fill="${T.surf}"/>
<circle cx="235" cy="350" r="125" fill="url(#lit)"/><circle cx="365" cy="285" r="125" fill="url(#lit)"/>
<circle cx="235" cy="350" r="125" fill="#000" filter="url(#pap)" opacity=".12"/><circle cx="365" cy="285" r="125" fill="#000" filter="url(#pap)" opacity=".12"/>
<circle cx="235" cy="350" r="118" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="2"/><circle cx="365" cy="285" r="118" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="2"/>
${a(175, 290, 120, 120)}${a(305, 225, 120, 120)}${end()}`,
    },
    decal: {
      name: "Wall decal",
      draw: (a, T) => `${bg()}${deco(T)}
<rect x="0" y="470" width="600" height="130" fill="${shade(T.b2, -0.12)}"/><rect x="0" y="466" width="600" height="6" fill="#fff" opacity=".55"/>
<rect x="0" y="472" width="600" height="14" fill="#000" opacity=".1" filter="url(#soft2)"/>
${shadow(300, 500, 230, 10, 0.2)}
${S(rr(80, 400, 440, 100, 30), shade(T.surf, -0.08))}${S(rr(100, 360, 400, 70, 28), shade(T.surf, -0.02))}
<circle cx="170" cy="395" r="30" fill="${T.acc}" opacity=".6"/><circle cx="430" cy="395" r="30" fill="${shade(T.acc, 0.3)}"/>
<g opacity=".95" transform="translate(4 6)" filter="url(#soft2)"><g opacity=".25">${a(165, 55, 270, 270)}</g></g>
<g opacity=".97">${a(165, 55, 270, 270)}</g>${end()}`,
    },
    tumbler: {
      name: "Tumbler",
      draw: (a, T) => { const d = "M212 158 H388 L366 502 Q366 518 350 518 H250 Q234 518 234 502Z"; return `${bg()}${floor(T, 515)}${deco(T)}${shadow(300, 522, 105, 11, 0.3)}
<rect x="296" y="40" width="12" height="100" rx="6" fill="${T.acc}" transform="rotate(8 302 140)"/><rect x="296" y="40" width="5" height="100" rx="3" fill="#fff" opacity=".35" transform="rotate(8 302 140)"/>
<path d="${d}" fill="${T.surf}"/><path d="${d}" fill="url(#cyl)"/>
<ellipse cx="300" cy="518" rx="50" ry="5" fill="#000" opacity=".2"/>
<rect x="204" y="118" width="192" height="44" rx="12" fill="${shade(T.acc, -0.12)}"/><rect x="204" y="118" width="192" height="44" rx="12" fill="url(#cyl)"/>
<ellipse cx="300" cy="120" rx="96" ry="9" fill="${shade(T.acc, 0.1)}"/>
<rect x="244" y="175" width="10" height="320" rx="5" fill="#fff" opacity=".5" filter="url(#soft2)"/>
${a(246, 235, 108, 170)}<path d="${d}" fill="url(#cyl)" opacity=".5"/>${end()}`; },
    },
  };

  // ---------- category collections: 6 scenes + theme [bg1, bg2, product colour, accent, decoration] ----------
  const th = (b1, b2, surf, acc, deco, frame) => ({ b1, b2, surf, acc, deco, frame });
  const COLLECTIONS = {
    "Floral & Flowers": { scenes: ["tote", "mug", "frame", "card", "candle", "pillow"], theme: th("#fcefea", "#f6dcd5", "#fffaf3", "#e59a9a", "leaves", "#7b5a4a") },
    "Nature & Plants": { scenes: ["tote", "tumbler", "poster", "sign", "canvas", "mug"], theme: th("#ecf3e7", "#d7e5d0", "#f7f4e8", "#6b9a6e", "leaves", "#4d6a50") },
    "Animals & Pets": { scenes: ["bodysuit", "tote", "mug", "sticker", "pillow", "poster"], theme: th("#fdf1e3", "#f7dfc2", "#fff8ee", "#e3995a", "dots") },
    "Butterflies & Insects": { scenes: ["frame", "tumbler", "card", "sticker", "tshirt", "canvas"], theme: th("#f1ecf8", "#ded3f0", "#fbf8ff", "#a58ad6", "stars", "#6a5890") },
    "Christmas & Holidays": { scenes: ["mug", "tote", "card", "pillow", "sign", "pouch"], theme: th("#f6ebe4", "#ecd5c9", "#fbf6ee", "#c0463b", "snow") },
    "Halloween": { scenes: ["tshirt", "tote", "sticker", "mug", "sign", "poster"], theme: th("#f5e8d8", "#e9cfb0", "#faf1e3", "#e47a2e", "stars") },
    "Easter & Seasonal": { scenes: ["card", "tote", "mug", "sign", "pillow", "decal"], theme: th("#f4f6e4", "#e1ecc9", "#fffdf2", "#9cc46b", "dots") },
    "Love & Wedding": { scenes: ["invitation", "card", "frame", "candle", "tote", "pillow"], theme: th("#fbeeee", "#f3d8da", "#fffaf6", "#d98c93", "hearts", "#b89a6a") },
    "Family & Mom Life": { scenes: ["tshirt", "mug", "tote", "sign", "frame", "tumbler"], theme: th("#fdf0e6", "#f6dcc8", "#fff9f1", "#e49a78", "hearts") },
    "Quotes & Typography": { scenes: ["poster", "sign", "mug", "tshirt", "notebook", "decal"], theme: th("#f2f1ec", "#e1dfd6", "#fbfaf6", "#8c8a80", "dots", "#2a2a2a") },
    "Business & Profession": { scenes: ["notebook", "laptop", "mug", "tote", "card", "phone"], theme: th("#edf1f5", "#d8e0e9", "#f8fafc", "#5b7a99", "dots", "#34495e") },
    "Education & Teachers": { scenes: ["tote", "notebook", "mug", "poster", "tshirt", "pouch"], theme: th("#fbf4de", "#f2e4b5", "#fffdf4", "#5b8ccf", "stars") },
    "Sports & Fitness": { scenes: ["tshirt", "tumbler", "tote", "sticker", "pouch", "poster"], theme: th("#e8f3f2", "#cfe6e3", "#f7fcfb", "#2f9a8f", "waves") },
    "Food & Drinks": { scenes: ["mug", "tote", "sign", "coasters", "poster", "tumbler"], theme: th("#fcefe6", "#f5d9c7", "#fff8f1", "#d9573d", "dots") },
    "Travel & Adventure": { scenes: ["laptop", "tumbler", "sticker", "tote", "canvas", "poster"], theme: th("#e9f2f8", "#d0e4f1", "#f8fbfd", "#4a91c2", "waves") },
    "Retro & Vintage": { scenes: ["poster", "mug", "sign", "tshirt", "notebook", "coasters"], theme: th("#f6eed8", "#ecdcb2", "#fdf8e8", "#d49a2f", "dots", "#6b4a2b") },
    "Boho & Cottagecore": { scenes: ["tote", "candle", "frame", "pillow", "sign", "canvas"], theme: th("#f6ece1", "#ead7c0", "#fcf6ec", "#c4825a", "leaves", "#a2703f") },
    "Western & Cowboy": { scenes: ["sign", "tshirt", "mug", "tote", "decal", "poster"], theme: th("#f3e8da", "#e3cfb3", "#faf2e4", "#a8703d", "stars", "#6b4527") },
    "Faith & Religious": { scenes: ["frame", "sign", "notebook", "card", "canvas", "tote"], theme: th("#f3f1ec", "#e3dfd5", "#fcfbf7", "#b19a6b", "stars", "#8b7a55") },
    "Hobbies & Lifestyle": { scenes: ["tote", "mug", "laptop", "phone", "tumbler", "sticker"], theme: th("#e9f5ef", "#d0e8dc", "#f8fdfa", "#4fa882", "dots") },
    default: { scenes: ["tote", "mug", "frame", "tshirt", "card", "sticker"], theme: th("#f1f4f2", "#dde5e0", "#fbfcfb", "#5ba084", "dots") },
  };

  function collectionFor(category) {
    const key = Object.keys(COLLECTIONS).find((k) => k.toLowerCase() === String(category || "").trim().toLowerCase());
    return COLLECTIONS[key || "default"];
  }

  // Returns [{ id, name, svg }] : exactly `count` finished mockup images (as SVG text).
  function render(svgText, category, count) {
    const root = prepare(svgText);
    if (!root) return [];
    const art = artMaker(root);
    const col = collectionFor(category);
    const T = col.theme;
    return col.scenes.slice(0, count || 6).map((id) => {
      const sc = SCENES[id];
      const inner = sc.draw(art, T);
      const svg = `<svg xmlns="${NS}" viewBox="0 0 600 600" width="600" height="600" style="--b1:${T.b1};--b2:${T.b2}">${DEFS.replace(/var\(--b1\)/g, T.b1).replace(/var\(--b2\)/g, T.b2)}${inner}</svg>`;
      return { id, name: sc.name, svg };
    });
  }

  // ---------- UI: tiles + lightbox + PNG download (shared by the design page and the tool) ----------
  const urls = [];
  const blobUrl = (svg) => { const u = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" })); urls.push(u); return u; };

  function toPng(svg, size) {
    return new Promise((resolve, reject) => {
      const im = new Image();
      im.onload = () => {
        const c = document.createElement("canvas"); c.width = c.height = size;
        c.getContext("2d").drawImage(im, 0, 0, size, size);
        c.toBlob((b) => (b ? resolve(b) : reject(new Error("png"))), "image/png");
      };
      im.onerror = () => reject(new Error("load"));
      im.src = blobUrl(svg);
    });
  }
  function save(blob, name) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  }

  let lb;
  function lightbox(item, name) {
    if (!lb) {
      lb = document.createElement("div");
      lb.className = "mk-lb"; lb.hidden = true; lb.setAttribute("role", "dialog"); lb.setAttribute("aria-modal", "true");
      lb.innerHTML = '<div class="mk-lb-in"><button type="button" class="mk-x" aria-label="Close">×</button><img alt=""><div class="mk-lb-bar"><b></b><button type="button" class="btn small mk-dl">Download PNG</button></div></div>';
      document.body.append(lb);
      lb.addEventListener("click", (e) => { if (e.target === lb || e.target.classList.contains("mk-x")) lb.hidden = true; });
      document.addEventListener("keydown", (e) => { if (e.key === "Escape") lb.hidden = true; });
    }
    lb.querySelector("img").src = blobUrl(item.svg);
    lb.querySelector("img").alt = item.name + " mockup";
    lb.querySelector("b").textContent = item.name;
    lb.querySelector(".mk-dl").onclick = async () => { try { save(await toPng(item.svg, 1400), (name || "design") + "-" + item.id + "-mockup.png"); } catch (e) {} };
    lb.hidden = false;
  }

  // Draws the tiles. Returns update(newItems) which swaps the pictures in place (used for live colour changes).
  function mount(grid, items, name) {
    grid.replaceChildren();
    let cur = items;
    const imgs = items.map((it, i) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "mk-tile"; b.title = it.name + " mockup";
      const im = document.createElement("img");
      im.src = blobUrl(it.svg); im.alt = (name || "Design") + " on a " + it.name.toLowerCase() + " mockup"; im.loading = "lazy"; im.width = 600; im.height = 600;
      const cap = document.createElement("span"); cap.textContent = it.name;
      b.append(im, cap);
      b.addEventListener("click", () => lightbox(cur[i], name));
      grid.append(b);
      return im;
    });
    return (next) => { cur = next; next.forEach((it, i) => { if (imgs[i]) imgs[i].src = blobUrl(it.svg); }); while (urls.length > 40) URL.revokeObjectURL(urls.shift()); };
  }

  window.ERAMockups = { render, mount, collectionFor, categories: () => Object.keys(COLLECTIONS).filter((k) => k !== "default"), scenes: SCENES, toPng, save };

  // ---------- auto-start on a design page: <section id="mockups" data-src="..." data-cat="..." data-name="..."> ----------
  // When the colour editor changes the design it fires "svgeditor:change"; the mockups then repaint in real time.
  const sec = document.getElementById("mockups");
  if (sec && sec.dataset.src) {
    let latest = null, update = null, timer = 0;
    const paint = (text) => {
      const items = render(text, sec.dataset.cat, 6);
      if (!items.length) return;
      if (update) update(items); else update = mount(sec.querySelector(".mk-grid"), items, sec.dataset.name);
    };
    window.addEventListener("svgeditor:change", (e) => {
      latest = e.detail && e.detail.svg;
      if (!update || !latest) return; // not started yet: the first paint will use `latest`
      clearTimeout(timer);
      timer = setTimeout(() => paint(latest), 120);
    });
    const start = () => {
      (latest ? Promise.resolve(latest) : fetch(sec.dataset.src).then((r) => (r.ok ? r.text() : Promise.reject())))
        .then((t) => paint(latest || t))
        .catch(() => { sec.hidden = true; });
    };
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); start(); } }, { rootMargin: "400px" });
      io.observe(sec);
    } else start();
  }
})();
