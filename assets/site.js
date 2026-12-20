// Pool Facts: theme, language memory, "figures only", the side menu on phones, and search.
(function () {
  var root = document.documentElement, lang = document.body.dataset.lang;
  try { localStorage.setItem("lang", lang); } catch (e) {}

  // theme: auto (follow the device) → light → dark; remembered
  var th = document.getElementById("theme"), ICON = { auto: "◐", light: "☀", dark: "☾" }, ORDER = ["auto", "light", "dark"];
  function showTheme(m) {
    if (m === "auto") delete root.dataset.theme; else root.dataset.theme = m;
    if (th) { th.querySelector(".ic").textContent = ICON[m]; th.querySelector(".tl").textContent = th.dataset[m]; th.title = th.getAttribute("aria-label") + ": " + th.dataset[m]; }
  }
  if (th) {
    var themeNow = root.dataset.theme || "auto";   // (not "cur": the search code below has its own var cur)
    showTheme(themeNow);
    th.addEventListener("click", function () {
      themeNow = ORDER[(ORDER.indexOf(themeNow) + 1) % ORDER.length];
      showTheme(themeNow);
      try { if (themeNow === "auto") localStorage.removeItem("theme"); else localStorage.setItem("theme", themeNow); } catch (e) {}
    });
  }

  // language switch keeps your place: same chapter, same step
  var sw = document.getElementById("lang");
  if (sw) sw.addEventListener("click", function () {
    try { localStorage.setItem("lang", sw.dataset.lang); } catch (e) {}
    if (location.hash) sw.href = sw.href.split("#")[0] + location.hash;
  });

  // mark headings that have a figure in their section, so "figures only" keeps them
  var main = document.querySelector("main.sheet");
  if (main) {
    var kids = Array.prototype.slice.call(main.children), h2 = null, h3 = null;
    kids.forEach(function (el) {
      if (el.tagName === "H2") { h2 = el; h3 = null; }
      else if (el.tagName === "H3") { h3 = el; }
      else if (el.tagName === "FIGURE") { if (h2) h2.classList.add("has-fig"); if (h3) h3.classList.add("has-fig"); }
    });
  }
  var figs = document.getElementById("figs");
  function setFigs(on) {
    root.classList.toggle("figs-only", on);
    if (figs) {
      figs.querySelector(".long").textContent = on ? figs.dataset.on : figs.dataset.off;
      figs.querySelector(".short").textContent = on ? figs.dataset.onShort : figs.dataset.offShort;
    }
    try { localStorage.setItem("figsOnly", on ? "1" : "0"); } catch (e) {}
  }
  if (figs) { setFigs(root.classList.contains("figs-only")); figs.addEventListener("click", function () { setFigs(!root.classList.contains("figs-only")); }); }

  var menu = document.getElementById("menu"), side = document.getElementById("side");
  if (menu) menu.addEventListener("click", function () { side.classList.toggle("open"); });
  var cur = side && side.querySelector("a.cur");
  if (cur && cur.scrollIntoView) cur.scrollIntoView({ block: "center" });

  // search: accents ignored, every word must match
  var q = document.getElementById("q"), box = document.getElementById("results"), data = null, sel = -1;
  // on a phone the search box hides behind the ⌕ button and opens as a full-width bar under the header
  var find = document.getElementById("find"), top = document.querySelector("header.top");
  if (find && top) {
    find.addEventListener("click", function () {
      var open = !top.classList.contains("searching");
      top.classList.toggle("searching", open);
      if (open) q.focus(); else { q.blur(); box.hidden = true; }
    });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && top.classList.contains("searching")) { top.classList.remove("searching"); box.hidden = true; } });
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
    if (!words.length) { box.hidden = true; return; }
    load(function () {
      var hits = data.filter(function (e) { return words.every(function (w) { return e.n.indexOf(w) >= 0; }); }).slice(0, 25);
      sel = -1;
      box.innerHTML = hits.length ? hits.map(function (e) { return '<a href="' + e.u + '"><b>' + e.t + (e.h ? " · " + e.h : "") + "</b>" + snippet(e, words) + "</a>"; }).join("") : "<div style='padding:.6rem'>" + (window.NO_RESULTS || "") + "</div>";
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
      else if (ev.key === "Escape") { box.hidden = true; q.blur(); }
    });
    document.addEventListener("click", function (ev) { if (!box.contains(ev.target) && ev.target !== q) box.hidden = true; });
  }
})();
