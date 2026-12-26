// Stüdyo: ışık düğmesi ve canlı sahnenin açılışı. Çerez yok; ışık seçimi yalnız bu cihazda (localStorage "omsu_theme") durur, hiçbir yere gönderilmez.
(function () {
  var h = document.documentElement, b = document.querySelector(".isik"), mq = matchMedia("(prefers-color-scheme: dark)"), az = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var dosya = document.currentScript && document.currentScript.src || "";
  function karanlik() { var t = h.getAttribute("data-theme"); return t ? t === "dark" : mq.matches; }
  function yaz() {
    var k = karanlik(); if (b) b.setAttribute("aria-checked", String(!k));
    if (h.getAttribute("data-theme")) document.querySelectorAll('meta[name="theme-color"]').forEach(function (m) { m.content = k ? "#04141b" : "#e4e9ea"; });
  }
  if (b) {
    b.hidden = false; yaz();
    b.addEventListener("click", function () { var y = karanlik() ? "light" : "dark"; h.setAttribute("data-theme", y); try { localStorage.setItem("omsu_theme", y); } catch (e) {} yaz(); });
    if (mq.addEventListener) mq.addEventListener("change", yaz);
  }
  function ipucu() { var i = document.querySelector(".ipucu"); if (i && h.classList.contains("canli") && !az) i.hidden = false; }

  // Canlı 3 boyutlu sahne sayfadan sonra iner. Açılamazsa ya da cihaz yetişemezse hazır resim kalır, sayfa eksilmez.
  if (window.omsuSahne) return ipucu();
  var kutu = document.querySelector(".dunya"), bag = navigator.connection || {};
  // Hazır sahneler: ekran kartı kullanılamıyorsa her durağın kendi görüntüsü. Önce resim, geniş ekranda ardından aynı duraktan sessiz, kısa bir döngü. Yalnız gereken iner.
  function resimli() {
    if (!kutu || kutu.querySelector(".kareler")) return;
    var k = document.createElement("div"), son = "", bekle = 0, zor = az || bag.saveData; k.className = "kareler"; kutu.appendChild(k);
    function yol(d) { var u = new URL("../" + d, dosya); u.search = new URL(dosya).search; return u.href; }
    function temizle(e) { setTimeout(function () { while (k.firstChild && k.firstChild !== e) { if (k.firstChild.pause) k.firstChild.pause(); k.removeChild(k.firstChild); } }, 600); }
    function oynat(ad) {
      if (zor || son !== ad || ad.indexOf("-dik-") > 0) return;
      var v = document.createElement("video"); v.muted = v.loop = v.playsInline = true; v.preload = "auto"; v.tabIndex = -1; v.disablePictureInPicture = true;
      v.addEventListener("playing", function () { if (son !== ad || v.parentNode) return; k.appendChild(v); temizle(v);
        // çizemiyorsa resimde kal: kaydırma her şeyden önce gelir
        setTimeout(function () { var q = v.getVideoPlaybackQuality && v.getVideoPlaybackQuality(); if (v.parentNode && !document.hidden && q && q.totalVideoFrames > 30 && q.droppedVideoFrames > q.totalVideoFrames * .4) { zor = true; v.pause(); } }, 5000); });
      v.src = yol("video/sahne/" + ad.replace("-genis", "") + ".mp4"); var o = v.play(); if (o && o.catch) o.catch(function () {});
    }
    function sec() {
      bekle = 0; var b = document.querySelectorAll("main > [data-durak]"), n = 0, H = innerHeight;
      for (var i = 1; i < b.length; i++) if (b[i].getBoundingClientRect().top < H * .52) n = i;
      var ad = (karanlik() ? "gece" : "gunduz") + (innerWidth / H < .9 ? "-dik-" : "-genis-") + n; if (ad === son) return; son = ad;
      var im = new Image(); im.alt = ""; im.decoding = "async"; im.onload = function () { if (son !== ad) return; k.appendChild(im); temizle(im); setTimeout(function () { oynat(ad); }, 250); }; im.src = yol("img/sahne/durak/" + ad + ".webp");
    }
    function iste() { if (!bekle) bekle = requestAnimationFrame(sec); }
    addEventListener("scroll", iste, { passive: true }); addEventListener("resize", iste); new MutationObserver(iste).observe(h, { attributes: true, attributeFilter: ["data-theme"] }); if (mq.addEventListener) mq.addEventListener("change", iste); sec();
  }
  // tarayıcı ekran kartını kullanamıyorsa canlı sahneyi hiç indirme
  function kartVar() { try { var g = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true }), e; if (!g) return false; e = g.getExtension("WEBGL_lose_context"); if (e) e.loseContext(); return true; } catch (e) { return false; } }
  if (!kutu || !dosya) return;
  if (!window.WebGL2RenderingContext || !window.DecompressionStream || !kartVar()) return resimli();
  if (bag.saveData || /2g/.test(bag.effectiveType || "")) return resimli();
  window.omsuSahne = 1; h.classList.add("bekle");
  function dustu() { h.classList.remove("bekle", "canli"); h.style.cursor = ""; var i = document.querySelector(".ipucu"); if (i) i.hidden = true; resimli(); }
  function basla() {
    var bek = setTimeout(function () { h.classList.remove("bekle"); }, 4000), kok = new URL("../sahne/", dosya).href, ek = dosya.split("?")[1];
    import(new URL("sahne3b.js" + (ek ? "?" + ek : ""), dosya).href).then(function (m) {
      return m.baslat({ kutu: kutu, kok: kok, karanlik: karanlik, sakin: az, dusuk: (navigator.deviceMemory || 8) <= 3 || (navigator.hardwareConcurrency || 8) <= 3,
        hazir: function () { clearTimeout(bek); h.classList.remove("bekle"); h.classList.add("canli"); ipucu(); }, dustu: dustu });
    }).catch(function () { clearTimeout(bek); dustu(); });
  }
  if (document.readyState === "complete") basla(); else addEventListener("load", basla);
})();
