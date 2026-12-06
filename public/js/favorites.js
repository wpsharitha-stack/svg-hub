(function () {
  const grid = document.getElementById("fav-grid");

  function slugify(s) {
    const out = String(s || "").normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase()
      .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
    return out || "design";
  }

  function el(tag, props, ...kids) {
    const e = document.createElement(tag);
    Object.entries(props || {}).forEach(([k, v]) => e.setAttribute(k, v));
    kids.forEach((k) => e.append(k));
    return e;
  }

  function card(it) {
    const slug = it.id + "-" + slugify(it.title);
    const n = Number(it.downloads) || 0;
    const img = el("img", { src: "/api/file/" + it.id, alt: it.title + " SVG", loading: "lazy", width: 220, height: 220 });
    const fav = el("button", { class: "fav-btn", type: "button", "data-id": it.id, "aria-pressed": "true", "aria-label": "Remove " + it.title + " from favourites" }, "♥");
    return el("article", { class: "card" },
      el("a", { class: "thumb", href: "/svg/" + slug }, img),
      el("div", { class: "body" },
        el("h3", {}, el("a", { href: "/svg/" + slug }, it.title)),
        el("div", { class: "meta" }, el("a", { href: "/category/" + slugify(it.category) }, it.category), " · " + n + " download" + (n === 1 ? "" : "s")),
        el("div", { class: "actions" },
          el("a", { class: "btn", href: "/api/download/" + it.id, rel: "nofollow" }, "Download"), fav)));
  }

  async function load() {
    const ids = window.svghub.readFavs();
    grid.replaceChildren();
    if (!ids.length) {
      grid.append(el("p", { class: "empty" }, "No favourites yet. Tap ♡ on any design to save it here."));
      return;
    }
    try {
      const res = await fetch("/api/svgs?ids=" + ids.join(","));
      if (!res.ok) throw new Error("HTTP " + res.status);
      const data = await res.json();
      if (!data.items.length) {
        grid.append(el("p", { class: "empty" }, "Those designs are no longer available."));
        return;
      }
      data.items.forEach((it) => grid.append(card(it)));
      window.svghub.refreshFavUI();
    } catch (e) {
      grid.append(el("p", { class: "empty" }, "Could not load your favourites. Please try again."));
    }
  }

  // ---- saved palettes ----
  const pgrid = document.getElementById("pal-fav-grid");
  function palCard(p) {
    const colors = p.colors.map((c) => c.slice(1).toLowerCase()).join("-");
    const ink = (hex) => {
      const v = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4)));
      return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2] > 0.4 ? "#111111" : "#ffffff";
    };
    const sw = el("div", { class: "pal-sw" });
    p.colors.forEach((c) => {
      const b = el("button", { type: "button", class: "pal-c", style: "background:" + c + ";color:" + ink(c), "data-hex": c, "aria-label": "Copy " + c }, el("span", {}, c.slice(1)));
      sw.append(b);
    });
    const fav = el("button", { class: "fav-btn mini-fav", type: "button", "data-kind": "palette", "data-id": p.slug, "aria-pressed": "true", "aria-label": "Remove from favourites" }, "♥");
    const menu = el("details", { class: "dl" }, el("summary", { "aria-label": "Download this palette" }, "↓"),
      el("div", { class: "dl-menu" },
        el("button", { type: "button", "data-fmt": "png" }, "PNG image"),
        el("button", { type: "button", "data-fmt": "css" }, "CSS variables"),
        el("button", { type: "button", "data-fmt": "txt" }, "TXT list")));
    return el("article", { class: "pal", "data-slug": p.slug, "data-name": p.name, "data-colors": colors }, sw,
      el("div", { class: "pal-foot" },
        el("div", { class: "pal-info" }, el("a", { class: "pal-name", href: "/palettes/" + p.slug }, p.name), el("span", { class: "pal-cat" }, p.category)),
        el("div", { class: "pal-tools" }, fav, menu)));
  }
  async function loadPalettes() {
    const slugs = window.svghub.readPalFavs();
    pgrid.replaceChildren();
    if (!slugs.length) { pgrid.append(el("p", { class: "empty" }, "No saved palettes yet. Tap ♡ on any palette to save it here.")); return; }
    try {
      const res = await fetch("/api/palettes?slugs=" + encodeURIComponent(slugs.join(",")));
      if (!res.ok) throw new Error("HTTP " + res.status);
      const data = await res.json();
      if (!data.items.length) { pgrid.append(el("p", { class: "empty" }, "Those palettes are no longer available.")); return; }
      data.items.forEach((p) => pgrid.append(palCard(p)));
      window.svghub.refreshFavUI();
    } catch (e) {
      pgrid.append(el("p", { class: "empty" }, "Could not load your saved palettes. Please try again."));
    }
  }
  document.addEventListener("favs-changed", () => {
    const slugs = window.svghub.readPalFavs();
    pgrid.querySelectorAll(".pal").forEach((c) => { if (!slugs.includes(c.dataset.slug)) c.remove(); });
    if (!pgrid.querySelector(".pal")) loadPalettes();
  });
  loadPalettes();

  // When a heart is un-toggled on this page, drop the card.
  document.addEventListener("favs-changed", () => {
    const ids = window.svghub.readFavs();
    grid.querySelectorAll(".card").forEach((c) => {
      const id = Number(c.querySelector(".fav-btn").dataset.id);
      if (!ids.includes(id)) c.remove();
    });
    if (!grid.querySelector(".card")) load();
  });
  load();
})();
