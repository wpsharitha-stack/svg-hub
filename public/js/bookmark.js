// "Bookmark" button in the header. Browsers do not allow a page to add a bookmark by itself,
// so the button shows the one-key shortcut for the visitor's device and copies the link.
(function () {
  const btn = document.getElementById("bm-btn");
  if (!btn) return;
  const ua = navigator.userAgent || "";
  const mac = /Mac|iPhone|iPad|iPod/i.test(ua);
  const touch = matchMedia("(pointer:coarse)").matches;
  let pop;
  function build() {
    pop = document.createElement("div");
    pop.className = "bm-pop"; pop.setAttribute("role", "dialog"); pop.setAttribute("aria-label", "Bookmark this website"); pop.hidden = true;
    let how;
    if (touch && /iPhone|iPad|iPod/i.test(ua)) how = 'Tap the <b>Share</b> icon in Safari, then choose <b>Add Bookmark</b> or <b>Add to Home Screen</b>.';
    else if (touch) how = 'Tap the <b>⋮ menu</b> in your browser, then choose <b>Add to Home screen</b> or the <b>☆ star</b>.';
    else how = 'Press <kbd>' + (mac ? "⌘" : "Ctrl") + '</kbd> + <kbd>D</kbd> to bookmark this page in your browser.';
    pop.innerHTML = '<b class="bm-t">Save ' + (document.title.split(/[|:-]/)[0] || "this site").trim().slice(0, 28) + ' for later</b><p>' + how + '</p><div class="bm-row"><button type="button" class="btn small" data-copy>Copy link</button><button type="button" class="btn ghost small" data-close>Close</button></div>';
    document.body.append(pop);
    pop.addEventListener("click", (e) => {
      if (e.target.closest("[data-close]")) close();
      if (e.target.closest("[data-copy]")) { (window.svghub ? window.svghub.copyText(location.origin + "/", "site link") : navigator.clipboard.writeText(location.origin + "/")); }
    });
  }
  function place() { const r = btn.getBoundingClientRect(); pop.style.top = r.bottom + 8 + "px"; pop.style.right = Math.max(8, innerWidth - r.right) + "px"; }
  function open() { if (!pop) build(); place(); pop.hidden = false; btn.setAttribute("aria-expanded", "true"); }
  function close() { if (pop) pop.hidden = true; btn.setAttribute("aria-expanded", "false"); }
  btn.addEventListener("click", (e) => { e.stopPropagation(); pop && !pop.hidden ? close() : open(); });
  document.addEventListener("click", (e) => { if (pop && !pop.hidden && !pop.contains(e.target)) close(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
  addEventListener("resize", () => { if (pop && !pop.hidden) place(); });
})();
