// Stüdyo: ışık düğmesi ve canlı sahnenin açılışı. Çerez yok; ışık seçimi yalnız bu cihazda (localStorage "omsu_theme") durur, hiçbir yere gönderilmez.
(function () {
  var h = document.documentElement, b = document.querySelector(".isik"), mq = matchMedia("(prefers-color-scheme: dark)"), az = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var dosya = document.currentScript && document.currentScript.src || "", kutu = document.querySelector(".dunya"), bag = navigator.connection || {};
  function karanlik() { var t = h.getAttribute("data-theme"); return t ? t === "dark" : mq.matches; }
  function yaz() { if (h.getAttribute("data-theme")) document.querySelectorAll('meta[name="theme-color"]').forEach(function (m) { m.content = karanlik() ? "#0b141b" : "#b9bab0"; }); }
  if (b) {
    b.hidden = false; yaz(); var mesgul = false;
    b.addEventListener("click", function () {
      if (mesgul) return; var y = karanlik() ? "light" : "dark";
      function cevir() { mesgul = false; b.classList.remove("bekliyor"); h.setAttribute("data-theme", y); try { localStorage.setItem("omsu_theme", y); } catch (e) {} yaz(); }
      // canlı sahnede öbür ışığın dokuları inmeden yazı rengi değişmez
      if (kutu && kutu.omsuMod) { mesgul = true; b.classList.add("bekliyor"); kutu.omsuMod(y === "light").then(cevir, cevir); } else cevir();
    });
  }

  // Canlı 3 boyutlu sahne sayfadan sonra iner. Açılamazsa ya da cihaz yetişemezse hazır görüntüler kalır, sayfa eksilmez.
  if (window.omsuSahne) return;
  // Hazır görüntüler: ekran kartı kullanılamıyorsa her durağın resmi, geniş ekranda kısa bir döngüsü ve duraklar arasında kaydırmayla ilerleyen kamera uçuşu. Yalnız gereken iner.
  function resimli() {
    if (!kutu || kutu.querySelector(".kareler")) return;
    var k = document.createElement("div"), son = "", bekle = 0, zor = az || bag.saveData, uc = null, ucMod = "", p = 0, hedef = 0, tepe = [], H = 1, tara = 0; k.className = "kareler"; kutu.appendChild(k);
    function yol(d) { var u = new URL("../" + d, dosya); u.search = new URL(dosya).search; return u.href; }
    function dik() { return innerWidth / innerHeight < .9; }
    function mod() { return karanlik() ? "gece" : "gunduz"; }
    function temizle(e) { setTimeout(function () { Array.prototype.slice.call(k.children).some(function (x) { if (x === e) return true; if (x !== uc) { if (x.pause) x.pause(); x.remove(); } }); }, 550); }
    function video(sinif) { var v = document.createElement("video"); v.muted = v.playsInline = true; v.preload = "auto"; v.tabIndex = -1; v.disablePictureInPicture = true; v.className = sinif; return v; }
    function oynat(ad) {
      if (zor || son !== ad || ad.indexOf("-dik-") > 0) return; var v = video("dongu"); v.loop = true;
      v.addEventListener("playing", function () { if (son !== ad || v.parentNode) return; k.appendChild(v); temizle(v);
        // çizemiyorsa resimde kal: kaydırma her şeyden önce gelir
        setTimeout(function () { var q = v.getVideoPlaybackQuality && v.getVideoPlaybackQuality(); if (v.parentNode && !document.hidden && q && q.totalVideoFrames > 30 && q.droppedVideoFrames > q.totalVideoFrames * .4) { zor = true; v.pause(); } }, 5000); });
      v.src = yol("video/sahne/" + ad.replace("-genis", "") + ".mp4"); var o = v.play(); if (o && o.catch) o.catch(function () {});
    }
    // kamera uçuşu: her karesi ayrı açılabilen kısa bir video, kaydırma onu ileri geri sarar
    function ucusHazirla() {
      var m = mod(); if (zor || dik() || ucMod === m) return; ucMod = m; if (uc) uc.remove(); uc = video("ucus"); uc.addEventListener("seeked", function () { uc.sarma = 0; ciz(); });
      uc.src = yol("video/sahne/" + m + "-ucus.mp4"); k.appendChild(uc);
    }
    function ciz() {
      if (!uc || uc.readyState < 2) return h.classList.remove("ucuyor"); var ucuyor = Math.abs(p - Math.round(p)) > .012; if (!ucuyor) { if (h.classList.contains("ucuyor") && k.querySelector('[data-ad="' + son + '"]')) h.classList.remove("ucuyor"); return; }
      var t = Math.min(p / 4 * uc.duration, uc.duration - .02); if (!uc.sarma && Math.abs(uc.currentTime - t) > .015) { uc.sarma = 1; uc.currentTime = t; } if (!uc.sarma || h.classList.contains("ucuyor")) h.classList.add("ucuyor");
    }
    function sec() {
      var ad = mod() + (dik() ? "-dik-" : "-genis-") + Math.round(p); if (ad === son) return; son = ad;
      var im = new Image(); im.alt = ""; im.decoding = "async"; im.setAttribute("data-ad", ad); im.onload = function () { if (son !== ad) return; k.appendChild(im); temizle(im); ciz(); setTimeout(function () { oynat(ad); }, 300); }; im.src = yol("img/sahne/durak/" + ad + ".webp");
    }
    function olc() { H = innerHeight; tepe = Array.prototype.map.call(document.querySelectorAll("main > [data-durak]"), function (x) { return x.getBoundingClientRect().top + scrollY; }); }
    function yeri() { var s = 0; for (var i = 1; i < tepe.length; i++) s += Math.max(0, Math.min(1, (H * .96 - tepe[i] + scrollY) / (H * .92))); return Math.min(4, s); }
    function adim() { tara = 0; hedef = yeri(); var f = hedef - p; p = Math.abs(f) < .008 || az || dik() ? hedef : p + f * .16; ciz(); if (Math.abs(p - Math.round(p)) < .012 || !uc || uc.readyState < 2) sec(); if (p !== hedef) iste(); }
    function iste() { if (!tara) tara = requestAnimationFrame(adim); }
    function yenile() { olc(); ucusHazirla(); iste(); }
    addEventListener("scroll", iste, { passive: true }); addEventListener("resize", yenile); new MutationObserver(yenile).observe(h, { attributes: true, attributeFilter: ["data-theme"] }); if (mq.addEventListener) mq.addEventListener("change", yenile);
    olc(); p = yeri(); sec(); setTimeout(yenile, 1200);
  }
  // tarayıcı ekran kartını kullanamıyorsa canlı sahneyi hiç indirme
  function kartVar() { try { var g = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true }), e; if (!g) return false; e = g.getExtension("WEBGL_lose_context"); if (e) e.loseContext(); return true; } catch (e) { return false; } }
  if (!kutu || !dosya) return;
  if (!window.WebGL2RenderingContext || !window.DecompressionStream || !kartVar()) return resimli();
  if (bag.saveData || /2g/.test(bag.effectiveType || "")) return resimli();
  window.omsuSahne = 1;
  function dustu() { h.classList.remove("canli"); h.style.cursor = ""; kutu.omsuMod = null; resimli(); }
  function basla() {
    var kok = new URL("../sahne/", dosya).href, ek = dosya.split("?")[1];
    import(new URL("sahne3b.js" + (ek ? "?" + ek : ""), dosya).href).then(function (m) {
      return m.baslat({ kutu: kutu, kok: kok, karanlik: karanlik, sakin: az, dusuk: (navigator.deviceMemory || 8) <= 3 || (navigator.hardwareConcurrency || 8) <= 3,
        hazir: function () { h.classList.add("canli"); }, dustu: dustu, donus: basla });
    }).catch(function (e) { if (e && e.name === "AbortError") return; dustu(); });
  }
  if (document.readyState === "complete") basla(); else addEventListener("load", basla);
})();
