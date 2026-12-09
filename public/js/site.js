// Shared behaviour: year, dark mode, favourites, toast, small helpers.
(function () {
  const FAV_KEY = "svghub.favs";
  const THEME_KEY = "svghub.theme";

  function readFavs() {
    try {
      const v = JSON.parse(localStorage.getItem(FAV_KEY) || "[]");
      return Array.isArray(v) ? v.filter((n) => Number.isInteger(n)) : [];
    } catch (e) { return []; }
  }
  function writeFavs(list) {
    try { localStorage.setItem(FAV_KEY, JSON.stringify(list)); } catch (e) {}
  }

  const PFAV_KEY = "svghub.pfavs";
  function readPalFavs() {
    try {
      const v = JSON.parse(localStorage.getItem(PFAV_KEY) || "[]");
      return Array.isArray(v) ? v.filter((n) => typeof n === "string") : [];
    } catch (e) { return []; }
  }
  function writePalFavs(list) {
    try { localStorage.setItem(PFAV_KEY, JSON.stringify(list)); } catch (e) {}
  }

  let toastTimer;
  function toast(msg) {
    const t = document.getElementById("toast");
    if (!t) return;
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("show"), 1800);
  }

  async function copyText(text, label) {
    try {
      await navigator.clipboard.writeText(text);
      toast("Copied " + (label || text));
    } catch (e) {
      toast("Copy failed. Select and copy manually.");
    }
  }

  function downloadBlob(blob, name) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  function fmtBytes(n) {
    if (n < 1024) return n + " B";
    if (n < 1048576) return (n / 1024).toFixed(1) + " KB";
    return (n / 1048576).toFixed(2) + " MB";
  }

  // Wire up a drop zone: <label class="drop"> containing <input type=file>
  function dropzone(zone, input, onFiles) {
    input.addEventListener("change", () => {
      if (input.files.length) onFiles(Array.from(input.files));
      input.value = "";
    });
    ["dragenter", "dragover"].forEach((ev) =>
      zone.addEventListener(ev, (e) => { e.preventDefault(); zone.classList.add("over"); })
    );
    ["dragleave", "drop"].forEach((ev) =>
      zone.addEventListener(ev, (e) => { e.preventDefault(); zone.classList.remove("over"); })
    );
    zone.addEventListener("drop", (e) => {
      const files = Array.from(e.dataTransfer.files || []);
      if (files.length) onFiles(files);
    });
  }

  function loadImage(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error("Could not read this image."));
      img.src = src;
    });
  }

  function canvasBlob(canvas, type, quality) {
    return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
  }

  window.svghub = { toast, copyText, downloadBlob, fmtBytes, dropzone, loadImage, canvasBlob, readFavs, readPalFavs };

  document.querySelectorAll(".yr").forEach((el) => (el.textContent = new Date().getFullYear()));

  // ---- dark mode ----
  const root = document.documentElement;
  const toggle = document.getElementById("theme-toggle");
  if (toggle) {
    toggle.addEventListener("click", () => {
      const current =
        root.dataset.theme ||
        (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
      const next = current === "dark" ? "light" : "dark";
      root.dataset.theme = next;
      try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
    });
  }

  // ---- favourites ----
  function refreshFavUI() {
    const favs = readFavs();
    const pfavs = readPalFavs();
    document.querySelectorAll(".fav-count").forEach((c) => (c.textContent = favs.length + pfavs.length));
    document.querySelectorAll(".fav-btn").forEach((btn) => {
      const on = btn.dataset.kind === "palette" ? pfavs.includes(btn.dataset.id) : favs.includes(Number(btn.dataset.id));
      btn.setAttribute("aria-pressed", on ? "true" : "false");
      btn.textContent = (on ? "♥" : "♡") + (btn.dataset.label ? " " + btn.dataset.label : "");
    });
  }
  document.addEventListener("click", (e) => {
    const btn = e.target.closest(".fav-btn");
    if (!btn) return;
    if (btn.dataset.kind === "palette") {
      let pf = readPalFavs();
      const sid = btn.dataset.id;
      if (pf.includes(sid)) { pf = pf.filter((x) => x !== sid); toast("Removed from favourites"); }
      else { pf.push(sid); toast("Saved to favourites"); }
      writePalFavs(pf);
      refreshFavUI();
      document.dispatchEvent(new CustomEvent("favs-changed"));
      return;
    }
    const id = Number(btn.dataset.id);
    let favs = readFavs();
    if (favs.includes(id)) { favs = favs.filter((x) => x !== id); toast("Removed from favourites"); }
    else { favs.push(id); toast("Saved to favourites"); }
    writeFavs(favs);
    refreshFavUI();
    document.dispatchEvent(new CustomEvent("favs-changed"));
  });
  document.addEventListener("DOMContentLoaded", refreshFavUI);
  window.svghub.refreshFavUI = refreshFavUI;
  if (document.readyState !== "loading") refreshFavUI();

  // sidebar toggle on small screens
  document.addEventListener("click", (e) => {
    const t = e.target.closest(".side-toggle");
    if (!t) return;
    const side = t.closest(".side");
    const open = side.classList.toggle("open");
    t.setAttribute("aria-expanded", open ? "true" : "false");
  });
  // keep the active sidebar link in view on long lists
  document.addEventListener("DOMContentLoaded", () => {
    const on = document.querySelector(".side-link.on");
    const nav = document.querySelector(".side");
    if (on && nav && nav.scrollHeight > nav.clientHeight && window.innerWidth > 900) {
      nav.scrollTop = Math.max(0, on.offsetTop - nav.clientHeight / 2);
    }
  });
})();


// Privacy-friendly page-view counter (no cookies, no personal data). Skipped when "Do Not Track" is on.
(function () {
  try {
    if (navigator.doNotTrack === "1" || /^\/admin/.test(location.pathname)) return;
    const body = JSON.stringify({ p: location.pathname, r: document.referrer || "" });
    if (navigator.sendBeacon) navigator.sendBeacon("/api/hit", new Blob([body], { type: "application/json" }));
    else fetch("/api/hit", { method: "POST", body, headers: { "Content-Type": "application/json" }, keepalive: true });
  } catch (e) {}
})();
