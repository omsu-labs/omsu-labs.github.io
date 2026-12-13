// Omsu Labs: küçük yardımcılar. Çerez yok, ölçüm yok, dış istek yok.
(function () {
  // 1) Dil: Türkçe tarayıcıyı bir kez Türkçe sayfaya yönlendir; kişi dili kendisi seçtiyse ona uy.
  var html = document.documentElement, alt = document.querySelector('link[rel="alternate"][hreflang="tr"]');
  var chosen = null; try { chosen = localStorage.getItem("omsu_lang"); } catch (e) {}
  if (html.lang === "en" && alt && !chosen && /^tr\b/i.test(navigator.language || "")) { location.replace(alt.href + location.hash); return; }
  document.querySelectorAll("[data-lang]").forEach(function (a) {
    a.addEventListener("click", function () { try { localStorage.setItem("omsu_lang", a.getAttribute("data-lang")); } catch (e) {} });
  });

  // 2) Kesitler: sadece ekranda görünürken oynar (pil ve veri dostu). Hareket azaltılmışsa kendiliğinden oynamaz.
  var still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var vids = [].slice.call(document.querySelectorAll("video[data-src]"));
  function load(v) { if (!v.src) { v.src = v.getAttribute("data-src"); } }
  vids.forEach(function (v) {
    var w = v.closest(".vwrap"), b = w && w.querySelector(".vplay");
    if (b) b.addEventListener("click", function () { load(v); v.play(); w.classList.remove("paused"); });
    v.addEventListener("click", function () { if (v.paused) { load(v); v.play(); w && w.classList.remove("paused"); } else { v.pause(); w && w.classList.add("paused"); } });
    if (still && w) w.classList.add("paused");
  });
  if (!still && "IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { var v = e.target; if (e.isIntersecting) { load(v); var p = v.play(); if (p && p.catch) p.catch(function () {}); } else if (v.src) v.pause(); });
    }, { rootMargin: "120px" });
    vids.forEach(function (v) { io.observe(v); });
  } else if (!still) vids.forEach(function (v) { load(v); v.play(); });

  // 3) Dostlar: dokununca hikâyesi yazılır.
  var story = document.getElementById("story");
  document.querySelectorAll(".friends button").forEach(function (b) {
    b.addEventListener("click", function () {
      document.querySelectorAll(".friends button").forEach(function (x) { x.setAttribute("aria-pressed", "false"); });
      b.setAttribute("aria-pressed", "true");
      if (story) { var n = document.createElement("b"); n.textContent = b.getAttribute("data-name") + ": ";
        story.textContent = ""; story.appendChild(n); story.appendChild(document.createTextNode(b.getAttribute("data-story"))); }
    });
  });
  // 4) Açılıştaki mini bulmaca: karoya dokununca 90° döner; soldaki dosttan sağdaki eve yol kurulunca dost yürür.
  var pz = document.querySelector(".puzzle");
  if (pz) {
    var grid = pz.querySelector(".pzgrid"), pet = pz.querySelector(".pzpet"), home = pz.querySelector(".pzhome"), msg = pz.querySelector(".pzmsg");
    var tiles = {}, done = false;
    pz.querySelectorAll("button.tile").forEach(function (b) { tiles[b.dataset.x + "," + b.dataset.y] = b; });
    // yönler: 0 kuzey, 1 doğu, 2 güney, 3 batı. Düz karo 0-2, köşe 0-1; dönüşle kayar.
    function opens(b) { var r = (+b.dataset.r) % 4, base = b.dataset.k === "s" ? [0, 2] : [0, 1]; return base.map(function (d) { return (d + r) % 4; }); }
    var DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];
    function walk() { // soldan (0,1)'e batıdan gir, açıklıkları izle
      var x = 0, y = 1, from = 3, route = [];
      for (var i = 0; i < 20; i++) {
        var b = tiles[x + "," + y]; if (!b) return { route: route, ok: false };
        var o = opens(b); if (o.indexOf(from) < 0) return { route: route, ok: false };
        route.push(b); var out = o[0] === from ? o[1] : o[0];
        x += DX[out]; y += DY[out]; from = (out + 2) % 4;
        if (x === 4 && y === 1) return { route: route, ok: true };
      }
      return { route: route, ok: false };
    }
    function light() { var w = walk(); grid.querySelectorAll(".tile").forEach(function (t) { t.classList.remove("on"); }); w.route.forEach(function (t) { t.classList.add("on"); }); return w; }
    function centre(el) { var a = el.getBoundingClientRect(), c = pz.querySelector(".pzboard").getBoundingClientRect(); return [a.left - c.left + a.width / 2, a.top - c.top + a.height / 2]; }
    function finish(route) {
      done = true; pz.classList.add("solved");
      grid.querySelectorAll("button.tile").forEach(function (t) { t.disabled = true; });
      var h = centre(home), stops = route.map(centre).concat([[h[0] - home.getBoundingClientRect().width * .8, h[1] + 4]]), p0 = centre(pet), i = 0;
      function step() {
        if (still || i >= stops.length) { pet.style.transform = "translate(" + (stops[stops.length - 1][0] - p0[0]) + "px," + (stops[stops.length - 1][1] - p0[1]) + "px)"; setTimeout(arrive, still ? 0 : 260); return; }
        pet.style.transform = "translate(" + (stops[i][0] - p0[0]) + "px," + (stops[i][1] - p0[1]) + "px)"; i++; setTimeout(step, 230);
      }
      setTimeout(step, still ? 0 : 250);
    }
    function arrive() { pz.classList.add("home"); msg.textContent = pz.dataset.done; var c = pz.querySelector(".pzcta"); if (c) c.hidden = false; }
    grid.addEventListener("click", function (e) {
      var b = e.target.closest("button.tile"); if (!b || done) return;
      b.dataset.r = +b.dataset.r + 1; b.style.setProperty("--r", b.dataset.r);
      var w = light(); if (w.ok) finish(w.route);
    });
    light();
  }

  // 5) Ekran görüntüleri: dokununca büyük hali açılır (Esc, Kapat ya da boşluğa dokunma kapatır).
  var lb = document.querySelector(".lightbox");
  if (lb && lb.showModal) {
    var big = lb.querySelector("img"), last = null;
    document.querySelectorAll(".shot").forEach(function (b) {
      b.addEventListener("click", function () { var i = b.querySelector("img"); big.src = b.getAttribute("data-big"); big.alt = i.alt; last = b; lb.showModal(); });
    });
    lb.querySelector(".lbclose").addEventListener("click", function () { lb.close(); });
    lb.addEventListener("click", function (e) { if (e.target === lb) lb.close(); });
    lb.addEventListener("close", function () { if (last) last.focus(); });
  }
})();
