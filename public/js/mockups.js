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
<filter id="soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="9"/></filter>
<filter id="stk" x="-20%" y="-20%" width="140%" height="140%"><feMorphology in="SourceAlpha" operator="dilate" radius="9" result="d"/><feGaussianBlur in="d" stdDeviation="1.4" result="db"/><feFlood flood-color="#ffffff"/><feComposite in2="db" operator="in" result="w"/><feGaussianBlur in="db" stdDeviation="6" result="sh"/><feOffset in="sh" dy="6" result="sho"/><feFlood flood-color="#000000" flood-opacity=".28"/><feComposite in2="sho" operator="in" result="shadow"/><feMerge><feMergeNode in="shadow"/><feMergeNode in="w"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
<linearGradient id="shine" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".0"/><stop offset=".5" stop-color="#fff" stop-opacity=".22"/><stop offset="1" stop-color="#000" stop-opacity=".07"/></linearGradient>
</defs>`;
  const bg = () => `<rect width="600" height="600" fill="url(#bgG)"/>`;
  const shadow = (cx, cy, rx, ry, o = 0.16) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#000" opacity="${o}" filter="url(#soft)"/>`;
  const floor = (T, y) => `<rect x="0" y="${y}" width="600" height="${600 - y}" fill="${shade(T.b2, -0.07)}"/>`;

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
        return `<g fill="${c}" opacity=".18">${[[70, 80, 14], [530, 110, 9], [540, 520, 16], [60, 500, 8], [490, 40, 6]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join("")}</g>`;
    }
  }

  // ---------- scenes: (art, T) => inner markup ----------
  const SCENES = {
    tote: {
      name: "Tote bag",
      draw: (a, T) => `${bg()}${deco(T)}${shadow(300, 520, 150, 14)}
<path d="M232 195 C232 80 368 80 368 195" fill="none" stroke="${shade(T.surf, -0.16)}" stroke-width="14" stroke-linecap="round"/>
<rect x="150" y="185" width="300" height="330" rx="8" fill="${T.surf}"/>
<rect x="150" y="185" width="300" height="330" rx="8" fill="url(#shine)"/>
<rect x="150" y="492" width="300" height="3" fill="${shade(T.surf, -0.15)}"/>
${a(205, 255, 190, 200)}`,
    },
    mug: {
      name: "Ceramic mug",
      draw: (a, T) => `${bg()}${floor(T, 470)}${deco(T)}${shadow(290, 480, 140, 12, 0.2)}
<path d="M392 285 C478 280 478 420 392 420" fill="none" stroke="${shade(T.surf, -0.06)}" stroke-width="26" stroke-linecap="round"/>
<rect x="185" y="235" width="210" height="240" rx="24" fill="${T.surf}"/>
<ellipse cx="290" cy="236" rx="105" ry="15" fill="${shade(T.surf, -0.1)}"/>
<rect x="206" y="256" width="14" height="200" rx="7" fill="#fff" opacity=".5"/>
<rect x="185" y="235" width="210" height="240" rx="24" fill="url(#shine)"/>
${a(225, 285, 130, 140)}`,
    },
    frame: {
      name: "Framed print",
      draw: (a, T) => `${bg()}${deco(T)}
<rect x="152" y="122" width="320" height="380" fill="#000" opacity=".16" filter="url(#soft)"/>
<rect x="140" y="105" width="320" height="380" fill="${T.frame || shade(T.acc, -0.35)}"/>
<rect x="162" y="127" width="276" height="336" fill="#fbfaf6"/>
<rect x="162" y="127" width="276" height="336" fill="none" stroke="#000" stroke-opacity=".06" stroke-width="3"/>
${a(192, 170, 216, 250)}`,
    },
    tshirt: {
      name: "T-shirt",
      draw: (a, T) => `${bg()}${deco(T)}${shadow(300, 520, 150, 12, 0.14)}
<path d="M215 110 L148 145 L92 245 L150 282 L185 245 L185 510 L415 510 L415 245 L450 282 L508 245 L452 145 L385 110 Q300 170 215 110Z" fill="${T.surf}"/>
<path d="M215 110 L148 145 L92 245 L150 282 L185 245 L185 510 L415 510 L415 245 L450 282 L508 245 L452 145 L385 110 Q300 170 215 110Z" fill="url(#shine)"/>
<path d="M215 110 Q300 170 385 110" fill="none" stroke="${shade(T.surf, -0.18)}" stroke-width="9" stroke-linecap="round"/>
${a(222, 235, 156, 180)}`,
    },
    card: {
      name: "Greeting card",
      draw: (a, T) => `${bg()}${deco(T)}
<g transform="rotate(-3 300 300)">
<rect x="168" y="106" width="280" height="400" rx="6" fill="#000" opacity=".16" filter="url(#soft)"/>
<rect x="160" y="90" width="280" height="400" rx="6" fill="#fffdf8"/>
${a(200, 130, 200, 210)}
<rect x="228" y="372" width="144" height="10" rx="5" fill="${shade(T.acc, 0.3)}"/>
<rect x="254" y="396" width="92" height="8" rx="4" fill="${shade(T.acc, 0.5)}"/>
<rect x="262" y="440" width="76" height="8" rx="4" fill="${shade(T.acc, 0.5)}"/>
</g>`,
    },
    phone: {
      name: "Phone case",
      draw: (a, T) => `${bg()}${deco(T)}${shadow(300, 520, 120, 12, 0.18)}
<rect x="200" y="60" width="200" height="440" rx="42" fill="${T.surf}"/>
<rect x="200" y="60" width="200" height="440" rx="42" fill="url(#shine)"/>
<rect x="222" y="82" width="66" height="66" rx="18" fill="#2a2a2e"/>
<circle cx="242" cy="102" r="12" fill="#111" stroke="#555" stroke-width="3"/><circle cx="268" cy="128" r="12" fill="#111" stroke="#555" stroke-width="3"/>
${a(225, 195, 150, 200)}`,
    },
    sticker: {
      name: "Die-cut sticker",
      draw: (a, T) => `${bg()}${deco(T)}
<g transform="rotate(-6 300 300)" filter="url(#stk)">${a(150, 150, 300, 300)}</g>`,
    },
    pillow: {
      name: "Cushion",
      draw: (a, T) => `${bg()}${floor(T, 500)}${deco(T)}${shadow(300, 505, 190, 14, 0.16)}
<path d="M115 150 Q300 118 485 150 Q515 300 485 450 Q300 482 115 450 Q85 300 115 150Z" fill="${T.surf}"/>
<path d="M115 150 Q300 118 485 150 Q515 300 485 450 Q300 482 115 450 Q85 300 115 150Z" fill="url(#shine)"/>
<path d="M135 170 Q300 142 465 170" fill="none" stroke="${shade(T.surf, -0.12)}" stroke-width="3" stroke-dasharray="2 8" stroke-linecap="round"/>
${a(210, 205, 180, 190)}`,
    },
    notebook: {
      name: "Notebook",
      draw: (a, T) => `${bg()}${floor(T, 480)}${deco(T)}
<rect x="182" y="82" width="260" height="420" rx="12" fill="#000" opacity=".18" filter="url(#soft)"/>
<rect x="170" y="70" width="260" height="420" rx="12" fill="${T.surf}"/>
<rect x="170" y="70" width="28" height="420" rx="12" fill="${shade(T.surf, -0.12)}"/>
<rect x="408" y="70" width="12" height="420" fill="${T.acc}" opacity=".8"/>
${a(215, 140, 180, 190)}
<rect x="235" y="370" width="140" height="12" rx="6" fill="${shade(T.surf, -0.14)}"/>`,
    },
    poster: {
      name: "Wall poster",
      draw: (a, T) => `${bg()}${deco(T)}
<rect x="160" y="88" width="300" height="400" fill="#000" opacity=".16" filter="url(#soft)"/>
<rect x="150" y="70" width="300" height="400" fill="#fff"/>
<rect x="135" y="62" width="50" height="20" fill="${T.acc}" opacity=".45" transform="rotate(-20 160 72)"/>
<rect x="415" y="62" width="50" height="20" fill="${T.acc}" opacity=".45" transform="rotate(20 440 72)"/>
${a(185, 105, 230, 280)}
<rect x="240" y="418" width="120" height="8" rx="4" fill="${shade(T.acc, 0.4)}"/>
<rect x="60" y="505" width="480" height="10" rx="4" fill="${shade(T.b2, -0.2)}"/>
<path d="M480 505 L488 440 Q500 430 512 440 L520 505Z" fill="${T.acc}" opacity=".55"/>`,
    },
    sign: {
      name: "Wooden sign",
      draw: (a, T) => `${bg()}${deco(T)}${shadow(300, 478, 190, 12, 0.14)}
<path d="M130 185 Q300 55 470 185" fill="none" stroke="#8a6b45" stroke-width="5" stroke-linecap="round"/>
<rect x="100" y="150" width="400" height="310" rx="14" fill="#dcbd90"/>
<g stroke="#a98757" stroke-width="2" opacity=".35" fill="none"><path d="M100 215 Q300 200 500 218"/><path d="M100 285 Q300 300 500 282"/><path d="M100 355 Q300 342 500 358"/><path d="M100 415 Q300 425 500 410"/></g>
<circle cx="130" cy="182" r="7" fill="#7a5c38"/><circle cx="470" cy="182" r="7" fill="#7a5c38"/>
${a(165, 205, 270, 215)}`,
    },
    bodysuit: {
      name: "Baby bodysuit",
      draw: (a, T) => `${bg()}${deco(T)}${shadow(300, 530, 130, 11, 0.14)}
<path d="M225 100 Q300 160 375 100 L445 140 L495 215 L432 245 L405 225 L405 350 Q405 425 372 445 L372 520 L328 520 L300 482 L272 520 L228 520 L228 445 Q195 425 195 350 L195 225 L168 245 L105 215 L155 140Z" fill="${T.surf}"/>
<path d="M225 100 Q300 160 375 100 L445 140 L495 215 L432 245 L405 225 L405 350 Q405 425 372 445 L372 520 L328 520 L300 482 L272 520 L228 520 L228 445 Q195 425 195 350 L195 225 L168 245 L105 215 L155 140Z" fill="url(#shine)"/>
<path d="M225 100 Q300 160 375 100" fill="none" stroke="${shade(T.surf, -0.18)}" stroke-width="8" stroke-linecap="round"/>
<circle cx="300" cy="500" r="5" fill="${shade(T.surf, -0.25)}"/>
${a(240, 215, 120, 130)}`,
    },
    invitation: {
      name: "Invitation",
      draw: (a, T) => `${bg()}${deco(T)}
<rect x="118" y="268" width="380" height="240" rx="8" fill="#000" opacity=".14" filter="url(#soft)"/>
<rect x="110" y="250" width="380" height="240" rx="8" fill="${shade(T.surf, -0.07)}"/>
<rect x="170" y="80" width="260" height="360" rx="5" fill="#fffdf8" stroke="#000" stroke-opacity=".05"/>
${a(205, 115, 190, 170)}
<rect x="225" y="318" width="150" height="10" rx="5" fill="${shade(T.acc, 0.3)}"/>
<rect x="250" y="342" width="100" height="8" rx="4" fill="${shade(T.acc, 0.5)}"/>
<rect x="255" y="378" width="90" height="8" rx="4" fill="${shade(T.acc, 0.5)}"/>
<path d="M110 250 L300 400 L490 250 L490 482 Q490 490 482 490 L118 490 Q110 490 110 482Z" fill="${T.surf}"/>
<path d="M110 490 L240 380 M490 490 L360 380" stroke="${shade(T.surf, -0.1)}" stroke-width="2" fill="none"/>`,
    },
    candle: {
      name: "Candle jar",
      draw: (a, T) => `${bg()}${floor(T, 478)}${deco(T)}${shadow(300, 486, 130, 12, 0.18)}
<rect x="190" y="205" width="220" height="270" rx="30" fill="#fff" opacity=".6" stroke="${shade(T.surf, -0.15)}" stroke-width="3"/>
<rect x="196" y="245" width="208" height="224" rx="26" fill="${shade(T.surf, -0.02)}"/>
<rect x="198" y="168" width="204" height="46" rx="8" fill="${shade(T.acc, -0.1)}"/>
<rect x="215" y="285" width="170" height="150" rx="6" fill="#fffdf8"/>
${a(240, 300, 120, 120)}
<rect x="205" y="180" width="10" height="22" rx="5" fill="#fff" opacity=".35"/>`,
    },
    laptop: {
      name: "Laptop",
      draw: (a, T) => `${bg()}${floor(T, 440)}${deco(T)}${shadow(300, 436, 250, 12, 0.18)}
<rect x="120" y="105" width="360" height="262" rx="14" fill="#c8ccd2"/>
<rect x="120" y="105" width="360" height="262" rx="14" fill="url(#shine)"/>
<path d="M75 372 H525 L508 408 Q503 420 490 420 H110 Q97 420 92 408Z" fill="#aeb2b9"/>
<rect x="255" y="372" width="90" height="8" rx="4" fill="#9aa0a7"/>
<g transform="rotate(-5 300 235)" filter="url(#stk)">${a(205, 150, 190, 170)}</g>
<circle cx="150" cy="330" r="16" fill="${T.acc}" opacity=".85"/><rect x="420" y="140" width="40" height="22" rx="11" fill="${shade(T.acc, 0.3)}"/>`,
    },
    canvas: {
      name: "Canvas art",
      draw: (a, T) => `${bg()}${deco(T)}
<rect x="165" y="118" width="300" height="300" fill="#000" opacity=".16" filter="url(#soft)"/>
<rect x="150" y="100" width="300" height="300" fill="#fff"/>
<path d="M450 100 L470 114 L470 414 L450 400Z" fill="#e4e1d9"/>
<rect x="85" y="445" width="430" height="95" rx="28" fill="${shade(T.surf, -0.1)}"/>
<rect x="105" y="410" width="390" height="70" rx="26" fill="${shade(T.surf, -0.04)}"/>
<circle cx="170" cy="445" r="30" fill="${T.acc}" opacity=".6"/><rect x="400" y="418" width="60" height="50" rx="14" fill="${shade(T.acc, 0.35)}"/>
${a(185, 135, 230, 230)}`,
    },
    pouch: {
      name: "Zip pouch",
      draw: (a, T) => `${bg()}${floor(T, 490)}${deco(T)}${shadow(300, 492, 190, 12, 0.18)}
<rect x="115" y="195" width="370" height="290" rx="30" fill="${T.surf}"/>
<rect x="115" y="195" width="370" height="290" rx="30" fill="url(#shine)"/>
<rect x="115" y="195" width="370" height="30" rx="15" fill="${shade(T.surf, -0.14)}"/>
<rect x="150" y="207" width="300" height="6" rx="3" fill="${shade(T.surf, -0.3)}" opacity=".5"/>
<circle cx="430" cy="210" r="12" fill="${T.acc}"/><rect x="424" y="222" width="12" height="34" rx="6" fill="${T.acc}"/>
${a(205, 255, 190, 190)}`,
    },
    coasters: {
      name: "Coasters",
      draw: (a, T) => `${bg()}${floor(T, 160)}${deco(T)}${shadow(250, 470, 130, 12, 0.15)}${shadow(385, 410, 130, 12, 0.15)}
<circle cx="235" cy="350" r="125" fill="${shade(T.surf, -0.04)}"/>
<circle cx="365" cy="285" r="125" fill="${T.surf}"/>
<circle cx="235" cy="350" r="125" fill="url(#shine)"/><circle cx="365" cy="285" r="125" fill="url(#shine)"/>
${a(175, 290, 120, 120)}${a(305, 225, 120, 120)}`,
    },
    decal: {
      name: "Wall decal",
      draw: (a, T) => `${bg()}${deco(T)}
<rect x="0" y="470" width="600" height="130" fill="${shade(T.b2, -0.08)}"/>
<rect x="80" y="400" width="440" height="100" rx="30" fill="${shade(T.surf, -0.1)}"/>
<rect x="100" y="360" width="400" height="70" rx="28" fill="${shade(T.surf, -0.04)}"/>
<circle cx="170" cy="395" r="30" fill="${T.acc}" opacity=".55"/><circle cx="430" cy="395" r="30" fill="${shade(T.acc, 0.3)}"/>
<g opacity=".95">${a(165, 55, 270, 270)}</g>`,
    },
    tumbler: {
      name: "Tumbler",
      draw: (a, T) => `${bg()}${floor(T, 515)}${deco(T)}${shadow(300, 520, 100, 11, 0.2)}
<rect x="296" y="40" width="12" height="100" rx="6" fill="${T.acc}" transform="rotate(8 302 140)"/>
<path d="M212 158 H388 L366 502 Q366 518 350 518 H250 Q234 518 234 502Z" fill="${T.surf}"/>
<path d="M212 158 H388 L366 502 Q366 518 350 518 H250 Q234 518 234 502Z" fill="url(#shine)"/>
<rect x="204" y="122" width="192" height="40" rx="12" fill="${shade(T.acc, -0.12)}"/>
<rect x="248" y="170" width="10" height="320" rx="5" fill="#fff" opacity=".4"/>
${a(246, 235, 108, 170)}`,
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

  function mount(grid, items, name) {
    grid.replaceChildren();
    items.forEach((it) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "mk-tile"; b.title = it.name + " mockup";
      const im = document.createElement("img");
      im.src = blobUrl(it.svg); im.alt = (name || "Design") + " on a " + it.name.toLowerCase() + " mockup"; im.loading = "lazy"; im.width = 600; im.height = 600;
      const cap = document.createElement("span"); cap.textContent = it.name;
      b.append(im, cap);
      b.addEventListener("click", () => lightbox(it, name));
      grid.append(b);
    });
  }

  window.ERAMockups = { render, mount, collectionFor, categories: () => Object.keys(COLLECTIONS).filter((k) => k !== "default"), scenes: SCENES, toPng, save };

  // ---------- auto-start on a design page: <section id="mockups" data-src="..." data-cat="..." data-name="..."> ----------
  const sec = document.getElementById("mockups");
  if (sec && sec.dataset.src) {
    const start = () => {
      fetch(sec.dataset.src).then((r) => (r.ok ? r.text() : Promise.reject())).then((t) => {
        const items = render(t, sec.dataset.cat, 6);
        if (!items.length) return;
        mount(sec.querySelector(".mk-grid"), items, sec.dataset.name);
      }).catch(() => { sec.hidden = true; });
    };
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); start(); } }, { rootMargin: "400px" });
      io.observe(sec);
    } else start();
  }
})();
