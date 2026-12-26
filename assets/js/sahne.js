// Stüdyo ışıkları: karanlık / açık. Çerez yok; seçim yalnız bu cihazda (localStorage "omsu_theme") durur, hiçbir yere gönderilmez.
(function () {
  var h = document.documentElement, b = document.querySelector(".isik"), mq = window.matchMedia("(prefers-color-scheme: dark)");
  if (!b) return;
  function karanlik() { var t = h.getAttribute("data-theme"); return t ? t === "dark" : mq.matches; }
  function yaz() {
    var k = karanlik(); b.setAttribute("aria-checked", String(!k));
    if (h.getAttribute("data-theme")) document.querySelectorAll('meta[name="theme-color"]').forEach(function (m) { m.content = k ? "#04141b" : "#e4e9ea"; });
  }
  b.hidden = false; yaz();
  // Öbür modun resmi baştan inmez; düğmeye yaklaşınca ya da basınca iner, inmeden ışık değişmez.
  var hazir = null;
  function getir() {
    if (hazir) return hazir;
    var set = document.querySelector(karanlik() ? ".set.gun" : ".set.gec");
    return hazir = new Promise(function (bitti) {
      h.classList.add("iki-mod");
      var u = /url\("?(.+?)"?\)/.exec(getComputedStyle(set).backgroundImage), i = new Image();
      if (!u) return bitti();
      i.onload = i.onerror = bitti; i.src = u[1]; setTimeout(bitti, 1500);
    });
  }
  b.addEventListener("pointerenter", getir);
  b.addEventListener("focus", getir);
  b.addEventListener("click", function () {
    var y = karanlik() ? "light" : "dark";
    getir().then(function () { h.setAttribute("data-theme", y); try { localStorage.setItem("omsu_theme", y); } catch (e) {} yaz(); });
  });
  if (mq.addEventListener) mq.addEventListener("change", yaz);
})();
