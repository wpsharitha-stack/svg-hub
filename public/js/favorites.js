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
