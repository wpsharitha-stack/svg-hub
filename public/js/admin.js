(function () {
  const $ = (id) => document.getElementById(id);
  const KEY = "svghub.adminpw";
  let password = "";
  try { password = sessionStorage.getItem(KEY) || ""; } catch (e) {}

  function show(el, text, kind) {
    el.hidden = !text;
    el.textContent = text || "";
    el.className = "msg" + (kind ? " " + kind : "");
  }

  async function api(path, opts = {}) {
    const headers = Object.assign({ "X-Admin-Password": password }, opts.headers || {});
    const res = await fetch(path, Object.assign({}, opts, { headers }));
    let data = {};
    try { data = await res.json(); } catch (e) {}
    if (!res.ok) throw Object.assign(new Error(data.error || "Request failed (" + res.status + ")"), { status: res.status });
    return data;
  }

  function el(tag, props = {}, ...kids) {
    const e = document.createElement(tag);
    Object.entries(props).forEach(([k, v]) => {
      if (k === "class") e.className = v;
      else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v);
    });
    kids.forEach((k) => e.append(k));
    return e;
  }
  let CATS = [];
  // category dropdown: the fixed list (from lib/config.js) plus the current value if it is an older name
  function catSelect(value) {
    const sel = el("select", {});
    sel.append(el("option", { value: "" }, "Choose category..."));
    const list = CATS.slice();
    if (value && !list.includes(value)) list.push(value);
    list.forEach((c) => sel.append(el("option", { value: c }, c)));
    sel.value = value || "";
    return sel;
  }
  const input = (value, attrs = {}) => { const i = el("input", Object.assign({ type: "text" }, attrs)); i.value = value || ""; return i; };

  // ---------- login ----------
  async function login() {
    show($("login-msg"), "");
    try {
      await api("/api/admin/list");
      try { sessionStorage.setItem(KEY, password); } catch (e) {}
      $("login").hidden = true;
      $("panel").hidden = false;
      $("logout").hidden = false;
      await loadList();
      loadPosts();
    } catch (err) {
      password = "";
      show($("login-msg"), err.message, "err");
    }
  }
  $("login-btn").addEventListener("click", () => { password = $("pw").value; login(); });
  $("pw").addEventListener("keydown", (e) => { if (e.key === "Enter") { password = $("pw").value; login(); } });
  $("logout").addEventListener("click", () => {
    try { sessionStorage.removeItem(KEY); } catch (e) {}
    location.reload();
  });
  if (password) login();

  function fillDefaultCat() {
    const d = $("def-cat");
    if (d.tagName !== "SELECT" || d.options.length > 1) return;
    CATS.forEach((c) => d.append(el("option", { value: c }, c)));
  }

  // ---------- manage list ----------
  async function loadList() {
    show($("list-msg"), "Loading...");
    try {
      const { items, categories } = await api("/api/admin/list");
      CATS = categories || CATS;
      fillDefaultCat();
      show($("list-msg"), items.length ? "" : "No designs yet.");
      const tbody = $("list").querySelector("tbody");
      tbody.replaceChildren();
      items.forEach((it) => tbody.append(listRow(it)));
    } catch (err) {
      show($("list-msg"), err.message, "err");
    }
  }
  $("reload").addEventListener("click", loadList);

  function listRow(it) {
    const title = input(it.title, { maxlength: 120 });
    const cat = catSelect(it.category);
    const tags = input(it.tags);
    const desc = input(it.description, { maxlength: 400 });
    const status = el("span", { class: "stat" });
    const save = el("button", { class: "btn small", type: "button", onclick: async () => {
      status.textContent = "Saving...";
      try {
        await api("/api/admin/update", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: it.id, title: title.value, category: cat.value, tags: tags.value, description: desc.value }),
        });
        status.textContent = "Saved ✓";
      } catch (err) { status.textContent = err.message; }
    } }, "Save");
    const del = el("button", { class: "btn ghost small", type: "button", onclick: async () => {
      if (!confirm('Delete "' + it.title + '" permanently? This also removes the file.')) return;
      try {
        await api("/api/admin/delete", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: it.id }) });
        tr.remove();
      } catch (err) { status.textContent = err.message; }
    } }, "Delete");
    const tr = el("tr", {},
      el("td", {}, el("a", { href: "/svg/" + it.id, target: "_blank" }, el("img", { src: "/api/file/" + it.id, alt: "" }))),
      el("td", {}, title), el("td", {}, cat), el("td", {}, tags), el("td", {}, desc),
      el("td", {}, String(it.downloads)),
      el("td", {}, el("div", { class: "row", style: "margin:0" }, save, del), status)
    );
    return tr;
  }

  // ---------- upload queue ----------
  const queue = []; // { file, rows: {title,cat,tags,desc,status}, done }
  const MAX = 1.5 * 1024 * 1024;

  function titleFromName(name) {
    return name.replace(/\.svg$/i, "").replace(/[-_]+/g, " ").replace(/\s+/g, " ").trim()
      .replace(/\b\w/g, (c) => c.toUpperCase());
  }

  function addFiles(files) {
    files.forEach((file) => {
      if (!/\.svg$/i.test(file.name) && file.type !== "image/svg+xml") return;
      const q = {
        file,
        title: input(titleFromName(file.name), { maxlength: 120 }),
        cat: catSelect($("def-cat").value),
        tags: input($("def-tags").value),
        desc: input("", { maxlength: 400, placeholder: "optional" }),
        status: el("span", { class: "stat" }, file.size > MAX ? "Too large (max 1.5 MB)" : "Ready"),
      };
      const remove = el("button", { class: "btn ghost small", type: "button", onclick: () => {
        queue.splice(queue.indexOf(q), 1); q.tr.remove(); sync();
      } }, "Remove");
      q.tr = el("tr", {},
        el("td", {}, el("img", { src: URL.createObjectURL(file), alt: "" })),
        el("td", {}, q.title), el("td", {}, q.cat), el("td", {}, q.tags), el("td", {}, q.desc),
        el("td", {}, q.status), el("td", {}, remove));
      $("queue").querySelector("tbody").append(q.tr);
      queue.push(q);
    });
    sync();
  }
  function sync() {
    $("queue").hidden = !queue.length;
    $("upload-btn").hidden = !queue.length;
  }

  const files = $("files");
  files.addEventListener("change", () => { addFiles(Array.from(files.files)); files.value = ""; });
  const drop = $("drop");
  ["dragenter", "dragover"].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add("over"); }));
  ["dragleave", "drop"].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove("over"); }));
  drop.addEventListener("drop", (e) => addFiles(Array.from(e.dataTransfer.files || [])));

  $("upload-btn").addEventListener("click", async () => {
    const btn = $("upload-btn");
    btn.disabled = true;
    let ok = 0, failed = 0;
    for (const q of queue.slice()) {
      if (q.done) continue;
      q.status.className = "stat";
      q.status.textContent = "Uploading...";
      const fd = new FormData();
      fd.append("file", q.file);
      fd.append("title", q.title.value);
      fd.append("category", q.cat.value);
      fd.append("tags", q.tags.value);
      fd.append("description", q.desc.value);
      try {
        await api("/api/admin/upload", { method: "POST", body: fd });
        q.done = true; ok++;
        q.status.className = "stat good";
        q.status.textContent = "Uploaded ✓";
      } catch (err) {
        failed++;
        q.status.className = "stat bad";
        q.status.textContent = err.message;
      }
    }
    btn.disabled = false;
    show($("up-msg"), ok + " uploaded" + (failed ? ", " + failed + " failed (fix and press Upload again)" : "."), failed ? "err" : "ok");
    if (ok) loadList();
  });

  // ---------- blog posts ----------
  async function loadPosts() {
    show($("posts-msg"), "Loading...");
    try {
      const { items } = await api("/api/admin/posts");
      show($("posts-msg"), items.length ? "" : "No posts yet. Write your first one above.");
      const tbody = $("posts").querySelector("tbody");
      tbody.replaceChildren();
      items.forEach((p) => {
        const del = el("button", { class: "btn ghost small", type: "button", onclick: async () => {
          if (!confirm('Delete the post "' + p.title + '" permanently?')) return;
          try {
            await api("/api/admin/post-delete", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: p.id }) });
            if ($("post-id").value === String(p.id)) clearPost();
            loadPosts();
          } catch (err) { show($("posts-msg"), err.message, "err"); }
        } }, "Delete");
        const edit = el("button", { class: "btn small", type: "button", onclick: async () => {
          try {
            const { post } = await api("/api/admin/posts?id=" + p.id);
            $("post-id").value = post.id;
            $("post-title").value = post.title;
            $("post-slug").value = post.slug;
            $("post-desc").value = post.description || "";
            $("post-body").value = post.body;
            $("post-heading").textContent = "Edit post";
            $("post-save").textContent = "Save changes";
            $("post-clear").hidden = false;
            $("blog-card").scrollIntoView({ behavior: "smooth" });
          } catch (err) { show($("posts-msg"), err.message, "err"); }
        } }, "Edit");
        tbody.append(el("tr", {},
          el("td", {}, p.title),
          el("td", {}, el("a", { href: "/blog/" + p.slug, target: "_blank" }, "/blog/" + p.slug)),
          el("td", {}, (p.created_at || "").slice(0, 10)),
          el("td", {}, el("div", { class: "row", style: "margin:0" }, edit, del))));
      });
    } catch (err) {
      show($("posts-msg"), err.message, "err");
    }
  }
  $("posts-reload").addEventListener("click", loadPosts);

  function clearPost() {
    ["post-id", "post-title", "post-slug", "post-desc", "post-body"].forEach((i) => ($(i).value = ""));
    $("post-heading").textContent = "Write a blog post";
    $("post-save").textContent = "Publish post";
    $("post-clear").hidden = true;
  }
  $("post-clear").addEventListener("click", () => { clearPost(); show($("post-msg"), ""); });

  $("post-save").addEventListener("click", async () => {
    const btn = $("post-save");
    btn.disabled = true;
    show($("post-msg"), "Saving...");
    try {
      const payload = {
        title: $("post-title").value, slug: $("post-slug").value,
        description: $("post-desc").value, body: $("post-body").value,
      };
      if ($("post-id").value) payload.id = Number($("post-id").value);
      const res = await api("/api/admin/post-save", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      show($("post-msg"), "Saved ✓  Live at /blog/" + res.slug, "ok");
      clearPost();
      loadPosts();
    } catch (err) {
      show($("post-msg"), err.message, "err");
    }
    btn.disabled = false;
  });
})();
