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
})();
