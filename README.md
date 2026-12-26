# Omsu Labs

Stüdyo sitesi (GitHub Pages): https://omsu-labs.github.io/  · main dalına giren her şey birkaç dakikada yayında olur.

## Sayfalar
| Adres | Ne |
|---|---|
| `/` ve `/tr/` | Stüdyo ana sayfası (İngilizce / Türkçe): stüdyo sahnesi, karanlık ve açık modlu. Türkçe tarayıcı ilk ziyarette `/tr/`'ye yönlenir. |
| `/homewardtails/` ve `/homewardtails/tr/` | Homeward Tails (Pati Yolu) tanıtım sayfası: kesitler, dostlar, özellikler, ebeveynler, Ana Ekran'a ekleme, SSS, basın kiti |
| `/homewardtails/play/` | Oyunun web sürümü. Telefona "uygulama gibi" eklenebilir (PWA), internetsiz çalışır. **Bu adres asla değişmemeli:** web oyuncularının kaydı bu adrese bağlı. |
| `/homewardtails/privacy/` ve `/homewardtails/gizlilik/` | Gizlilik politikası. **Play formlarında kayıtlı, asla taşınmaz.** Kaynak: pati-yolu `docs/gizlilik-politikasi.md` |
| `/homewardtails/presskit/` | Basın kiti (zip, ikon, afiş) |

## Logo
`assets/img/logo/` içinde Omsu Labs logosu (yatay, koyu zemin, dikey, simge). Site simgesi `assets/img/favicon.svg` ve `favicon.ico`. Tam set ve kaynak (`uret.py`) proje dosyalarındaki `omsu-labs-logo/son/` klasöründe; logo değişirse oradan kopyala, sonra `node tools/build.js` ve `tools/gorseller.js` çalıştır.

## Stüdyo ana sayfası (sahne)
- Metinleri `tools/build.js` içindeki `ST`, stili `assets/css/sahne.css`. `site.css` bu sayfada yüklenmez; oyun sayfaları kendi görünümünde kalır.
- Arkada tek bir canlı 3 boyutlu sahne durur (`assets/js/sahne3b.js`, three.js 0.180, MIT). Sayfa açıldıktan sonra iner; kaydırınca kamera beş duraktan geçer. Açılamazsa ya da cihaz yetişemezse `assets/img/sahne/` içindeki hazır resim kalır. "Hareketi azalt" açıksa sahne durur.
- Hız: ışık ve gölge karede hesaplanmaz, `pisir.mjs` önceden pişirir (`assets/sahne/isik.bin`). Sayfa kare süresini ölçüp dört kademe arasında kendi iner çıkar; ekran kartı yoksa ya da yetişemezse `assets/img/sahne/durak/` içindeki hazır resimlere geçer. Ekran kartı kullanılamayan geniş ekranda resmin yerine aynı durağın sessiz, 6 saniyelik döngüsü oynar (`assets/video/sahne/`, `klip.mjs` çizer). Model, ışık ya da kamera değişirse `sik.mjs`, sonra `pisir.mjs` çalışır; durak resimleri ve döngüler yeniden çizilir.
- Işık düğmesi `assets/js/sahne.js`; seçim yalnız cihazda (`omsu_theme`) durur. Çerez ve izleyici yok.
- Kaynaklar `tools/sahne3b/`: `model.py` (Blender bpy, `ham.glb` üretir), `sik.mjs` (`ham.glb` -> `assets/sahne/sahne.bin`), `kedi_doku.py` (Pofuduk'un dokuları), `sayfa.js` + `sahne3b.js` + `coz.js` (`npm i && npm run paket`).
- Sahne, stil ya da betik değişince `build.js` içindeki `SV` sayısını artır.

## Kurallar
- Çerez yok, ölçüm/izleme yok, dış kaynak (yazı tipi, kütüphane, CDN) yok. Kitle çocuk da içeriyor.
- Başlık yazı tipi Baloo 2 (SIL OFL lisanslı) sitenin içinde: `assets/fonts/baloo2.woff2` (Latin + Türkçe harfler, ~38 KB) ve lisansı `assets/fonts/OFL-baloo2.txt`. Dışarıdan yüklenmez.
- Google Play rozeti mağaza sayfası açılınca eklenecek (resmi rozet sadece gerçek bağlantıyla ve değiştirilmeden kullanılabiliyor). O zamana kadar "Yakında Google Play'de" yazısı var.
- Gizlilik sayfalarının metnine dokunulmaz; `build.js` sadece sitenin üst çubuğunu ve alt bilgisini çevresine sarar (`<!--politika-->` işaretleri arası). Politika değişince yeni HTML'yi (düz hali de olur) iki dosyaya koy, `node tools/build.js` çalıştır.

## Web oyununda bölüm sınırı
Web oyunu (`/homewardtails/play/`) ilk `WEB_LAST` ana bölümü açar (`tools/build.js` başında, şimdi 30). Sonrasında oyun "Yolculuk uygulamada sürüyor" ekranı gösterir; `PLAY_URL` doluysa ebeveyn kapısının arkasında Google Play düğmesi çıkar, boşsa "yakında" der. Günün bulmacası, hafta sonu etkinliği, Kalpli Yollar, köy ve albüm açık kalır. Sınır gelmeden önce ilerisine geçmiş web oyuncuları kesilmez. Telefon uygulaması hiç etkilenmez (değer yalnız `oyunu-guncelle.js` ile site kopyasına konur). Sayıyı değiştirince `build.js` ve `oyunu-guncelle.js` ikisini de çalıştır.

## Play çıkış günü
1. `tools/build.js` başındaki `PLAY_URL` satırına mağaza bağlantısını yaz: `https://play.google.com/store/apps/details?id=com.omsulabs.homewardtails`
2. İstersen resmi rozet: Google'ın rozet sayfasından (play.google.com/intl/tr/badges) Türkçe ve İngilizce rozeti indir, **değiştirmeden** `assets/img/google-play-tr.png` ve `google-play-en.png` olarak koy. Rozet yoksa sitenin kendi "Google Play'den indir" düğmesi çıkar.
3. `node tools/build.js` ve `PATI=../pati-yolu node tools/oyunu-guncelle.js` → "Yakında" yazan her yer (iki sayfanın düğmeleri, SSS, Android kurulum adımları, basın kiti, açıklamalar, oyun etiketi) Google Play'e döner; web oyununun bitiş ekranındaki düğme de Play'e gider.
4. `node tools/ekran.js` ile bak, PR aç.

## Google Search Console
Doğrulama dosya yöntemiyle yapıldı: kökteki `google8283130e3f50cdf3.html` (silme, taşıma; silinirse Search Console doğrulaması düşer). Diğer yol: `tools/build.js` başındaki `GSC` satırına Search Console'un verdiği "HTML etiketi" doğrulama kodunu (sadece `content="..."` içindeki değeri) yaz, build'i çalıştır, birleştir. Sonra Search Console'da "Doğrula"ya bas ve `https://omsu-labs.github.io/sitemap.xml` adresini site haritası olarak ekle. Bu etiket çerez ya da izleme değildir.
- Metinler `tools/build.js` içinde (TR + EN). HTML dosyalarını elle düzenleme, build ile üret.

## Araçlar (oyun deposu yanında: `../pati-yolu`)
```
node tools/build.js                                        # sayfaları üret
PATI=../pati-yolu node tools/oyunu-guncelle.js             # oyunun yeni sürümünü /homewardtails/play/'e kopyala (oyun her güncellendiğinde)
PATI=../pati-yolu NODE_PATH=$(npm root -g) node tools/kayit.js && sh tools/kesit-isle.sh   # oyundan kesitleri yeniden kaydet
PATI=../pati-yolu NODE_PATH=$(npm root -g) node tools/dostlar.js                          # dostların görselleri (sonra webp'ye çevrilir, bkz. aşağı)
NODE_PATH=$(npm root -g) node tools/gorseller.js           # paylaşım görselleri (og-*.png) ve küçük ikonlar
sh tools/basin-kiti.sh                                     # basın kiti zip
NODE_PATH=$(npm root -g) node tools/ekran.js               # tüm sayfaların ekran görüntüsü + hata kontrolü (tmp/ekran/)
```
`tmp/` klasörü depoya girmez.

## Oyunun uzaktan ayarı (`homewardtails/ayar.json`)
17 Ara 2026'dan ana kaynak **Firebase Remote Config** (aynı anahtarlar; pati-yolu `docs/play-adimlari.md` 9). Bu dosya **yedektir**: Firebase kurulu değilse ya da cevap vermezse Homeward Tails telefon uygulaması açılışta bu dosyayı indirir (kimliksiz, çerezsiz) ve **sonraki açılışta** uygular. Bir değeri değiştirirken ikisini birlikte değiştir. Güncelleme yayınlamadan reklam sıklığı ve teklif eşikleri buradan değişir. Oyun her değeri sınırlar; yanlış ya da eksik değer yok sayılır, varsayılan kalır (`index.html` içinde `CFG_DEF`, `CFG_LIM`).
- `adsTest`: `true` iken Google'ın deneme reklamı gelir. AdMob uygulamayı mağazada onaylayınca `false` yapılır (gerçek reklam).
- `rwCap` (0-20): günde en çok ödüllü reklam. `rwHint`, `rwWin`, `rwLogin`: ipucu, kazanınca 2 kat, giriş hediyesi 2 kat düğmeleri açık mı.
- `inOn`: 13+ bölüm arası reklam açık mı. `inFrom` (en az 21): kaçıncı bölümden sonra. `inEvery` (3-30): en az kaç bölümde bir. `inMin` (120-3600 sn): iki reklam arası en az süre.
- `starterFrom`, `supFrom` (en az 10): Başlangıç paketi ve Destekçi molası penceresinin çıkabileceği ilk bölüm.
Çocuklara (13 altı) bölüm arası reklam hiçbir ayarla açılmaz.
