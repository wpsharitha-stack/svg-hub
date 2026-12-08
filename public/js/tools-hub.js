(function () {
  const q = document.getElementById("hub-q");
  const chips = document.querySelectorAll("#hub-chips .chip");
  const groups = document.querySelectorAll(".hub-group");
  let g = "all";
  function apply() {
    const term = (q.value || "").trim().toLowerCase();
    let any = false;
    groups.forEach((sec) => {
      let n = 0;
      sec.querySelectorAll(".tool-card").forEach((c) => {
        const show = (!term || c.dataset.q.includes(term)) && (g === "all" || sec.dataset.g === g);
        c.hidden = !show;
        if (show) n++;
      });
      sec.hidden = !n;
      if (n) any = true;
    });
    document.getElementById("hub-empty").hidden = any;
  }
  q.addEventListener("input", apply);
  chips.forEach((c) => c.addEventListener("click", () => { g = c.dataset.g; chips.forEach((x) => x.classList.toggle("on", x === c)); apply(); }));
})();
