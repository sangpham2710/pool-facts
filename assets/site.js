// Pool Facts: page state kept in the link, theme, language memory, "figures only", the side menu on phones, and search.
(function () {
  var root = document.documentElement, lang = document.body.dataset.lang;
  function saved(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function save(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} }
  save("lang", lang);

  /* ---------- state in the link ----------
     ?view=figs          "figures only"
     ?theme=light|dark   colours
     ?q=words            what is typed in search
     #step-7 / #fig-…    where you are reading (the same ids in both languages)
     The link wins; without it, what this browser saved; else the default.
     Pressing a button also saves the choice in this browser. Copy the address bar and the other person sees the same page. */
  var params = new URLSearchParams(location.search);
  var state = {
    view: root.classList.contains("figs-only") ? "figs" : "text",   // the <head> script already read the link
    theme: root.dataset.theme || "auto",
    q: (params.get("q") || "").trim()
  };
  var place = decodeURIComponent(location.hash.slice(1));
  function savedView() { return saved("figsOnly") === "1" ? "figs" : "text"; }
  function savedTheme() { var t = saved("theme"); return t === "light" || t === "dark" ? t : "auto"; }
  // view and theme go into the link when they are not the default, or not what this browser would show without them
  function stateQuery() {
    var p = new URLSearchParams();
    if (state.view !== "text" || savedView() !== state.view) p.set("view", state.view);
    if (state.theme !== "auto" || savedTheme() !== state.theme) p.set("theme", state.theme);
    return p.toString();
  }
  var BOOK_LINK = /^(?![a-z][a-z0-9+.-]*:|\/\/|#)[^?#]*\.html(#.*)?$/i;
  function withState(href) {
    var m = href.match(/^([^#]*)(#.*)?$/), qs = stateQuery();
    return m[1] + (qs ? "?" + qs : "") + (m[2] || "");
  }
  // links to other pages of the book carry view and theme along
  function syncLinks() {
    var links = document.querySelectorAll("a[href]");
    for (var i = 0; i < links.length; i++) {
      var a = links[i], orig = a.getAttribute("data-href") || a.getAttribute("href");
      if (!BOOK_LINK.test(orig)) continue;
      a.setAttribute("data-href", orig);
      a.setAttribute("href", withState(orig));
    }
  }
  function syncUrl() {
    var p = new URLSearchParams(stateQuery());
    if (state.q) p.set("q", state.q);
    var s = p.toString(), url = location.pathname + (s ? "?" + s : "") + (place ? "#" + place : "");
    if (url !== location.pathname + location.search + location.hash) { try { history.replaceState(null, "", url); } catch (e) {} }
  }
  function sync() { syncUrl(); syncLinks(); }

  /* ---------- theme: auto (follow the device) → light → dark ---------- */
  var th = document.getElementById("theme"), ICON = { auto: "◐", light: "☀", dark: "☾" }, ORDER = ["auto", "light", "dark"];
  function showTheme(m) {
    if (m === "auto") delete root.dataset.theme; else root.dataset.theme = m;
    if (th) { th.querySelector(".ic").textContent = ICON[m]; th.querySelector(".tl").textContent = th.dataset[m]; th.title = th.getAttribute("aria-label") + ": " + th.dataset[m]; }
  }
  if (th) {
    showTheme(state.theme);
    th.addEventListener("click", function () {
      state.theme = ORDER[(ORDER.indexOf(state.theme) + 1) % ORDER.length];
      showTheme(state.theme);
      save("theme", state.theme === "auto" ? null : state.theme);
      sync();
    });
  }

  /* ---------- "figures only" ---------- */
  // mark headings that have a figure in their section, so "figures only" keeps them
  var sheet = document.querySelector("main.sheet");
  if (sheet) {
    var kids = Array.prototype.slice.call(sheet.children), h2 = null, h3 = null;
    kids.forEach(function (el) {
      if (el.tagName === "H2") { h2 = el; h3 = null; }
      else if (el.tagName === "H3") { h3 = el; }
      else if (el.tagName === "FIGURE") { if (h2) h2.classList.add("has-fig"); if (h3) h3.classList.add("has-fig"); }
    });
  }

  /* ---------- where you are: the last step heading or figure above the top of the screen ---------- */
  var main = document.querySelector("main");
  var marks = main ? Array.prototype.slice.call(main.querySelectorAll("h2[id], h3[id], figure[id]")) : [];
  var topBar = document.querySelector("header.top");
  function shown(el) { return el.getClientRects().length > 0; }
  function here() {
    var line = (topBar ? topBar.getBoundingClientRect().bottom : 0) + 40, id = "";
    for (var i = 0; i < marks.length; i++) {
      if (!shown(marks[i])) continue;
      if (marks[i].getBoundingClientRect().top <= line) id = marks[i].id; else break;
    }
    return id;
  }
  // go to a step or figure; if "figures only" hides it, go to the next thing that is shown
  function goTo(id) {
    var el = id && document.getElementById(id);
    if (!el) return;
    if (!shown(el)) {
      var i = marks.indexOf(el), next = null;
      for (var j = i + 1; i >= 0 && j < marks.length; j++) if (shown(marks[j])) { next = marks[j]; break; }
      if (!next) return;
      el = next;
    }
    el.scrollIntoView({ block: "start" });
  }
  var idle;
  window.addEventListener("scroll", function () {
    clearTimeout(idle);
    idle = setTimeout(function () { var id = here(); if (id !== place) { place = id; syncUrl(); } }, 150);
  }, { passive: true });
  window.addEventListener("hashchange", function () { place = decodeURIComponent(location.hash.slice(1)); });

  var figs = document.getElementById("figs");
  function showFigs(on) {
    root.classList.toggle("figs-only", on);
    if (figs) {
      figs.querySelector(".long").textContent = on ? figs.dataset.on : figs.dataset.off;
      figs.querySelector(".short").textContent = on ? figs.dataset.onShort : figs.dataset.offShort;
    }
  }
  if (figs) {
    showFigs(state.view === "figs");
    figs.addEventListener("click", function () {
      var keep = here();   // stay on the same step or figure
      state.view = state.view === "figs" ? "text" : "figs";
      showFigs(state.view === "figs");
      save("figsOnly", state.view === "figs" ? "1" : null);
      if (keep) goTo(keep);
      place = here();
      sync();
    });
  }
  // a link to a step that "figures only" hides lands on the next thing shown
  if (place) { var target = document.getElementById(place); if (target && !shown(target)) goTo(place); }

  /* ---------- language switch keeps your place: same chapter, same step or figure ---------- */
  var sw = document.getElementById("lang");
  if (sw) sw.addEventListener("click", function () {
    save("lang", sw.dataset.lang);
    var base = (sw.getAttribute("data-href") || sw.getAttribute("href")).split("#")[0].split("?")[0];
    sw.setAttribute("href", withState(base) + (place ? "#" + place : ""));
  });

  var menu = document.getElementById("menu"), side = document.getElementById("side");
  if (menu) menu.addEventListener("click", function () { side.classList.toggle("open"); });
  var cur = side && side.querySelector("a.cur");
  if (cur && cur.scrollIntoView) cur.scrollIntoView({ block: "center" });

  /* ---------- search: accents ignored, every word must match ---------- */
  var q = document.getElementById("q"), box = document.getElementById("results"), data = null, sel = -1;
  function setQ(v) { v = (v || "").trim(); if (v !== state.q) { state.q = v; syncUrl(); } }
  function closeResults() { box.hidden = true; setQ(""); }
  // on a phone the search box hides behind the search button and opens as a full-width bar under the header
  var find = document.getElementById("find"), top = document.querySelector("header.top");
  if (find && top) {
    find.addEventListener("click", function () {
      var open = !top.classList.contains("searching");
      top.classList.toggle("searching", open);
      if (open) q.focus(); else { q.blur(); closeResults(); }
    });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && top.classList.contains("searching")) { top.classList.remove("searching"); closeResults(); } });
  }
  var norm = function (s) { return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase(); };
  function load(cb) {
    if (data) return cb();
    fetch("../assets/search-" + lang + ".json").then(function (r) { return r.json(); }).then(function (d) {
      data = d.map(function (e) { e.n = norm(e.t + " " + e.h + " " + e.x); return e; }); cb();
    }).catch(function () { data = []; cb(); });
  }
  function snippet(e, words) {
    var n = norm(e.x), i = n.indexOf(words[0]), start = Math.max(0, i - 50), s = e.x.slice(start, start + 150);
    var esc = function (t) { return t.replace(/[&<>]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]; }); };
    var out = esc(s), ns = norm(s);
    words.forEach(function (w) { var k = ns.indexOf(w); if (k >= 0 && w.length > 1) out = esc(s.slice(0, k)) + "<mark>" + esc(s.slice(k, k + w.length)) + "</mark>" + esc(s.slice(k + w.length)); });
    return (start ? "…" : "") + out + "…";
  }
  function run() {
    var words = norm(q.value).split(/\s+/).filter(Boolean);
    setQ(q.value);
    if (!words.length) { box.hidden = true; return; }
    load(function () {
      var hits = data.filter(function (e) { return words.every(function (w) { return e.n.indexOf(w) >= 0; }); }).slice(0, 25);
      sel = -1;
      box.innerHTML = hits.length ? hits.map(function (e) { return '<a href="' + withState(e.u) + '"><b>' + e.t + (e.h ? " · " + e.h : "") + "</b>" + snippet(e, words) + "</a>"; }).join("") : "<div style='padding:.6rem'>" + (window.NO_RESULTS || "") + "</div>";
      box.hidden = false;
    });
  }
  if (q) {
    var timer;
    q.addEventListener("input", function () { clearTimeout(timer); timer = setTimeout(run, 120); });
    q.addEventListener("keydown", function (ev) {
      var links = box.querySelectorAll("a");
      if (ev.key === "ArrowDown" || ev.key === "ArrowUp") {
        ev.preventDefault(); if (!links.length) return;
        sel = (sel + (ev.key === "ArrowDown" ? 1 : -1) + links.length) % links.length;
        links.forEach(function (a, i) { a.classList.toggle("sel", i === sel); });
      } else if (ev.key === "Enter" && links.length) { location.href = links[Math.max(0, sel)].href; }
      else if (ev.key === "Escape") { closeResults(); q.blur(); }
    });
    q.addEventListener("focus", function () { if (q.value.trim() && box.hidden) run(); });
    document.addEventListener("click", function (ev) {
      if (!box.hidden && !box.contains(ev.target) && ev.target !== q && !(find && find.contains(ev.target))) closeResults();
    });
    // a link with ?q= opens with that search shown
    if (state.q) {
      q.value = state.q;
      if (find && top && getComputedStyle(find).display !== "none") top.classList.add("searching");
      run();
    }
  }

  sync();
})();
