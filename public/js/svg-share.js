// Share + Embed dialogs for the design page. Nothing is sent anywhere until the visitor clicks a link.
(function () {
  const d = document.getElementById("share-data");
  if (!d) return;
  const url = d.dataset.url, title = d.dataset.title, img = d.dataset.img, site = d.dataset.site || location.origin;
  const enc = encodeURIComponent;
  const toast = (m) => (window.svghub && window.svghub.toast ? window.svghub.toast(m) : null);
  const copy = (t, msg) => (window.svghub && window.svghub.copyText ? window.svghub.copyText(t) : navigator.clipboard.writeText(t)).then?.(() => toast(msg || "Copied")) ;

  function dialog(id, heading, inner) {
    let el = document.getElementById(id);
    if (el) return el;
    el = document.createElement("div");
    el.id = id; el.className = "dlg"; el.hidden = true;
    el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", heading);
    el.innerHTML = `<div class="dlg-box"><button type="button" class="dlg-x" aria-label="Close">×</button><h3>${heading}</h3>${inner}</div>`;
    document.body.append(el);
    el.addEventListener("click", (e) => { if (e.target === el || e.target.classList.contains("dlg-x")) el.hidden = true; });
    return el;
  }
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") document.querySelectorAll(".dlg").forEach((x) => (x.hidden = true)); });

  // ---------- share ----------
  const NET = [
    ["Facebook", "https://www.facebook.com/sharer/sharer.php?u=" + enc(url), "#1877f2", "f"],
    ["X", "https://twitter.com/intent/tweet?url=" + enc(url) + "&text=" + enc(title + " (free download)"), "#111", "𝕏"],
    ["Pinterest", "https://pinterest.com/pin/create/button/?url=" + enc(url) + "&media=" + enc(img) + "&description=" + enc(title), "#e60023", "P"],
    ["WhatsApp", "https://wa.me/?text=" + enc(title + " " + url), "#25d366", "W"],
    ["Telegram", "https://t.me/share/url?url=" + enc(url) + "&text=" + enc(title), "#229ed9", "T"],
    ["Reddit", "https://www.reddit.com/submit?url=" + enc(url) + "&title=" + enc(title), "#ff4500", "R"],
    ["Email", "mailto:?subject=" + enc(title) + "&body=" + enc("Check out this free SVG: " + url), "#6b7280", "@"],
  ];
  const share = dialog("share-dlg", "Share this design", `
    <div class="dlg-url"><input type="text" id="sh-url" readonly value="${url}" aria-label="Page link"><button type="button" class="btn" id="sh-copy">Copy link</button></div>
    <div class="share-grid">${NET.map(([n, h, c, g]) => `<a class="share-net" href="${h}" target="_blank" rel="noopener" style="--c:${c}"><i aria-hidden="true">${g}</i><span>${n}</span></a>`).join("")}</div>
    <button type="button" class="btn ghost" id="sh-native" hidden>More options…</button>`);
  share.querySelector("#sh-copy").addEventListener("click", () => { copy(url, "Link copied"); });
  share.querySelector("#sh-url").addEventListener("focus", (e) => e.target.select());
  if (navigator.share) {
    const nb = share.querySelector("#sh-native"); nb.hidden = false;
    nb.addEventListener("click", () => navigator.share({ title, url }).catch(() => {}));
  }
  document.getElementById("share-btn").addEventListener("click", () => {
    // phones: open the system share sheet straight away; computers: show our dialog
    if (navigator.share && matchMedia("(pointer:coarse)").matches) { navigator.share({ title, url }).catch(() => {}); return; }
    share.hidden = false; share.querySelector(".dlg-box").scrollTop = 0;
  });

  // ---------- embed ----------
  const embed = dialog("embed-dlg", "Embed this design", `
    <p class="dlg-note">Copy the code and paste it into your website or blog. Please keep the link back to ${site.replace(/^https?:\/\//, "")}.</p>
    <div class="dlg-row"><label for="em-w">Width</label><input type="number" id="em-w" min="40" max="2000" value="400"><span>px</span>
      <div class="ed-fmt" role="group" aria-label="Code type" id="em-type"><button type="button" class="on" data-t="html">HTML</button><button type="button" data-t="md">Markdown</button><button type="button" data-t="url">URL</button></div></div>
    <textarea id="em-code" class="code" rows="5" readonly aria-label="Embed code"></textarea>
    <div class="dlg-row"><button type="button" class="btn" id="em-copy">Copy code</button><span class="dlg-prev"><img id="em-img" alt="" width="64" height="64"></span></div>`);
  const ta = embed.querySelector("#em-code"), wIn = embed.querySelector("#em-w");
  let type = "html";
  const alt = title.replace(/"/g, "&quot;");
  function code() {
    const w = Math.max(40, Math.min(2000, parseInt(wIn.value, 10) || 400));
    if (type === "md") return `[![${title}](${img})](${url})`;
    if (type === "url") return img;
    return `<a href="${url}" target="_blank" rel="noopener"><img src="${img}" alt="${alt}" width="${w}" style="max-width:100%;height:auto"></a>\n<p style="font-size:12px"><a href="${url}" target="_blank" rel="noopener">${alt} – free download at ${site.replace(/^https?:\/\//, "")}</a></p>`;
  }
  const upd = () => { ta.value = code(); wIn.disabled = type !== "html"; };
  embed.querySelectorAll("#em-type button").forEach((b) => b.addEventListener("click", () => {
    type = b.dataset.t; embed.querySelectorAll("#em-type button").forEach((x) => x.classList.toggle("on", x === b)); upd();
  }));
  wIn.addEventListener("input", upd);
  ta.addEventListener("focus", () => ta.select());
  embed.querySelector("#em-copy").addEventListener("click", () => { copy(ta.value, "Embed code copied"); });
  document.getElementById("embed-btn").addEventListener("click", () => {
    embed.querySelector("#em-img").src = new URL(img).pathname; upd(); embed.hidden = false;
  });
})();
