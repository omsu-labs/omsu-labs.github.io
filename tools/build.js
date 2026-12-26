// Sitenin HTML sayfalarını iki dilde üretir. Metinleri değiştirmek için bu dosyadaki T (çeviriler) kısmını düzenle,
// sonra çalıştır:  node tools/build.js
// Üretilenler: index.html, tr/index.html, homewardtails/index.html, homewardtails/tr/index.html, 404.html, sitemap.xml
// Gizlilik sayfaları (homewardtails/privacy/ ve gizlilik/, Play formlarında kayıtlı, asla taşınmaz): metnine dokunulmaz,
// sadece sitenin üst çubuğu ve alt bilgisiyle sarılır. Politika metni değişince yeni HTML'yi o iki dosyaya koy (düz hali de olur), build'i çalıştır.
const fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, ".."), SITE = "https://omsu-labs.github.io";
const V = "9";   // css/js önbellek sürümü: stil değişince artır
// Google Play bağlantısı: mağaza sayfası herkese açılınca buraya yaz ve "node tools/build.js" çalıştır. Boşken sitede "Yakında Google Play'de" yazar.
// Doluyken: düğmeler, SSS, kurulum adımları, basın kiti ve açıklamalar "Google Play'de" haline geçer (adımlar: README "Play çıkış günü").
const PLAY_URL = "";
// Web oyununda ücretsiz açık ana bölüm sayısı (sonrası için oyun Google Play'e yönlendirir). tools/oyunu-guncelle.js de buradan okur.
const WEB_LAST = 30;
// Google Search Console doğrulama kodu (sadece content="..." içindeki değer). Çerez ya da izleme değildir, Google'a sitenin bizim olduğunu söyler.
const GSC = "";
const LIVE = !!PLAY_URL;
const PETS = JSON.parse(fs.readFileSync(path.join(__dirname, "dostlar.json"), "utf8"));
const EMAIL = "omsulabs@gmail.com";
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// ---------- küçük çizimler (SVG) ----------
const I = {
  logo: `<svg class="wordmark" viewBox="0 72 375 80" role="img" aria-label="Omsu Labs"><circle cx="36" cy="112" r="28.5" fill="#ff8fb1" stroke="#3d2c1e" stroke-width="7"/><circle cx="27.450000000000003" cy="108.58" r="3.42" fill="#3d2c1e"/><circle cx="44.55" cy="108.58" r="3.42" fill="#3d2c1e"/><path d="M31.439999999999998,115.99 q4.5600000000000005,5.016000000000001 9.120000000000001,0" fill="none" stroke="#3d2c1e" stroke-width="2.565" stroke-linecap="round"/><ellipse cx="23.174999999999997" cy="97.75" rx="6.2700000000000005" ry="3.42" fill="#fff" opacity=".55" transform="rotate(-35 23.174999999999997 97.75)"/><path d="M84,136 V102 A14,14 0 0 1 112,102 V136 M112,102 A14,14 0 0 1 140,102 V136" fill="none" stroke="#3d2c1e" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/><path d="M191,95 C188,90 183,88 177,88 C169,88 163,92 163,99 C163,106 169,109 177,111 C186,113 192,117 192,125 C192,132 185,136 177,136 C170,136 164,133 162,128" fill="none" stroke="#3d2c1e" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/><path d="M216,88 V122 A14,14 0 0 0 244,122 V88 V136" fill="none" stroke="#3d2c1e" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/><path d="M272,88 V136 M301,126 A10,10 0 1 0 281,126 A10,10 0 1 0 301,126 M301,116 V136 M313,88 V136 M313,126 A10,10 0 1 1 333,126 A10,10 0 1 1 313,126 M364,120 C362,117 359,116 355,116 C350,116 346,118 346,121 C346,124 349,125 355,126 C361,127 365,128.5 365,131 C365,134.5 360,136 355,136 C350,136 346,135 345,132" fill="none" stroke="#a0846b" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  logoDark: `<svg class="wordmark" viewBox="0 72 375 80" role="img" aria-label="Omsu Labs"><circle cx="36" cy="112" r="28.5" fill="#ff8fb1" stroke="#fff7ef" stroke-width="7"/><circle cx="27.450000000000003" cy="108.58" r="3.42" fill="#3d2c1e"/><circle cx="44.55" cy="108.58" r="3.42" fill="#3d2c1e"/><path d="M31.439999999999998,115.99 q4.5600000000000005,5.016000000000001 9.120000000000001,0" fill="none" stroke="#3d2c1e" stroke-width="2.565" stroke-linecap="round"/><ellipse cx="23.174999999999997" cy="97.75" rx="6.2700000000000005" ry="3.42" fill="#fff" opacity=".55" transform="rotate(-35 23.174999999999997 97.75)"/><path d="M84,136 V102 A14,14 0 0 1 112,102 V136 M112,102 A14,14 0 0 1 140,102 V136" fill="none" stroke="#fff7ef" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/><path d="M191,95 C188,90 183,88 177,88 C169,88 163,92 163,99 C163,106 169,109 177,111 C186,113 192,117 192,125 C192,132 185,136 177,136 C170,136 164,133 162,128" fill="none" stroke="#fff7ef" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/><path d="M216,88 V122 A14,14 0 0 0 244,122 V88 V136" fill="none" stroke="#fff7ef" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/><path d="M272,88 V136 M301,126 A10,10 0 1 0 281,126 A10,10 0 1 0 301,126 M301,116 V136 M313,88 V136 M313,126 A10,10 0 1 1 333,126 A10,10 0 1 1 313,126 M364,120 C362,117 359,116 355,116 C350,116 346,118 346,121 C346,124 349,125 355,126 C361,127 365,128.5 365,131 C365,134.5 360,136 355,136 C350,136 346,135 345,132" fill="none" stroke="#d9c2a8" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  play: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12.5-7.5z" fill="#3d2c1e" stroke="#3d2c1e" stroke-width="2" stroke-linejoin="round"/></svg>`,
  bell: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/></svg>`,
  share: `<svg viewBox="0 0 24 24" fill="none" stroke="#3d2c1e" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12M8 7l4-4 4 4"/><path d="M7 11H5.5v9.5h13V11H17"/></svg>`,
  add: `<svg viewBox="0 0 24 24" fill="none" stroke="#3d2c1e" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M12 8v8M8 12h8"/></svg>`,
  dots: `<svg viewBox="0 0 24 24" fill="#3d2c1e" aria-hidden="true"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg>`,
  mail: `<svg viewBox="0 0 24 24" fill="none" stroke="#3d2c1e" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M4 7l8 6 8-6"/></svg>`,
  heart: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z" fill="#ff8fb1" stroke="#3d2c1e" stroke-width="2.2" stroke-linejoin="round"/></svg>`,
  clock: `<svg viewBox="0 0 24 24" fill="none" stroke="#3d2c1e" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="#c9f0ff"/><path d="M12 7.5V12l3 2"/><path d="M4 4l16 16"/></svg>`,
  coin: `<svg viewBox="0 0 24 24" fill="none" stroke="#3d2c1e" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="#ffe08a"/><path d="M12 7.5v9M9.5 10c0-1.2 1-2 2.5-2s2.5.8 2.5 2-1 1.6-2.5 2-2.5.8-2.5 2 1 2 2.5 2 2.5-.8 2.5-2"/></svg>`,
  shield: `<svg viewBox="0 0 24 24" fill="none" stroke="#3d2c1e" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M12 3l7.5 3v5.5c0 4.5-3.3 8-7.5 9.5-4.2-1.5-7.5-5-7.5-9.5V6z" fill="#dff5e6"/><path d="M8.5 12l2.5 2.5 4.5-5"/></svg>`,
  lock: `<svg viewBox="0 0 24 24" fill="none" stroke="#3d2c1e" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><rect x="4.5" y="10.5" width="15" height="10" rx="3" fill="#ffe3ec"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/><circle cx="12" cy="15.5" r="1.4" fill="#3d2c1e"/></svg>`,
  sprout: `<svg viewBox="0 0 24 24" fill="none" stroke="#3d2c1e" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M12 21v-8"/><path d="M12 13c0-4-3-6-7-6 0 4 3 6 7 6z" fill="#8fd3a8"/><path d="M12 11c0-3.5 2.5-6 6.5-6 0 3.5-2.5 6-6.5 6z" fill="#8fd3a8"/></svg>`,
};
const hill = (col, up) => `<svg class="hill${up ? " up" : ""}" viewBox="0 0 1440 60" preserveAspectRatio="none" aria-hidden="true"><path d="${up ? "M0 60V30C240 0 480 0 720 22s480 30 720 0v38z" : "M0 0v30c240 30 480 30 720 8S1200-8 1440 22V0z"}" fill="${col}"/></svg>`;

// ---------- çeviriler ----------
const T = {
  en: {
    dir: "", other: "tr", otherName: "Türkçe", otherShort: "TR",
    skip: "Skip to content", nav: { games: "Games", promise: "Our promise", about: "About", contact: "Contact", play: "Play" },
    studioTitle: "Omsu Labs: cozy games for everyone",
    studioDesc: "Omsu Labs is a tiny independent studio making cozy, relaxing games and apps. Meet Homeward Tails, a satisfying path puzzle with 18 cute friends.",
    heroKicker: "Tiny indie studio",
    heroH1: `Small games with big hearts.`,
    heroLead: "We make cozy, relaxing games and apps: easy to pick up, hard to put down, and kind to your time.",
    meet: "Meet Homeward Tails", playBrowser: "Play in your browser", playFree: "Play free in your browser",
    gamesK: "Our games", gamesH: "What we're making",
    htDesc: "Turn the path tiles and help 18 little friends find their way home. Short, cozy levels you can play at your own pace.",
    chips: ["Puzzle", "Everyone", "Plays offline", "English · Türkçe"],
    gamePage: "Game page", soonPlay: "Coming soon to Google Play",
    nextH: "Something new is brewing", nextP: "Our next game (or maybe a helpful little app) is in the oven. It'll follow the same promise below.",
    promiseK: "Fair play", promiseH: "No timers, no tricks",
    promise: [["clock", "No waiting timers", "No lives, no energy bars. Play as long as you like, stop whenever you want."],
      ["coin", "No pay to continue", "No loot boxes, no countdowns, no pressure to buy. Anything we ever sell is one clear, one-time price."],
      ["shield", "No personal data", "We don't collect names, precise locations, contacts or advertising IDs. This website has no cookies or trackers."],
      ["sprout", "Play your way", "Offline, no account, no sign-up. Open it and play, whenever you like."]],
    aboutK: "About us", aboutH: "Two people, one cozy studio",
    aboutP: ["Omsu Labs is a tiny two-person studio from Türkiye. We make the kind of games we want to play ourselves on the couch after a long day: calm, cute and quietly clever.",
      "We care about soft colors, friendly sounds, levels that teach one new idea at a time, and respecting your time and your privacy."],
    contactK: "Contact", contactH: "Say hi!",
    contactP: "Questions, ideas, bug reports, press or partnerships: we read every message.",
    press: "Press kit", pressNote: "Press and creators: logos, screenshots and clips are in the",
    footer: { tag: "Cozy games and apps for everyone.", games: "Games", legal: "Legal", privacy: "Homeward Tails privacy policy", noCookies: "This site uses no cookies and no tracking.", made: "Made with love in Türkiye" },
    // ---------- Homeward Tails ----------
    htTitle: "Homeward Tails: a cozy path puzzle | Omsu Labs",
    htMeta: "A relaxing, satisfying path puzzle: turn the tiles and bring 18 cute friends home. No lives, no timers. Play free in your browser, coming soon to Google Play.",
    htName: "Homeward Tails", htAlt: "Pati Yolu in Turkish",
    htH1: `Turn the path.<br>Bring them home.`,
    pzTip: "Tap the tiles to turn them. Can you get {n} home?", pzDone: "{n} made it home! Endless paths like this are waiting in the game.", pzTile: "Turn this tile", pzLabel: "Mini puzzle: turn the tiles to build a path", pzHome: "Home", pzNext: "Play the next path",
    htLead: "A relaxing, satisfying tile-turning puzzle. Tap the tiles, click the path into place, and watch your little friend wiggle all the way home. No lives, no timers, no ads at start-up.",
    iphoneNote: "On iPhone or iPad? Open it in Safari and add it to your Home Screen. It works like a real app.", howInstall: "How?",
    howK: "How it plays", howH: "Easy to learn, lovely to finish",
    how: [["cozum", "Tap to turn", "Every tap turns a tile. Line up the path and your friend walks home."],
      ["kopru", "One new idea at a time", "Stones, bridges, twin tiles, dark nights, one-way arrows, tunnels and gears arrive slowly, each with its own easy level."],
      ["koy", "Build the Friends' Village", "Spend the stars and treats you earn on flowers, ponds, swings and windmills. From level 31 a garden opens too."],
      ["sapka", "Hats, paints, stickers", "Dress your friends in cute hats, paint their hats and houses, fill your sticker album and earn rewards for every badge."]],
    friendsK: "The friends", friendsH: "18 friends waiting to get home", friendsTip: "Tap a friend to say hello.",
    featK: "What's inside", featH: "Relaxing, satisfying, endlessly cozy",
    feats: ["Endless levels across Daisy Meadow, Mushroom Woods, Seashell Beach and Snowflake Hill",
      "Hand-made first levels that teach one thing at a time", "A daily puzzle with a gentle streak (missing a day won't break it)",
      "Daily goals, a weekly village building and a monthly season road", "A Level maker in the Play corner to share puzzles with friends",
      "Relaxed, Normal or Master difficulty", "3 free hints every day", "Plays offline, no account needed", "Readable without colors alone (shapes and marks too)", "In English, Turkish, Spanish, Portuguese, German and French"],
    shotsK: "Screenshots", shotsH: "Take a peek", shotsTip: "Tap a picture to see it bigger.", close: "Close",
    shotsAlt: ["A path puzzle in Mushroom Woods: turn the tiles to bring a friend home", "Level complete: three stars and a little celebration", "The Friends' Village with a rainbow, little houses and decorations",
      "The Seashell Beach map with its level stops", "Puffy trying on hats in the hat wardrobe", "The main menu with Bandit the raccoon and the village"],
    seasonH: "Something new every season", seasonP: "The game changes with the calendar. It's all free, and none of it rushes you.",
    seasons: [["kis", "Seasons", "Snow in winter, petals in spring, sparkles in summer, leaves in autumn. Every season brings your friends a free hat."],
      ["gece", "Firefly Night", "A 10-puzzle night adventure every weekend. No countdown: if you don't finish, your progress waits for next weekend."],
      ["kalp", "Heart Lanes", "Every year from February 10 to 16, a new heart puzzle opens each day. Collect all 7 hearts for a Heart Wreath in your village."]],
    playGet: "Get it on Google Play", playOn: "On Google Play",
    parentsK: "Fair play", parentsH: "Play at your own pace",
    parentsYes: ["No lives or energy bars", "No pay to continue, no loot boxes", "No account, no name or precise location collected", "Younger players need a grown-up to buy"],
    parentsP: "In the Android app, younger players only see family-safe ads they choose to watch for a reward. Players 13 and over may also see an occasional ad between levels (after level 20, at most every 5 levels). Ads are never personalized; never an ad at start-up, never a banner. The one-time \"Supporter pack\" removes all ads.",
    readPrivacy: "Read the privacy policy",
    installK: "Play anywhere", installH: "Put it on your Home Screen",
    iosH: "iPhone and iPad (Safari)",
    iosSteps: [`Open <a href="play/">the game</a> in <b>Safari</b>.`, `Tap the <b>Share</b> button <span class="nw">${I.share}.</span>`, `Choose <b>Add to Home Screen</b> <span class="nw">${I.add},</span> then <b>Add</b>.`, `Open Homeward Tails from your Home Screen. It runs full screen and saves your progress.`],
    andH: "Android and computers (Chrome, Edge)",
    andSteps: [`Open <a href="play/">the game</a>.`, `Tap the menu ${I.dots} and choose <b>Install app</b> or <b>Add to Home screen</b>.`, `The Google Play version is coming soon.`],
    installNote: "Your progress is saved on your device. The Home Screen app keeps its own save, so start playing from the icon.",
    faqK: "Questions", faqH: "Good to know",
    faq: [["Is it free?", `Yes. The first ${WEB_LAST} levels and the daily puzzle are free in your browser, and the full game comes free in the Android app.`],
      ["Will I lose my progress?", "Your progress is saved on your device. On iPhone, the safest place to play is the Home Screen app: Safari may clear website data you haven't opened for a while, but Home Screen apps keep theirs."],
      ["Does it work without internet?", "Yes. After the first visit the game plays offline."],
      ["When is it coming to Google Play?", "Soon! We're in closed testing now. And an App Store version will follow after Android."],
      ["Is it just for kids?", "Not at all! It's a calm puzzle for anyone who likes a cozy break. Try Master difficulty for a real challenge, or Relaxed for pure chill."],
      ["Can I take my browser progress to the app?", "Yes. In the game, open Settings and tap <b>Continue code</b>, then copy your code. Enter it in the Android app (or on a new phone) and you carry on from the same level. Levels, stars and treats move over."]],
    pressK: "Press kit", pressH: "For press and creators",
    facts: [["Developer", "Omsu Labs (Türkiye)"], ["Title", "Homeward Tails (Turkish: Pati Yolu)"], ["Genre", "Cozy puzzle, for everyone"], ["Platforms", `Web (first ${WEB_LAST} levels), Android (coming soon), iOS (later)`], ["Price", "Free"], ["Languages", "English, Turkish, Spanish, Portuguese (Brazil), German, French"], ["Contact", `<a href="mailto:${EMAIL}">${EMAIL}</a>`]],
    pressDl: [["presskit/homewardtails-presskit.zip", "Everything in one zip (icon, banner, screenshots, clips, friends)"], ["presskit/icon-1024.png", "App icon (1024 × 1024)"], ["presskit/banner-1024x500.png", "Banner (1024 × 500)"]],
    pressUse: "You're welcome to use these in articles and videos about the game.",
    ctaH: "Ready to bring them home?", ctaP: "It's free, it's cozy, and it takes ten seconds to start.",
    nf: { title: "Page not found | Omsu Labs", h: "Oops, this path doesn't lead anywhere!", p: "Let's take you back home.", home: "Go home" },
  },
  tr: {
    dir: "tr/", other: "en", otherName: "English", otherShort: "EN",
    skip: "İçeriğe geç", nav: { games: "Oyunlar", promise: "Sözümüz", about: "Hakkımızda", contact: "İletişim", play: "Oyna" },
    studioTitle: "Omsu Labs: herkes için sevimli oyunlar",
    studioDesc: "Omsu Labs, sevimli ve rahatlatıcı oyunlar ve uygulamalar yapan küçük bir bağımsız stüdyo. 18 sevimli dostlu, keyifli bir yol bulmacası olan Pati Yolu ile tanışın.",
    heroKicker: "Küçük, bağımsız stüdyo",
    heroH1: `Küçük oyunlar, kocaman kalpler.`,
    heroLead: "Sevimli, rahatlatıcı oyunlar ve uygulamalar yapıyoruz: başlaması kolay, bırakması zor, zamanına saygılı.",
    meet: "Pati Yolu ile tanış", playBrowser: "Tarayıcıda oyna", playFree: "Tarayıcıda ücretsiz oyna",
    gamesK: "Oyunlarımız", gamesH: "Neler yapıyoruz",
    htDesc: "Yol karolarını çevir, 18 minik dostun evinin yolunu bulmasına yardım et. Kendi hızında oynayacağın kısa, sıcacık bölümler.",
    chips: ["Bulmaca", "Her yaşa uygun", "İnternetsiz oynanır", "Türkçe · English"],
    gamePage: "Oyunun sayfası", soonPlay: "Yakında Google Play'de",
    nextH: "Yeni bir şey pişiyor", nextP: "Sıradaki oyunumuz (belki de işe yarar küçük bir uygulama) fırında. O da aşağıdaki sözümüze uyacak.",
    promiseK: "Adil oyun", promiseH: "Süre yok, hile yok",
    promise: [["clock", "Bekleme süresi yok", "Can yok, enerji yok. İstediğin kadar oyna, istediğin an bırak."],
      ["coin", "Devam etmek için ödeme yok", "Sürpriz kutu yok, geri sayım yok, satın alma baskısı yok. Bir şey satarsak tek ve net bir fiyatı olur."],
      ["shield", "Kişisel veri yok", "Ad, kesin konum, kişiler ya da reklam kimliği toplamayız. Bu sitede de çerez ve izleme yok."],
      ["sprout", "Nasıl istersen öyle oyna", "İnternetsiz, hesapsız, üyeliksiz. Aç ve oyna, ne zaman istersen."]],
    aboutK: "Hakkımızda", aboutH: "İki kişi, sıcacık bir stüdyo",
    aboutP: ["Omsu Labs, Türkiye'den iki kişilik minik bir stüdyo. Uzun bir günün sonunda koltukta kendimizin oynamak isteyeceği oyunlar yapıyoruz: sakin, sevimli ve sessizce zekice.",
      "Yumuşak renkleri, sevimli sesleri, her seferinde tek bir yenilik öğreten bölümleri, zamanına ve gizliliğine saygıyı önemsiyoruz."],
    contactK: "İletişim", contactH: "Merhaba de!",
    contactP: "Soru, fikir, hata bildirimi, basın ya da iş birliği: her mesajı okuyoruz.",
    press: "Basın kiti", pressNote: "Basın ve içerik üreticileri: logo, ekran görüntüsü ve kesitler",
    footer: { tag: "Herkes için sevimli oyunlar ve uygulamalar.", games: "Oyunlar", legal: "Yasal", privacy: "Pati Yolu gizlilik politikası", noCookies: "Bu sitede çerez ve izleme yok.", made: "Türkiye'de sevgiyle yapıldı" },
    htTitle: "Pati Yolu (Homeward Tails): sevimli yol bulmacası | Omsu Labs",
    htMeta: "Rahatlatıcı, keyifli bir yol bulmacası: karoları çevir, 18 sevimli dostu evine ulaştır. Can yok, süre yok. Tarayıcıda ücretsiz oyna, yakında Google Play'de.",
    htName: "Pati Yolu", htAlt: "İngilizce adı Homeward Tails",
    htH1: `Yolu çevir,<br>dostunu evine ulaştır.`,
    pzTip: "Karolara dokunup çevir. {n} evine ulaşabilecek mi?", pzDone: "{n} evine vardı! Oyunda bunun gibi bitmeyen yollar seni bekliyor.", pzTile: "Bu karoyu çevir", pzLabel: "Mini bulmaca: karoları çevirip yolu kur", pzHome: "Ev", pzNext: "Sıradaki yolu oyna",
    htLead: "Rahatlatıcı, insanı tatmin eden bir karo çevirme bulmacası. Karolara dokun, yolu tık tık yerine oturt, minik dostunun kıpır kıpır evine yürüyüşünü izle. Can yok, süre yok, açılışta reklam yok.",
    iphoneNote: "iPhone ya da iPad mi? Safari'de aç, Ana Ekran'a ekle. Gerçek bir uygulama gibi çalışır.", howInstall: "Nasıl?",
    howK: "Nasıl oynanır", howH: "Öğrenmesi kolay, bitirmesi keyifli",
    how: [["cozum", "Dokun, çevir", "Her dokunuş bir karoyu çevirir. Yolu birleştir, dostun evine yürüsün."],
      ["kopru", "Her seferinde tek yenilik", "Taşlar, köprüler, eş karolar, karanlık geceler, tek yönlü oklar, tüneller ve dişliler yavaş yavaş, her biri kendi kolay bölümüyle gelir."],
      ["koy", "Dostların köyünü kur", "Kazandığın yıldız ve kurabiyelerle çiçek, gölet, salıncak ve yel değirmeni al. 31. bölümden bahçe de açılır."],
      ["sapka", "Şapka, boya, çıkartma", "Dostlarına tatlı şapkalar giydir, şapkalarını ve evlerini boya, çıkartma albümünü doldur, her rozette ödül kazan."]],
    friendsK: "Dostlar", friendsH: "Evine kavuşmayı bekleyen 18 dost", friendsTip: "Merhaba demek için bir dosta dokun.",
    featK: "İçinde neler var", featH: "Rahatlatıcı, keyifli, bitmeyen bir sıcaklık",
    feats: ["Papatya Çayırı, Mantar Ormanı, Deniz Kabuğu Sahili ve Kardan Tepe'de bitmeyen bölümler",
      "Her seferinde tek bir şey öğreten elle yapılmış ilk bölümler", "Cezasız seriyle günün bulmacası (bir gün kaçırmak seriyi bozmaz)",
      "Günlük hedefler, haftalık köy yapısı ve aylık sezon yolu", "Oyun köşesinde arkadaşlarınla bulmaca paylaşabileceğin bölüm yapıcı",
      "Rahat, Normal ya da Usta zorluk", "Her gün 3 ücretsiz ipucu", "İnternetsiz oynanır, hesap gerekmez", "Sadece renge dayanmaz (şekil ve işaret de var)", "Türkçe, İngilizce, İspanyolca, Portekizce, Almanca ve Fransızca"],
    shotsK: "Ekran görüntüleri", shotsH: "Bir göz at", shotsTip: "Büyütmek için bir resme dokun.", close: "Kapat",
    shotsAlt: ["Mantar Ormanı'nda bir yol bulmacası: karoları çevirip dostu evine ulaştır", "Bölüm bitti: üç yıldız ve küçük bir kutlama", "Gökkuşağı, minik evler ve süslerle Dost Köyü",
      "Deniz Kabuğu Sahili haritası ve bölüm durakları", "Pofuduk şapka dolabında şapka deniyor", "Ana menü: rakun Maske ve köy"],
    seasonH: "Her mevsim yeni bir sürpriz", seasonP: "Oyun takvimle birlikte değişir. Hepsi ücretsiz, hiçbiri acele ettirmez.",
    seasons: [["kis", "Mevsimler", "Kışın kar yağar, baharda çiçekler uçuşur, yazın ışıltı, güzün yaprak. Her mevsim dostlarına hediye bir şapka gelir."],
      ["gece", "Ateş Böceği Gecesi", "Her hafta sonu 10 bulmacalık bir gece macerası. Geri sayım yok; bitiremezsen ilerlemen sonraki hafta sonunu bekler."],
      ["kalp", "Kalpli Yollar", "Her yıl 10-16 Şubat'ta her gün yeni bir kalpli bulmaca açılır. 7 kalbi topla, Kalp çelenk köyüne gelsin."]],
    playGet: "Google Play'den indir", playOn: "Google Play'de",
    parentsK: "Adil oyun", parentsH: "Kendi hızında oyna",
    parentsYes: ["Can ya da enerji yok", "Devam etmek için ödeme yok, sürpriz kutu yok", "Hesap yok; ad ya da kesin konum toplanmaz", "Küçükler satın almada büyüğe sorar"],
    parentsP: "Android uygulamasında küçük oyuncular yalnız kendi seçip ödül için izlediği, aileye uygun reklamı görür. 13 yaş ve üstüne ayrıca ara sıra bölüm arası reklam çıkabilir (20. bölümden sonra, en sık 5 bölümde bir). Reklamlar kişiye özel seçilmez; açılışta reklam yok, şerit reklam yok. Tek seferlik \"Destekçi paketi\" tüm reklamları kaldırır.",
    readPrivacy: "Gizlilik politikasını oku",
    installK: "Her yerde oyna", installH: "Ana Ekran'a ekle",
    iosH: "iPhone ve iPad (Safari)",
    iosSteps: [`<a href="../play/">Oyunu</a> <b>Safari</b>'de aç.`, `<b>Paylaş</b> düğmesine dokun <span class="nw">${I.share}.</span>`, `<b>Ana Ekrana Ekle</b>'yi seç <span class="nw">${I.add},</span> sonra <b>Ekle</b>'ye dokun.`, `Pati Yolu'nu Ana Ekran'dan aç. Tam ekran çalışır, ilerlemen kaydedilir.`],
    andH: "Android ve bilgisayar (Chrome, Edge)",
    andSteps: [`<a href="../play/">Oyunu</a> aç.`, `Menüye ${I.dots} dokun, <b>Uygulamayı yükle</b> ya da <b>Ana ekrana ekle</b>'yi seç.`, `Google Play sürümü yakında geliyor.`],
    installNote: "İlerlemen cihazında saklanır. Ana Ekran uygulamasının kaydı ayrıdır; o yüzden oynamaya simgeden başla.",
    faqK: "Sorular", faqH: "Bilmekte fayda var",
    faq: [["Ücretsiz mi?", `Evet. İlk ${WEB_LAST} bölüm ve günün bulmacası tarayıcıda ücretsiz; oyunun tamamı ücretsiz Android uygulamasında olacak.`],
      ["İlerlemem kaybolur mu?", "İlerlemen cihazında saklanır. iPhone'da en güvenli yer Ana Ekran uygulaması: Safari uzun süre açılmayan sitelerin verisini silebilir, Ana Ekran uygulamalarınınkini silmez."],
      ["İnternetsiz çalışır mı?", "Evet. İlk ziyaretten sonra internetsiz oynanır."],
      ["Google Play'e ne zaman geliyor?", "Yakında! Şu an kapalı testteyiz. App Store sürümü Android'den sonra gelecek."],
      ["Sadece çocuklar için mi?", "Hiç değil! Sakin bir mola isteyen herkes için bir bulmaca. Gerçek bir meydan okuma için Usta, tamamen kafa dinlemek için Rahat zorluğu dene."],
      ["Tarayıcıdaki ilerlemem uygulamaya geçer mi?", "Evet. Oyunda Ayarlar'ı aç, <b>Devam kodu</b>'na dokun ve kodunu kopyala. Android uygulamasında (ya da yeni telefonda) bu kodu yazınca aynı bölümden devam edersin. Bölümler, yıldızlar ve kurabiyeler taşınır."]],
    pressK: "Basın kiti", pressH: "Basın ve içerik üreticileri için",
    facts: [["Geliştirici", "Omsu Labs (Türkiye)"], ["Ad", "Pati Yolu (İngilizce: Homeward Tails)"], ["Tür", "Sevimli bulmaca, herkes için"], ["Platformlar", `Web (ilk ${WEB_LAST} bölüm), Android (yakında), iOS (sonra)`], ["Fiyat", "Ücretsiz"], ["Diller", "Türkçe, İngilizce, İspanyolca, Portekizce (Brezilya), Almanca, Fransızca"], ["İletişim", `<a href="mailto:${EMAIL}">${EMAIL}</a>`]],
    pressDl: [["../presskit/homewardtails-presskit.zip", "Hepsi tek zip'te (ikon, afiş, ekran görüntüleri, kesitler, dostlar)"], ["../presskit/icon-1024.png", "Uygulama ikonu (1024 × 1024)"], ["../presskit/banner-1024x500.png", "Afiş (1024 × 500)"]],
    pressUse: "Oyunla ilgili yazı ve videolarda gönül rahatlığıyla kullanabilirsin.",
    ctaH: "Dostlarını evine ulaştırmaya hazır mısın?", ctaP: "Ücretsiz, sıcacık ve başlamak on saniye sürüyor.",
    nf: { title: "Sayfa bulunamadı | Omsu Labs", h: "Hay aksi, bu yol bir yere çıkmıyor!", p: "Seni eve geri götürelim.", home: "Ana sayfaya dön" },
  },
};

// ---------- Play çıkış günü: PLAY_URL doluysa "yakında" yazan her yer değişir ----------
if (LIVE) {
  const P = `<a href="${PLAY_URL}">`;
  Object.assign(T.en, { htMeta: "A relaxing, satisfying path puzzle: turn the tiles and bring 18 cute friends home. No lives, no timers. Play free in your browser or get it on Google Play." });
  Object.assign(T.tr, { htMeta: "Rahatlatıcı, keyifli bir yol bulmacası: karoları çevir, 18 sevimli dostu evine ulaştır. Can yok, süre yok. Tarayıcıda ücretsiz oyna ya da Google Play'den indir." });
  T.en.andH = "Android: Google Play"; T.tr.andH = "Android: Google Play";
  T.en.andSteps = [`${P}Get Homeward Tails on Google Play</a> (free).`, `Your progress in the app is saved on your phone.`, `On a computer? <a href="play/">Play in your browser</a> and use <b>Install app</b> in the menu ${I.dots}.`];
  T.tr.andSteps = [`${P}Pati Yolu'nu Google Play'den indir</a> (ücretsiz).`, `Uygulamadaki ilerlemen telefonunda saklanır.`, `Bilgisayarda mısın? <a href="../play/">Tarayıcıda oyna</a>, menüden ${I.dots} <b>Uygulamayı yükle</b>'yi seç.`];
  T.en.faq[0][1] = `Yes. The first ${WEB_LAST} levels and the daily puzzle are free in your browser, and the full game is free in the Android app on Google Play.`;
  T.tr.faq[0][1] = `Evet. İlk ${WEB_LAST} bölüm ve günün bulmacası tarayıcıda ücretsiz; oyunun tamamı Google Play'deki ücretsiz Android uygulamasında.`;
  T.en.faq[3] = ["Is it on Google Play?", `Yes! ${P}Download it free from Google Play</a>. An App Store version will follow later.`];
  T.tr.faq[3] = ["Google Play'de var mı?", `Evet! ${P}Google Play'den ücretsiz indirebilirsin</a>. App Store sürümü daha sonra gelecek.`];
  T.en.facts[3][1] = `Web (first ${WEB_LAST} levels), ${P}Android (Google Play)</a>, iOS (later)`; T.tr.facts[3][1] = `Web (ilk ${WEB_LAST} bölüm), ${P}Android (Google Play)</a>, iOS (sonra)`;
}
// "Yakında Google Play'de" etiketi ya da (çıkıştan sonra) Google Play düğmesi.
// Resmi rozet: Google'ın rozet sayfasından indirilip değiştirilmeden assets/img/google-play-en.png ve -tr.png olarak konursa o kullanılır.
function playBadge(L, up) {
  const t = T[L];
  if (!LIVE) return `<span class="soon">${I.bell} ${t.soonPlay}</span>`;
  const img = `assets/img/google-play-${L}.png`;
  if (fs.existsSync(path.join(ROOT, img))) return `<a class="playbadge" href="${PLAY_URL}"><img src="${up}${img}" alt="${esc(t.playGet)}" height="58"></a>`;
  return `<a class="btn playbtn" href="${PLAY_URL}">${I.play} ${t.playGet}</a>`;
}

// ---------- ortak parçalar ----------
// up: sayfanın kökten derinliği ("" , "../", "../../")
function head(L, o) {
  const alt = (l, p) => `${SITE}/${p[l]}`;
  return `<!DOCTYPE html>
<html lang="${L}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(o.title)}</title>
<meta name="description" content="${esc(o.desc)}">
<meta name="theme-color" content="#fff7ef">${GSC ? `\n<meta name="google-site-verification" content="${esc(GSC)}">` : ""}
<link rel="canonical" href="${alt(L, o.paths)}">
<link rel="alternate" hreflang="en" href="${alt("en", o.paths)}">
<link rel="alternate" hreflang="tr" href="${alt("tr", o.paths)}">
<link rel="alternate" hreflang="x-default" href="${alt("en", o.paths)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Omsu Labs">
<meta property="og:title" content="${esc(o.title)}">
<meta property="og:description" content="${esc(o.desc)}">
<meta property="og:image" content="${SITE}/assets/img/og-${o.og}-${L}.png">
<meta property="og:url" content="${alt(L, o.paths)}">
<meta property="og:locale" content="${L === "tr" ? "tr_TR" : "en_US"}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${o.up}assets/img/favicon.svg?v=2" type="image/svg+xml">
<link rel="icon" href="${o.up}assets/img/favicon-32.png?v=2" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="${o.up}assets/img/apple-touch-icon.png?v=2">
<link rel="stylesheet" href="${o.up}assets/css/site.css?v=${V}">
${o.extraHead || ""}</head>
<body>
<a class="skip" href="#main">${T[L].skip}</a>`;
}
function topbar(L, o) {
  const t = T[L], home = o.up + t.dir, ht = o.up + "homewardtails/" + t.dir;
  return `<header class="top"><div class="wrap">
<a class="brand" href="${home}">${I.logo}</a>
<nav class="nav" aria-label="Menu">
<a href="${home}#games">${t.nav.games}</a><a href="${home}#promise">${t.nav.promise}</a><a href="${home}#about">${t.nav.about}</a><a href="${home}#contact">${t.nav.contact}</a>
${o.game ? `<a class="keep" href="${o.up}homewardtails/play/">▶ ${t.nav.play}</a>` : ""}
<a class="lang" href="${o.otherHref}" hreflang="${t.other}" lang="${t.other}" data-lang="${t.other}" title="${t.otherName}">${t.otherShort}</a>
</nav></div></header>`;
}
function footer(L, o) {
  const t = T[L], f = t.footer, home = o.up + t.dir;
  return `<footer><div class="wrap">
<div class="cols">
<div><a class="brand" href="${home}">${I.logoDark}</a><p style="margin-top:10px">${f.tag}</p><p><a href="mailto:${EMAIL}">${EMAIL}</a></p></div>
<div><b>${f.games}</b><ul><li><a href="${o.up}homewardtails/${t.dir}">${L === "tr" ? "Pati Yolu" : "Homeward Tails"}</a></li><li><a href="${o.up}homewardtails/play/">${t.playBrowser}</a></li></ul></div>
<div><b>${f.legal}</b><ul><li><a href="${o.up}homewardtails/${L === "tr" ? "gizlilik" : "privacy"}/">${f.privacy}</a></li><li>${f.noCookies}</li></ul></div>
</div>
<p class="small">© 2026 Omsu Labs · ${f.made} · <a href="${o.otherHref}" hreflang="${t.other}" data-lang="${t.other}">${t.otherName}</a></p>
</div></footer>
<script src="${o.up}assets/js/site.js?v=${V}" defer></script>
</body>
</html>
`;
}
const video = (up, L, name, alt, cls = "") => `<div class="phone ${cls} vwrap"><video data-src="${up}assets/video/${L}-${name}.mp4" poster="${up}assets/video/${L}-${name}.webp" muted loop playsinline preload="none" aria-label="${esc(alt)}"></video><button class="vplay" type="button" aria-label="Play"></button></div>`;


// ---------- açılıştaki mini bulmaca (4×3) ----------
// Yol: soldan (0,1) girer, sağdan (3,1) çıkar. Karo: s = düz (K-G), c = köşe (K-D); r = 90° dönüş sayısı.
// Başta 5 karo yanlış duruyor, 5 dokunuşta çözülür. Süs karoları dönmez.
const PZ = [
  ["d1", "c:1:0", "c:2:1", "d2"],
  ["s:1:1", "c:3:2", "s:0:0", "c:1:0"],
  ["d3", "d4", "c:0:3", "c:3:3"]];
const deco = { d1: `<circle cx="32" cy="34" r="9" fill="#fff"/><circle cx="32" cy="34" r="4" fill="#ffd36b"/><circle cx="66" cy="62" r="8" fill="#ff8fb1"/><circle cx="66" cy="62" r="3.5" fill="#fff3c4"/>`,
  d2: `<path d="M30 70c0-16 8-26 20-26s20 10 20 26z" fill="#6fbf86" stroke="#3d2c1e" stroke-width="4"/><circle cx="42" cy="58" r="3" fill="#ff8fb1"/><circle cx="58" cy="62" r="3" fill="#ff8fb1"/>`,
  d3: `<path d="M38 66h24v10H38z" fill="#fff7ea" stroke="#3d2c1e" stroke-width="4"/><path d="M28 66c0-14 10-22 22-22s22 8 22 22z" fill="#ff7a7a" stroke="#3d2c1e" stroke-width="4"/><circle cx="42" cy="56" r="4" fill="#fff"/><circle cx="58" cy="54" r="3" fill="#fff"/>`,
  d4: `<circle cx="34" cy="66" r="8" fill="#fff"/><circle cx="34" cy="66" r="3.5" fill="#ffd36b"/><circle cx="64" cy="36" r="9" fill="#b48cff"/><circle cx="64" cy="36" r="4" fill="#fff3c4"/>` };
function puzzle(L, up) {
  const t = T[L], p = PETS[0], n = L === "tr" ? p.tr : p.en;
  const cells = PZ.map((row, y) => row.map((c, x) => {
    if (c[0] === "d") return `<span class="tile deco" aria-hidden="true"><svg viewBox="0 0 100 100">${deco[c]}</svg></span>`;
    const [k, sol, r] = c.split(":");
    const d = k === "s" ? "M50 -4V104" : "M50 -4Q50 50 104 50";
    return `<button type="button" class="tile" data-k="${k}" data-sol="${sol}" data-r="${r}" data-x="${x}" data-y="${y}" style="--r:${r}" aria-label="${esc(t.pzTile)}"><svg viewBox="0 0 100 100" aria-hidden="true"><path class="rim" d="${d}"/><path class="road" d="${d}"/></svg></button>`;
  }).join("")).join("");
  return `<div class="puzzle" data-done="${esc(t.pzDone.replace("{n}", n))}">
<div class="pzboard">
<img class="pzpet" src="${up}assets/img/dostlar/1.webp" width="240" height="250" alt="${esc(n)}">
<div class="pzgrid" role="group" aria-label="${esc(t.pzLabel)}">${cells}</div>
<svg class="pzhome" viewBox="0 0 64 64" role="img" aria-label="${esc(t.pzHome)}"><path d="M8 30L32 9l24 21" fill="none" stroke="#3d2c1e" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path d="M14 28v26h36V28L32 13z" fill="#fff3d9" stroke="#3d2c1e" stroke-width="4.5" stroke-linejoin="round"/><path d="M6 31L32 8l26 23" fill="none" stroke="#ff7a7a" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><rect x="27" y="38" width="11" height="16" rx="4" fill="#ffb067" stroke="#3d2c1e" stroke-width="4"/><path d="M32 22c-2-3-6-1-4 2l4 4 4-4c2-3-2-5-4-2z" fill="#ff8fb1"/></svg>
<span class="pzheart" aria-hidden="true">${I.heart}${I.heart}${I.heart}</span>
</div>
<p class="pzmsg" aria-live="polite">${esc(t.pzTip.replace("{n}", n))}</p>
<p class="pzcta" hidden><a class="btn go" href="${up}homewardtails/play/">${I.play} ${t.pzNext}</a></p>
</div>`;
}

// ---------- stüdyo ana sayfası: stüdyo sahnesi ----------
// Kendi stili (assets/css/sahne.css) ve ışık düğmesi (assets/js/sahne.js) var; site.css yüklenmez. Sahne resimleri: assets/img/sahne/ (Blender, kaynak proje dosyalarında site-sahne/kaynak).
// Kural: buradaki stüdyo cümleleri her oyun için doğru kalmalı. Bir oyuna özgü söz (süre yok, can yok...) o oyunun kapağına yazılır.
const SV = "6";   // sahne.css / sahne.js önbellek sürümü
const ST = {
  en: {
    title: "Omsu Labs: independent game studio", desc: "Omsu Labs is a two-person independent game studio from Türkiye. Play our first game, Homeward Tails, free in your browser.",
    nav: [["games", "Games"], ["about", "Studio"], ["contact", "Contact"]], light: "Daylight view",
    h1: "Every game gets its own stage.", lead: "Omsu Labs is a two-person game studio from Türkiye. Each of our games has its own look, its own rules and its own world.",
    play: "Play Homeward Tails in your browser", next: "Next game", gamesH: "Now on stage",
    ipucu: ["The light follows you. Tap Pofuduk, turn the path tiles, pull at the cloth.", "Tap Pofuduk, turn the path tiles, pull at the cloth."], pati: ["Turn the tiles and open a way home for 18 little friends.", "No lives or energy bars, and no account needed."], nextH: "The next game is under the cloth", nextP: "It's a different kind of game. We'll uncover it right here when it's ready.",
    aboutH: "Two people build everything here", aboutP: ["We make the games we want to play ourselves, and we don't stick to one genre. Our first is a calm puzzle. The next one is something else entirely.",
      "Homeward Tails has its own page, where ads, prices and privacy are explained in plain words."],
    contactH: "Write to us", footTheme: "This site uses no cookies and no tracking.",
  },
  tr: {
    title: "Omsu Labs: bağımsız oyun stüdyosu", desc: "Omsu Labs, Türkiye'den iki kişilik bağımsız bir oyun stüdyosu. İlk oyunumuz Pati Yolu'nu tarayıcında ücretsiz oyna.",
    nav: [["games", "Oyunlar"], ["about", "Stüdyo"], ["contact", "İletişim"]], light: "Gündüz görünümü",
    h1: "Her oyun kendi sahnesinde.", lead: "Omsu Labs, Türkiye'den iki kişilik bir oyun stüdyosu. Her oyunumuzun görüntüsü, kuralları ve dünyası kendine ait.",
    play: "Pati Yolu'nu tarayıcında oyna", next: "Sıradaki oyun", gamesH: "Şimdi sahnede",
    ipucu: ["Işık seni izliyor. Pofuduk'a dokun, yolu çevir, örtüyü yokla.", "Pofuduk'a dokun, yolu çevir, örtüyü yokla."], pati: ["Karoları çevir, 18 minik dosta evinin yolunu aç.", "Can ya da enerji yok, hesap da gerekmiyor."], nextH: "Sıradaki oyun örtünün altında", nextP: "Başka türden bir oyun. Hazır olunca örtüsünü burada açacağız.",
    aboutH: "Buradaki her şeyi iki kişi yapıyor", aboutP: ["Kendimizin oynamak istediği oyunları yapıyoruz ve tek bir türe bağlı kalmıyoruz. İlki sakin bir bulmaca. Sıradaki bambaşka bir şey.",
      "Pati Yolu'nun kendi sayfası var. Reklam, ücret ve gizlilik bilgisi orada açık açık yazıyor."],
    contactH: "Bize yaz", footTheme: "Bu sitede çerez ve izleme yok.",
  },
};
// Logo tek renk: çizgiler yazı renginde, moda göre değişir.
const logoTek = I.logo.replace(/fill="#ff8fb1"/, 'fill="none"').replace(/<ellipse[^>]*\/>/, "").replace(/#3d2c1e/g, "currentColor").replace(/#a0846b/g, "currentColor");
function studio(L) {
  const t = T[L], s = ST[L], up = L === "en" ? "" : "../", home = up + t.dir, ht = up + "homewardtails/" + t.dir, play = up + "homewardtails/play/";
  const o = { up, paths: { en: "", tr: "tr/" }, title: s.title, desc: s.desc, og: "studio",
    extraHead: `<link rel="preload" href="${up}assets/fonts/archivo.woff2" as="font" type="font/woff2" crossorigin>
<script>try{var o=localStorage.getItem("omsu_theme");if(o==="dark"||o==="light")document.documentElement.setAttribute("data-theme",o)}catch(e){}</script>
<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@type": "Organization", name: "Omsu Labs", url: SITE + "/",
      logo: `${SITE}/assets/img/apple-touch-icon.png`, email: EMAIL, description: ST.en.desc })}</script>\n` };
  const other = L === "en" ? "tr/" : "../", dil = (cls, txt) => `<a${cls} href="${other}" hreflang="${t.other}" lang="${t.other}" data-lang="${t.other}" title="${t.otherName}">${txt}</a>`;
  return head(L, o)
    .replace(`<link rel="stylesheet" href="${up}assets/css/site.css?v=${V}">`, `<link rel="stylesheet" href="${up}assets/css/sahne.css?v=${SV}">`)
    .replace('<meta name="theme-color" content="#fff7ef">', '<meta name="theme-color" content="#e4e9ea" media="(prefers-color-scheme: light)">\n<meta name="theme-color" content="#04141b" media="(prefers-color-scheme: dark)">')
    .replace('class="skip"', 'class="atla"') + `
<header class="ust"><div class="kap">
<a class="marka" href="${home || "./"}">${logoTek}</a>
<nav aria-label="Menu">${s.nav.map(([k, n]) => `<a href="#${k}">${n}</a>`).join("")}</nav>
<button class="isik" type="button" role="switch" aria-checked="false" aria-label="${s.light}" title="${s.light}" hidden><i><svg class="ay" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z"/></svg><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.2" fill="currentColor"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M18.7 5.3l-1.4 1.4M6.7 17.3l-1.4 1.4"/></svg></i></button>
${dil(' class="dil"', t.otherShort)}
</div></header>
<div class="dunya" aria-hidden="true"><div class="set gun"></div><div class="set gec"></div></div>
<main id="main">
<section class="durak acilis" data-durak><div class="soz">
<h1>${s.h1}</h1>
<p>${s.lead}</p>
<a class="dg" href="${play}"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 3.5v17l14-8.5z"/></svg>${s.play}</a>
<p class="ipucu" hidden><span class="fareli">${s.ipucu[0]}</span><span class="parmakli">${s.ipucu[1]}</span></p>
</div></section>
<section class="durak oyun" id="games" data-durak aria-label="${s.gamesH}">
<div class="soz pati" id="homewardtails">
<div class="ad"><img src="${up}assets/img/homewardtails-icon.webp" width="84" height="84" alt=""><h2>${t.htName}</h2></div>
<p>${s.pati[0]}</p>
<p id="promise">${s.pati[1]}</p>
<div class="dugmeler"><a class="btn go" href="${play}">${I.play} ${t.playFree}</a><a class="btn" href="${ht}">${t.gamePage}</a>${playBadge(L, up)}</div>
</div>
</section>
<section class="durak sag" id="next" data-durak><div class="soz">
<h2>${s.nextH}</h2>
<p>${s.nextP}</p>
</div></section>
<section class="durak" id="about" data-durak><div class="soz">
<h2>${s.aboutH}</h2>
${s.aboutP.map(p => `<p>${p}</p>`).join("")}
</div></section>
<section class="durak yaz" id="contact" data-durak><div class="soz">
<h2>${s.contactH}</h2>
<a class="posta" href="mailto:${EMAIL}">${EMAIL}</a>
<p>${t.contactP}</p>
<p>${t.pressNote} <a href="${ht}#press">${t.press}</a>.</p>
</div></section>
</main>
<footer class="alt"><div class="kap">
<a href="${ht}">${t.htName}</a><a href="${up}homewardtails/${L === "tr" ? "gizlilik" : "privacy"}/">${t.footer.privacy}</a>${dil("", t.otherName)}
<p>© 2026 Omsu Labs. ${s.footTheme}</p>
</div></footer>
<script src="${up}assets/js/site.js?v=${V}" defer></script>
<script src="${up}assets/js/sahne.js?v=${SV}" defer></script>
</body>
</html>
`;
}

// ---------- Homeward Tails sayfası ----------
function game(L) {
  const t = T[L], up = L === "en" ? "../" : "../../", play = up + "homewardtails/play/";
  const o = { up, game: true, paths: { en: "homewardtails/", tr: "homewardtails/tr/" }, title: t.htTitle, desc: t.htMeta, og: "homewardtails", otherHref: L === "en" ? "tr/" : "../",
    extraHead: `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@type": "VideoGame", name: "Homeward Tails", alternateName: "Pati Yolu",
      url: `${SITE}/homewardtails/`, genre: "Puzzle", gamePlatform: ["Web browser", "Android"], applicationCategory: "Game", inLanguage: ["en", "tr"],
      author: { "@type": "Organization", name: "Omsu Labs", url: SITE + "/", email: EMAIL }, offers: { "@type": "Offer", price: "0", priceCurrency: "USD" }, ...(LIVE ? { sameAs: [PLAY_URL] } : {}) })}</script>\n` };
  const shots = [1, 2, 3, 4, 5, 6].map(i => `<button type="button" class="shot" data-big="${up}assets/img/shots/b/${L}-${i}.webp"><img src="${up}assets/img/shots/${L}-${i}.webp" width="460" height="818" loading="lazy" alt="${esc(t.shotsAlt[i - 1])}"></button>`).join("");
  const friends = PETS.map(p => { const n = L === "tr" ? p.tr : p.en, s = L === "tr" ? p.storyTr : p.storyEn;
    return `<li><button type="button" aria-pressed="false" data-name="${esc(n)}" data-story="${esc(s)}"><img src="${up}assets/img/dostlar/${p.i + 1}.webp" width="240" height="250" loading="lazy" alt=""><b>${esc(n)}</b></button></li>`; }).join("");
  return head(L, o) + topbar(L, o) + `
<main id="main">
<section class="hero sky ht"><div class="wrap grid">
<div class="copy">
<div class="gameTitle"><img src="${up}assets/img/homewardtails-icon.webp" width="84" height="84" alt=""><div><strong class="gname">${t.htName}</strong><b>${t.htAlt}</b></div></div>
<h1>${t.htH1}</h1>
<p class="lead">${t.htLead}</p>
<div class="btns"><a class="btn go" href="${play}">${I.play} ${t.playFree}</a>${playBadge(L, up)}</div>
<p class="note">${t.iphoneNote} <a href="#install">${t.howInstall}</a></p>
</div>
${puzzle(L, up)}
</div></section>
${hill("#dff6ea")}
<section id="how"><div class="wrap">
<div class="head"><h2>${t.howH}</h2></div>
<div class="clips" style="margin-top:34px">${t.how.map(([v, h, p], i) => `<div class="clip">${video(up, L, v, p, "sm")}<h3><span class="num">${i + 1}</span>${h}</h3><p>${p}</p></div>`).join("")}</div>
</div></section>
${hill("#ffe3ec", true)}
<section id="friends" class="pinkbg"><div class="wrap">
<div class="head"><h2>${t.friendsH}</h2><p>${t.friendsTip}</p></div>
<ul class="friends">${friends}</ul>
<p class="story" id="story" aria-live="polite"><b>${esc(L === "tr" ? PETS[0].tr : PETS[0].en)}:</b> ${esc(L === "tr" ? PETS[0].storyTr : PETS[0].storyEn)}</p>
</div></section>
${hill("#ffe3ec")}
<section id="seasons"><div class="wrap">
<div class="head"><h2>${t.seasonH}</h2><p>${t.seasonP}</p></div>
<div class="seasons">${t.seasons.map(([k, h, p]) => `<div class="season"><div class="phone sm"><img src="${up}assets/img/mevsim/${L}-${k}.webp" width="520" height="1040" loading="lazy" alt="${esc(h)}"></div><h3>${h}</h3><p>${p}</p></div>`).join("")}</div>
</div></section>
<section id="features" style="padding-top:0"><div class="wrap">
<div class="head"><h2>${t.featH}</h2></div>
<ul class="ticks" style="margin-top:28px">${t.feats.map(f => `<li>${f}</li>`).join("")}</ul>
<div class="head" style="margin-top:64px"><h2>${t.shotsH}</h2></div>
<p class="shotsTip">${t.shotsTip}</p>
<div class="shots">${shots}</div>
<dialog class="lightbox" aria-label="${esc(t.shotsH)}"><img src="" alt=""><button type="button" class="btn lbclose">${t.close}</button></dialog>
</div></section>
<section id="install"><div class="wrap">
<div class="head"><h2>${t.installH}</h2></div>
<div class="two" style="margin-top:28px">
<div class="card"><h3>${t.iosH}</h3><ol class="steps">${t.iosSteps.map(s => `<li>${s}</li>`).join("")}</ol></div>
<div class="card"><h3>${t.andH}</h3><ol class="steps">${t.andSteps.map(s => `<li>${s}</li>`).join("")}</ol></div>
</div>
<p class="center note" style="margin-top:20px">${t.installNote}</p>
</div></section>
<section id="faq" style="padding-top:0"><div class="wrap" style="max-width:820px">
<div class="head"><h2>${t.faqH}</h2></div>
<div style="margin-top:24px">${t.faq.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join("")}</div>
</div></section>
${hill("#dff5e6", true)}
<section id="parents" class="mintbg"><div class="wrap" style="max-width:820px">
<div class="head"><h2>${t.parentsH}</h2></div>
<div class="card" style="margin-top:24px"><ul class="ticks">${t.parentsYes.map(f => `<li>${f}</li>`).join("")}</ul>
<p class="note" style="margin:18px 0 0">${t.parentsP} <a href="${up}homewardtails/${L === "tr" ? "gizlilik" : "privacy"}/">${t.readPrivacy}</a>.</p></div>
</div></section>
${hill("#dff5e6")}
<section id="press"><div class="wrap">
<div class="head"><h2>${t.pressH}</h2></div>
<div class="two" style="margin-top:28px">
<div class="card"><dl class="facts">${t.facts.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join("")}</dl></div>
<div class="card"><ul class="dl">${t.pressDl.map(([h, d]) => `<li><a href="${h}" download>${d}</a></li>`).join("")}</ul><p class="note" style="margin-top:14px">${t.pressUse}</p></div>
</div>
</div></section>
<section class="center" style="padding-top:0"><div class="wrap">
<div class="parade few" style="max-width:360px;margin-bottom:10px">${[7, 11, 15].map(i => `<img src="${up}assets/img/dostlar/${i}.webp" width="240" height="250" loading="lazy" alt="">`).join("")}</div>
<h2>${t.ctaH}</h2><p class="lead">${t.ctaP}</p>
<div class="btns"><a class="btn go" href="${play}">${I.play} ${t.playFree}</a></div>
</div></section>
</main>
` + footer(L, o);
}

// ---------- gizlilik sayfaları: metin aynen kalır, çevresine site görünümü gelir ----------
function policy(L) {
  const rel = L === "tr" ? "homewardtails/gizlilik/index.html" : "homewardtails/privacy/index.html";
  const src = fs.readFileSync(path.join(ROOT, rel), "utf8");
  const m = /<!--politika-->([\s\S]*)<!--\/politika-->/.exec(src) || /<main[^>]*>([\s\S]*)<\/main>/.exec(src);
  if (!m) throw new Error(rel + ": politika metni bulunamadı");
  const title = (/<title>([\s\S]*?)<\/title>/.exec(src) || [, "Homeward Tails – Privacy Policy"])[1];
  const up = "../../", t = T[L];
  const o = { up, game: true, paths: { en: "homewardtails/privacy/", tr: "homewardtails/gizlilik/" }, title: title.replace(/&amp;/g, "&"), og: "homewardtails",
    desc: L === "tr" ? "Pati Yolu (Homeward Tails) gizlilik politikası: hesap yok, yaş bilgisi cihazda kalır, reklam ve uzaktan ayarın işlediği veriler." : "Homeward Tails (Pati Yolu) privacy policy: no account, age stays on the device, what ads and remote settings process.",
    otherHref: up + (L === "tr" ? "homewardtails/privacy/" : "homewardtails/gizlilik/") };
  return head(L, o) + topbar(L, o) + `
<main id="main" class="policy"><div class="wrap">
<p class="back"><a href="${up}homewardtails/${t.dir}">← ${L === "tr" ? "Pati Yolu" : "Homeward Tails"}</a></p>
<!--politika-->${m[1]}<!--/politika-->
</div></main>
` + footer(L, o);
}

// ---------- ön kayıt hediyesi koşulları (Play Console "Şartlar ve Koşullar" adresi; 18 Ara 2026) ----------
// Adresler Play Console'a girilir, taşınmaz: homewardtails/prereg/ (EN) ve homewardtails/on-kayit/ (TR).
const PREREG = {
  en: { title: "Homeward Tails – Pre-registration gift terms", h: "Pre-registration gift terms", desc: "Who gets the Homeward Tails pre-registration gift, what it is and how it arrives.", items: [
    ["Who gets it", "Everyone who taps <b>Pre-register</b> for Homeward Tails on Google Play before the game launches, in a country where pre-registration is open."],
    ["What it is", "One free gift: the <b>Chick in a nest</b> hat (every friend can wear it) and the <b>Chick nest</b> village decoration. They are for decoration only and do not change puzzles, stars or treats."],
    ["How it arrives", "Google Play adds the gift to your Google account when you pre-register. Install and open the game with the same Google account and the gift appears by itself; the game tells you when it arrives. On a new phone or after reinstalling, it comes back with the same account (Settings &gt; Restore purchases)."],
    ["It is free", "You pay nothing. The gift cannot be bought, sold, traded for money or moved to another account. One gift per Google account."],
    ["Privacy", "Google Play delivers the gift; we do not receive your name, email or any other personal data for it. See the <a href=\"../privacy/\">privacy policy</a>."],
    ["Other", "Google Play's own pre-registration terms also apply. If Homeward Tails is ever removed from Google Play, the gift may no longer be available. Questions: <a href=\"mailto:omsulabs@gmail.com\">omsulabs@gmail.com</a>. Last updated: 18 December 2026."]] },
  tr: { title: "Pati Yolu – Ön kayıt hediyesi koşulları", h: "Ön kayıt hediyesi koşulları", desc: "Pati Yolu (Homeward Tails) ön kayıt hediyesini kim alır, nedir, nasıl gelir.", items: [
    ["Kim alır", "Oyun çıkmadan önce Google Play'de Homeward Tails için <b>Ön kayıt</b> düğmesine dokunan herkes (ön kaydın açık olduğu ülkelerde)."],
    ["Hediye ne", "Tek bir ücretsiz hediye: <b>Yuvalı civciv</b> şapkası (bütün dostlar takabilir) ve <b>Civciv yuvası</b> köy süsü. Yalnız süstür; bulmacaları, yıldızları ya da ödülleri değiştirmez."],
    ["Nasıl gelir", "Ön kayıt yaptığında Google Play hediyeyi Google hesabına ekler. Oyunu aynı Google hesabıyla yükleyip açınca hediye kendiliğinden gelir; oyun geldiğini haber verir. Yeni telefonda ya da yeniden yüklemede aynı hesapla geri gelir (Ayarlar &gt; Satın alımı geri yükle)."],
    ["Ücretsizdir", "Hiçbir ödeme yoktur. Hediye satın alınamaz, satılamaz, paraya çevrilemez, başka hesaba aktarılamaz. Her Google hesabına bir hediye."],
    ["Gizlilik", "Hediyeyi Google Play verir; bunun için adın, e-postan ya da başka bir kişisel bilgin bize gelmez. Bkz. <a href=\"../gizlilik/\">gizlilik politikası</a>."],
    ["Diğer", "Google Play'in kendi ön kayıt koşulları da geçerlidir. Homeward Tails bir gün Google Play'den kalkarsa hediye kullanılamayabilir. Sorular: <a href=\"mailto:omsulabs@gmail.com\">omsulabs@gmail.com</a>. Son güncelleme: 18 Aralık 2026."]] } };
function prereg(L) {
  const P = PREREG[L], up = "../../", t = T[L];
  const o = { up, game: true, paths: { en: "homewardtails/prereg/", tr: "homewardtails/on-kayit/" }, title: P.title, og: "homewardtails", desc: P.desc,
    otherHref: up + (L === "tr" ? "homewardtails/prereg/" : "homewardtails/on-kayit/") };
  return head(L, o) + topbar(L, o) + `
<main id="main" class="policy"><div class="wrap">
<p class="back"><a href="${up}homewardtails/${t.dir}">← ${L === "tr" ? "Pati Yolu" : "Homeward Tails"}</a></p>
<h1>${P.h}</h1>
${P.items.map(([h, p]) => `<h2>${h}</h2>\n<p>${p}</p>`).join("\n")}
</div></main>
` + footer(L, o);
}

function notFound() {
  const t = T.en, o = { up: "/", paths: { en: "", tr: "tr/" }, title: t.nf.title, desc: t.studioDesc, og: "studio", otherHref: "/tr/" };
  return head("en", o).replace(/<link rel="(canonical|alternate)"[^>]*>\n/g, "") + topbar("en", o) + `
<main id="main"><section class="sky center" style="min-height:60vh"><div class="wrap">
<div class="parade few" style="max-width:200px"><img src="/assets/img/dostlar/5.webp" width="240" height="250" alt=""></div>
<h1>${t.nf.h}</h1><p class="lead">${t.nf.p} <span lang="tr">(${T.tr.nf.h})</span></p>
<div class="btns"><a class="btn go" href="/">${t.nf.home}</a><a class="btn" href="/tr/" lang="tr">${T.tr.nf.home}</a></div>
</div></section></main>
` + footer("en", o);
}

// ---------- yaz ----------
const W = (p, s) => { const f = path.join(ROOT, p); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, s); console.log("yazıldı", p); };
W("index.html", studio("en")); W("tr/index.html", studio("tr"));
W("homewardtails/index.html", game("en")); W("homewardtails/tr/index.html", game("tr"));
W("404.html", notFound());
W("homewardtails/privacy/index.html", policy("en")); W("homewardtails/gizlilik/index.html", policy("tr"));
W("homewardtails/prereg/index.html", prereg("en")); W("homewardtails/on-kayit/index.html", prereg("tr"));
const urls = ["", "tr/", "homewardtails/", "homewardtails/tr/", "homewardtails/play/", "homewardtails/privacy/", "homewardtails/gizlilik/", "homewardtails/prereg/", "homewardtails/on-kayit/"];
W("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `<url><loc>${SITE}/${u}</loc></url>`).join("\n")}\n</urlset>\n`);
W("robots.txt", `User-agent: *\nAllow: /\nDisallow: /v/\nSitemap: ${SITE}/sitemap.xml\n`);
