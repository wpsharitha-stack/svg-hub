// "Buy me a coffee" popup. Skippable. Shown after:
//   - SVG downloads number 1, 3, 8, 13, 18 ...   (1st, 3rd, then every 5th after that)
//   - palette color copies / palette downloads number 1, 3, 8, 13, 18 ...
// Change the rule in due() if you want a different rhythm.
(function () {
  const box = document.getElementById("coffee");
  if (!box) return; // popup turned off (coffeeUrl is empty in lib/config.js)

  function due(n) {
    return n === 1 || n === 3 || (n > 3 && (n - 3) % 5 === 0);
  }
  function bump(kind) {
    const key = "svghub.count." + kind;
    let n = 0;
    try { n = (parseInt(localStorage.getItem(key) || "0", 10) || 0) + 1; localStorage.setItem(key, String(n)); }
    catch (e) { n = 1; }
    if (due(n)) setTimeout(show, 700);
  }

  let lastFocus = null;
  function show() {
    if (!box.hidden) return;
    lastFocus = document.activeElement;
    box.hidden = false;
    const inner = box.querySelector(".coffee-box");
    if (inner) inner.focus();
  }
  function hide() {
    box.hidden = true;
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus(); } catch (e) {} }
  }

  box.addEventListener("click", (e) => {
    if (e.target === box || e.target.closest("[data-coffee-skip]")) hide();
    else if (e.target.closest("[data-coffee-go]")) setTimeout(hide, 200);
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !box.hidden) hide(); });

  document.addEventListener("click", (e) => {
    if (box.contains(e.target)) return;
    if (e.target.closest('a[href^="/api/download/"]')) bump("svg");
    else if (e.target.closest(".pal-c[data-hex], [data-copy], [data-fmt]")) bump("pal");
  });
  window.svghubCoffee = { show, bump };
})();
