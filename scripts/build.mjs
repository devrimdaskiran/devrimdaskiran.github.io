// Site üretici: src/data/profile.js içindeki bilgilerden statik HTML sayfaları oluşturur.
// Çalıştırma: npm run build   →   çıktı: dist/
// Harici bağımlılık kullanmaz (yalnızca Node.js).

import { promises as fs, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { icons, categoryIcon } from "./icons.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DIST = path.join(ROOT, "dist");
const data = await import(pathToFileURL(path.join(ROOT, "src/data/profile.js")).href + `?t=${Date.now()}`);
const { site, profile, contact, education, skills, projects, projectCategories, games = [], apps = [] } = data;
const experience = data.experience || [];
const certificates = data.certificates || [];

const YEAR = new Date().getFullYear();
const TODAY = new Date().toISOString().slice(0, 10);
const SITE_URL = site.url.endsWith("/") ? site.url : site.url + "/";

// ---------- yardımcılar ----------
const esc = (s = "") =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
const abs = (p = "") => SITE_URL + p.replace(/^\//, "");
const has = (v) => (Array.isArray(v) ? v.length > 0 : Boolean(v && String(v).trim()));
const catName = (id) => projectCategories.find((c) => c.id === id)?.name ?? id;
const levelClass = (lvl) =>
  ({ "İleri düzey": "lvl-4", "Orta düzey": "lvl-3", İyi: "lvl-3", "Temel düzey": "lvl-2", Geliştiriyorum: "lvl-1" })[lvl] || "";

function validate() {
  const errors = [];
  const slugs = new Set();
  for (const p of projects) {
    if (!/^[a-z0-9-]+$/.test(p.slug || "")) errors.push(`Proje "${p.title}": slug yalnızca küçük harf, rakam ve tire içermeli.`);
    if (slugs.has(p.slug)) errors.push(`Proje slug tekrar ediyor: ${p.slug}`);
    slugs.add(p.slug);
    if (!projectCategories.some((c) => c.id === p.category)) errors.push(`Proje "${p.title}": bilinmeyen kategori "${p.category}".`);
  }
  if (!/^https?:\/\//.test(SITE_URL)) errors.push("site.url http(s):// ile başlamalı.");
  const banned = /mühendis/i;
  const text = JSON.stringify({ profile, education, skills, projects });
  if (banned.test(text)) errors.push('Veri dosyasında "mühendis" ifadesi bulundu. Unvanlar Tekniker/Teknisyen olmalı.');
  if (errors.length) {
    console.error("\n✖ Veri dosyasında hata var (src/data/profile.js):\n  - " + errors.join("\n  - ") + "\n");
    process.exit(1);
  }
}

const socialLinks = () =>
  [
    { key: "github", label: "GitHub", url: contact.github },
    { key: "linkedin", label: "LinkedIn", url: contact.linkedin },
    { key: "instagram", label: "Instagram", url: contact.instagram },
    { key: "x", label: "X (Twitter)", url: contact.x },
  ].filter((l) => has(l.url));

// Proje görseli yoksa kategoriye uygun bir SVG çizimi üretir (fotoğraf taklidi değildir)
function projectArt(p, cls = "card-media") {
  if (has(p.image)) {
    return `<img class="${cls}" src="{{base}}${esc(p.image)}" alt="${esc(p.imageAlt || p.title + " proje görseli")}" loading="lazy" decoding="async" width="800" height="450">`;
  }
  if (has(p.video?.youtube)) {
    // Proje fotoğrafı yoksa YouTube videosunun kapak karesi kullanılır
    return `<div class="${cls} video-thumb"><img src="https://i.ytimg.com/vi/${esc(p.video.youtube)}/hqdefault.jpg" alt="${esc(p.title)} videosundan bir kare" loading="lazy" decoding="async" width="480" height="360"><span class="play" aria-hidden="true"></span></div>`;
  }
  const ic = icons[categoryIcon[p.category] || "code"];
  return `<div class="${cls} art art-${esc(p.category)}" role="img" aria-label="${esc(p.title)} için temsili görsel (proje fotoğrafı henüz eklenmedi)"><span class="art-icon">${ic}</span></div>`;
}

// YouTube videosu (gizlilik dostu youtube-nocookie alan adıyla)
function videoEmbed(p) {
  const v = p.video;
  if (!has(v?.youtube)) return "";
  return `<figure class="video">
      <div class="video-frame"><iframe src="https://www.youtube-nocookie.com/embed/${esc(v.youtube)}" title="${esc(v.title || p.title)}" loading="lazy" allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe></div>
      ${has(v.caption) ? `<figcaption>${esc(v.caption)} <a href="https://www.youtube.com/watch?v=${esc(v.youtube)}" target="_blank" rel="noopener">YouTube'da izle</a></figcaption>` : ""}
    </figure>`;
}

// Sitede barındırılan kısa video (yalnızca oynatılınca indirilir)
function videoFileBlock(p, base) {
  const v = p.videoFile;
  if (!has(v?.src)) return "";
  return `<h2 class="sub-title">Video</h2>
    <figure class="video-file"><video controls muted playsinline preload="none" poster="${base}${esc(v.poster)}" aria-label="${esc(p.title)} videosu"><source src="${base}${esc(v.src)}" type="video/mp4"></video>${has(v.caption) ? `<figcaption>${esc(v.caption)}</figcaption>` : ""}</figure>`;
}

// Karşılaşılan sorunlar ve çözümler
function challengesBlock(p) {
  if (!has(p.challenges)) return "";
  return `<h2 class="sub-title">Karşılaştığımız sorunlar ve çözümler</h2>
    <ol class="challenges">${p.challenges
      .map((c) => `<li class="card"><p><span class="ch-label ch-bad">Sorun</span>${esc(c.problem)}</p><p><span class="ch-label ch-ok">Çözüm</span>${esc(c.solution)}</p></li>`)
      .join("")}</ol>`;
}

// Önceki / sonraki proje
function projectNav(p, base) {
  const i = projects.indexOf(p);
  const n = projects.length;
  const link = (q, label, cls) => `<a class="pn ${cls}" style="${worldVars(q.world || { bg: "#c9cfcd", fg: "#14181a" })}" href="${base}projeler/${esc(q.slug)}/"><span>${label}</span><strong>${esc(q.world?.name || q.title)}</strong></a>`;
  return `<nav class="project-nav" aria-label="Diğer projeler">${link(projects[(i - 1 + n) % n], "Önceki proje", "prev")}${link(projects[(i + 1) % n], "Sonraki proje", "next")}</nav>`;
}

// Paylaşım görseli: public/images/og/<slug>.jpg varsa o, yoksa sitenin genel görseli
const ogFor = (p) => {
  const rel = `images/og/${p.slug}.jpg`;
  return existsSync(path.join(ROOT, "public", rel)) ? { ogImage: rel, ogAlt: p.title } : {};
};

// Fotoğraf galerisi: küçük görsele tıklanınca büyük hali sayfada açılır (JS kapalıysa yeni sekmede)
function galleryBlock(p, base) {
  if (!has(p.gallery)) return "";
  return `<h2 class="sub-title">${p.galleryTitle || "Fotoğraflar"}</h2>
    <ul class="gallery" data-gallery>${p.gallery
      .map(
        (g) => `<li><figure><a href="${base}${esc(g.src)}" target="_blank" rel="noopener"><img src="${base}${esc(g.thumb || g.src)}" alt="${esc(g.alt)}" loading="lazy" decoding="async" width="600" height="450"></a>${has(g.caption) ? `<figcaption>${esc(g.caption)}</figcaption>` : ""}</figure></li>`
      )
      .join("")}</ul>`;
}

// ---------- ortak şablon ----------
function layout({ pagePath, title, description, body, base, type = "website", jsonld = [], bodyClass = "", noindex = false, ogImage = "images/og-image.jpg", ogAlt = "", themeColor = "#ffffff", toys = false }) {
  const url = abs(pagePath);
  const ld = jsonld.map((o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, "\\u003c")}</script>`).join("\n");
  const html = `<!doctype html>
<html lang="${site.language}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="author" content="${esc(profile.name)}">
<meta name="robots" content="${noindex ? "noindex, follow" : "index, follow, max-image-preview:large"}">
${noindex ? "" : `<link rel="canonical" href="${url}">`}
${has(site.googleSiteVerification) ? `<meta name="google-site-verification" content="${esc(site.googleSiteVerification)}">` : "<!-- Google Search Console doğrulama kodu: src/data/profile.js → site.googleSiteVerification -->"}
<meta name="theme-color" content="${themeColor}">
<meta name="color-scheme" content="light">
<meta property="og:type" content="${type}">
<meta property="og:site_name" content="${esc(profile.name)}">
<meta property="og:locale" content="${site.locale}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${abs(ogImage)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(ogAlt || `${profile.name} — ${profile.title}`)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="${abs(ogImage)}">
<link rel="icon" href="${base}favicon.svg" type="image/svg+xml">
<link rel="icon" href="${base}favicon-32.png" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="${base}apple-touch-icon.png">
<link rel="manifest" href="${base}site.webmanifest">
<link rel="preload" href="${base}assets/fonts/archivo-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${base}assets/fonts/archivo-tr.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${base}assets/css/style.css">
${ld}
<script>document.documentElement.classList.add('js')</script>
</head>
<body class="${bodyClass}">
<a class="skip-link" href="#icerik">İçeriğe geç</a>
${header(base)}
<main id="icerik" tabindex="-1">
${body}
</main>
${footer(base)}
<script src="${base}assets/js/main.js" defer></script>${toys ? `
<script src="${base}assets/js/toys.js" defer></script>` : ""}
${counter()}
</body>
</html>
`;
  return html.replaceAll("{{base}}", base);
}

const NAV = [
  ["#projeler", "Projeler"],
  ["#oyunlar", "Oyunlar"],
  ["#hakkimda", "Hakkımda"],
  ["belgeler/", "Belgeler"],
  ["cv/", "CV"],
  ["#iletisim", "İletişim"],
];

function header(base) {
  const links = NAV.map(([href, label]) => {
    const h = href.startsWith("#") ? `${base || "./"}${href}` : base + href;
    return `<li><a href="${h}">${label}</a></li>`;
  }).join("");
  return `<header class="site-header">
  <nav class="nav container" aria-label="Ana menü">
    <a class="brand" href="${base || "./"}#anasayfa" aria-label="${esc(profile.name)}, ana sayfa">${esc(profile.name)}</a>
    <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="menu" aria-label="Menüyü aç">${icons.menu}${icons.close}</button>
    <ul class="nav-links" id="menu">${links}</ul>
  </nav>
</header>`;
}

function footer(base) {
  const social = socialLinks()
    .map((l) => `<a href="${esc(l.url)}" rel="me noopener" target="_blank" aria-label="${l.label}">${icons[l.key]}</a>`)
    .join("");
  return `<footer class="site-footer">
  <div class="container footer-inner">
    <p>© ${YEAR} ${esc(profile.name)}.</p>
    <div class="footer-social">${has(contact.email) ? `<a href="mailto:${esc(contact.email)}" aria-label="E-posta">${icons.mail}</a>` : ""}${social}</div>
  </div>
</footer>`;
}

// ---------- JSON-LD ----------
function personLd() {
  const alumni = education
    .filter((e) => has(e.school) && e.status === "Mezun")
    .map((e) => ({ "@type": /lise/i.test(e.school) ? "HighSchool" : "CollegeOrUniversity", name: e.school + (has(e.unit) ? " " + e.unit : "") }));
  const o = {
    "@context": "https://schema.org",
    "@type": "Person",
    "@id": SITE_URL + "#person",
    name: profile.name,
    alternateName: ["Devrim Daskiran", "DEVRİM DAŞKIRAN"],
    givenName: "Devrim",
    familyName: "Daşkıran",
    url: SITE_URL,
    mainEntityOfPage: SITE_URL,
    image: abs(profile.photo.jpg),
    jobTitle: profile.title,
    description: profile.intro,
    nationality: { "@type": "Country", name: "Türkiye" },
    address: { "@type": "PostalAddress", addressLocality: profile.location.split(",")[0], addressCountry: "TR" },
    knowsAbout: profile.interests,
    alumniOf: alumni,
    hasCredential: education
      .filter((e) => has(e.degree))
      .map((e) => ({ "@type": "EducationalOccupationalCredential", credentialCategory: "Önlisans", name: e.degree })),
    sameAs: socialLinks().map((l) => l.url),
  };
  if (has(contact.email)) o.email = "mailto:" + contact.email;
  if (profile.private.showBirthDate && has(profile.private.birthDate)) o.birthDate = profile.private.birthDate;
  return o;
}
const profilePageLd = () => {
  const { "@context": _c, ...person } = personLd();
  return { "@context": "https://schema.org", "@type": "ProfilePage", url: SITE_URL, inLanguage: "tr-TR", dateModified: new Date().toISOString(), mainEntity: person };
};
const websiteLd = () => ({
  "@context": "https://schema.org",
  "@type": "WebSite",
  "@id": SITE_URL + "#website",
  url: SITE_URL,
  name: profile.name,
  inLanguage: "tr-TR",
  author: { "@id": SITE_URL + "#person" },
});
const breadcrumbLd = (items) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: items.map(([name, url], i) => ({ "@type": "ListItem", position: i + 1, name, item: url })),
});

// ---------- bölümler ----------
const btn = (href, label, icon, cls = "btn", extra = "") =>
  `<a class="${cls}" href="${href}"${extra}>${icon ? icons[icon] : ""}<span>${label}</span></a>`;

function heroSection() {
  const [first, ...rest] = profile.name.split(" ");
  return `<section class="hero" id="anasayfa" data-toy="lidar" aria-labelledby="hero-title">
  <canvas aria-hidden="true"></canvas>
  <div class="container hero-in">
    <h1 id="hero-title"><span>${esc(first)}</span> <span>${esc(rest.join(" "))}</span></h1>
    <div class="hero-card" data-wall>
      <p class="hero-lead">${esc(profile.hello)}</p>
      <div class="actions">
        ${btn("#projeler", "Makinelere bak", "", "btn")}
        ${btn(esc(profile.cvPdf), "CV indir", "", "text-link", ` download="Devrim-Daskiran-CV.pdf"`)}
      </div>
      <p class="hero-note">Robotu sen sür: <span class="mouse">imleci gezdir</span><span class="finger">ekrana dokun</span>, LiDAR adımı haritalasın. Haritanın %<span data-mapped>0</span>’i çıktı. <button type="button" class="text-link" data-rescan>Haritayı sil</button></p>
    </div>
  </div>
</section>`;
}

// ---------- proje sahneleri ----------
const worldVars = (w) => `--bg:${esc(w.bg)};--fg:${esc(w.fg)}`;
function band(p, base = "", page = false) {
  const w = p.world;
  const H = page ? "h1" : "h3";
  const url = `${base}projeler/${esc(p.slug)}/`;
  const layoutName = w.layout || "photo";
  const canvas = w.toy ? `<canvas role="img" aria-label="${esc(w.name)} simülasyonu"></canvas>` : "";
  const media = w.toy
    ? `<div class="band-toy">${canvas}</div>`
    : has(p.image)
      ? `<div class="band-photo"><img src="${base}${esc(p.image)}" alt="${esc(p.imageAlt || p.title)}" width="1200" height="675" ${page ? "" : 'loading="lazy" '}decoding="async"></div>`
      : "";
  const crumb = page ? `<nav class="breadcrumb" aria-label="Sayfa yolu"><a href="${base}">Ana sayfa</a><span aria-hidden="true">/</span><a href="${base}#projeler">Projeler</a></nav>` : "";
  const links = page
    ? has(p.github) ? `<p class="band-links">${btn(esc(p.github), "GitHub deposu", "", "btn", ' target="_blank" rel="noopener"')}</p>` : ""
    : `<p class="band-links">${btn(url, "Nasıl yapıldı?", "", "btn", ` aria-label="${esc(w.name)}: nasıl yapıldı?"`)}${has(p.github) ? `<a class="text-link" href="${esc(p.github)}" target="_blank" rel="noopener">GitHub deposu</a>` : ""}</p>`;
  return `<section class="band band-${layoutName}${w.layout ? "" : " band-bot"}${page ? " band-page" : ""}" style="${worldVars(w)}"${w.toy ? ` data-toy="${esc(w.toy)}"` : ""}>
  ${layoutName === "full" ? canvas : ""}
  <div class="container band-in">
    <div class="band-text">
      ${crumb}
      ${page ? `<h1>${esc(p.title)}</h1>` : `<p class="band-name">${esc(w.name)}</p><${H}>${esc(w.line)}</${H}>`}
      <p class="band-body">${esc(page ? p.summary : w.text || p.summary)}</p>
      ${w.toy ? '<div class="toy-ui"></div>' : ""}
      ${!page && has(w.war) ? `<p class="war">${esc(w.war)}</p>` : ""}
      ${links}
    </div>
    ${layoutName === "full" ? "" : media}
  </div>
</section>`;
}

// Ana sayfadaki sıra
const BAND_ORDER = ["ros-robot-supurge", "robotik-kopek", "akilli-cop-konteyneri", "akilli-sera-ros2", "dert-yenilenebilir-enerji", "akilli-gunes-takip-paneli", "damla-damla-gol-olur", "lumivane", "kac-kaydirdin"];
function projectsSection() {
  const banded = projects.filter((p) => p.world?.layout).sort((a, b) => ((BAND_ORDER.indexOf(a.slug) + 99) % 99) - ((BAND_ORDER.indexOf(b.slug) + 99) % 99));
  const rows = projects.filter((p) => !p.world?.layout);
  return `<div id="projeler">
  <div class="container intro"><h2>Yaptığım makineler</h2>
  <p>Hepsinin gerçeği var; bir kısmını tek başıma, bir kısmını ekip arkadaşlarımla yaptım. Buradakiler oynayabileceğin küçük simülasyonları.</p></div>
  ${banded.map((p) => band(p)).join("\n")}
</div>
${appsSection()}
<section class="container rows-wrap" aria-labelledby="bot-title"><h2 id="bot-title">Bir de ben uyurken çalışanlar</h2>
  <ul class="rows">${rows
    .map((p) => `<li><a href="projeler/${esc(p.slug)}/"><strong>${esc(p.world?.name || p.title)}</strong><span>${esc(p.world?.line || p.summary)}</span><small>${esc(p.technologies.slice(0, 3).join(", "))}</small></a></li>`)
    .join("")}</ul>
</section>`;
}

function appsSection() {
  if (!apps.length) return "";
  return `<section class="apps" id="uygulamalar" aria-labelledby="apps-title"><div class="container">
  <h2 id="apps-title">Yakında Play Store’da</h2>
  <p class="apps-lead">Bu ${["", "uygulama", "iki uygulama", "üç uygulama", "dört uygulama"][apps.length] || "uygulamalar"} son hazırlıklarında. Çıkınca indirme bağlantıları burada olacak.</p>
  <ul>${apps
    .map((a) => {
      const pic = has(a.icon)
        ? `<img src="${esc(a.icon)}" alt="" width="112" height="112" loading="lazy" decoding="async">`
        : `<span class="app-blank" aria-hidden="true"></span>`;
      const more = has(a.play) ? btn(esc(a.play), "Play Store’dan indir", "", "btn", ' target="_blank" rel="noopener"') : has(a.slug) ? `<a class="text-link" href="projeler/${esc(a.slug)}/">${esc(a.more || "Nasıl bir oyun?")}</a>` : "";
      return `<li>${pic}<div><h3>${esc(a.name)}</h3><p>${esc(a.text)}</p>${more}</div></li>`;
    })
    .join("")}</ul>
</div></section>`;
}

// Ziyaret sayacı: kod boşsa hiçbir şey eklenmez
const counter = () =>
  has(site.goatcounter) ? `<script data-goatcounter="https://${esc(site.goatcounter)}.goatcounter.com/count" async src="https://gc.zgo.at/count.js"></script>` : "";

function gamesSection() {
  return `<section class="games" id="oyunlar" aria-labelledby="oyunlar-title">
  <div class="container"><h2 id="oyunlar-title">Oyunlar</h2>
  ${games.map((g) => {
    const u = `oyunlar/${esc(g.slug)}/`;
    return `<article class="game"><a class="game-pic" href="${u}" tabindex="-1" aria-hidden="true"><img src="${u}kapak.webp" srcset="${u}kapak-800.webp 800w, ${u}kapak.webp 1600w" sizes="(max-width: 860px) 100vw, 720px" alt="${esc(g.alt)}" width="1600" height="900" loading="lazy" decoding="async"></a>
    <div><h3>${esc(g.name)}</h3><p>${esc(g.text)}</p><p>${esc(g.note)}</p><p class="band-links">${btn(u, "Oyunu aç", "", "btn")}</p></div></article>`;
  }).join("")}
  </div>
</section>`;
}

function meSection() {
  const ph = profile.photo;
  return `<section class="me" id="hakkimda" aria-labelledby="hakkimda-title">
  <div class="container me-in">
    <picture><source type="image/webp" srcset="${esc(ph.small)} 320w, ${esc(ph.webp)} 640w" sizes="(max-width: 700px) 60vw, 380px"><img src="${esc(ph.jpg)}" alt="${esc(ph.alt)}" width="640" height="640" loading="lazy" decoding="async"></picture>
    <div><h2 id="hakkimda-title">Ben Devrim.</h2>
      ${profile.me.map((t) => `<p>${esc(t)}</p>`).join("")}
      <p class="band-links">${btn(esc(profile.cvPdf), "CV indir", "", "btn", ` download="Devrim-Daskiran-CV.pdf"`)}<a class="text-link" href="belgeler/">Eğitim, staj ve ${certificates.filter((c) => !has(c.status)).length} belge</a></p>
    </div>
  </div>
</section>`;
}

function aboutSection() {
  return `<section class="section" aria-labelledby="ozet-title">
  <div class="container">
    <h1 id="ozet-title">Eğitim, yetenekler ve belgeler</h1>
    <div class="about-text">${profile.about.map((p) => `<p>${esc(p)}</p>`).join("")}</div>
    <p class="band-links">${btn("../" + esc(profile.cvPdf), "CV indir (PDF)", "", "btn", ` download="Devrim-Daskiran-CV.pdf"`)}<a class="text-link" href="../cv/">CV’yi sayfada oku</a></p>
  </div>
</section>`;
}

function educationSection() {
  const items = education
    .map((e) => {
      const dates = [e.start, e.end || (has(e.start) && e.status === "Devam ediyor" ? "devam ediyor" : "")].filter(has).join(" – ");
      const meta = [
        has(e.type) ? `<span>${esc(e.type)}</span>` : "",
        has(dates) ? `<span>${esc(dates)}</span>` : "",
      ].join("");
      return `<li class="tl-item">
      <span class="tl-dot" aria-hidden="true">${icons.school}</span>
      <article class="card tl-card">
        <div class="tl-top">
          <h3>${esc(e.program)}</h3>
          ${has(e.status) ? `<span class="badge">${esc(e.status)}</span>` : ""}
        </div>
        <p class="tl-school">${esc(e.school)}${has(e.unit) ? ` · ${esc(e.unit)}` : ""}</p>
        <p class="tl-meta">${meta}</p>
        ${has(e.degree) ? `<p class="tl-degree">Mesleki unvan: <strong>${esc(e.degree)}</strong>${has(e.gpa) ? ` · Not ortalaması: <strong>${esc(e.gpa)}</strong>` : ""}</p>` : ""}
        ${has(e.description) ? `<p>${esc(e.description)}</p>` : ""}
      </article>
    </li>`;
    })
    .join("");
  return `<section class="section section-alt" id="egitim" aria-labelledby="egitim-title">
  <div class="container">
    <div class="section-head"><h2 id="egitim-title">Eğitim ve deneyim</h2></div>
    <ol class="timeline">${items}</ol>
    ${experienceBlock()}
    ${certificatesBlock()}
  </div>
</section>`;
}

function experienceBlock() {
  if (!experience.length) return "";
  const items = experience
    .map(
      (x) => `<li class="tl-item">
      <span class="tl-dot" aria-hidden="true">${icons.gear}</span>
      <article class="card tl-card">
        <div class="tl-top"><h4>${esc(x.role)}</h4>${has(x.start) ? `<span class="badge">${esc([x.start, x.end].filter(has).join(" – "))}</span>` : ""}</div>
        <p class="tl-school">${esc(x.company)}${has(x.location) ? ` · ${esc(x.location)}` : ""}</p>
        ${has(x.description) ? `<p>${esc(x.description)}</p>` : ""}
      </article>
    </li>`
    )
    .join("");
  return `<h3 class="sub-title sub-title-lg" id="deneyim">Staj deneyimi</h3><ol class="timeline">${items}</ol>`;
}

function certificatesBlock() {
  if (!certificates.length) return "";
  const groupOf = (c) => (has(c.status) ? "Devam edenler" : /MEB|Halk Eğitim/i.test(c.issuer || "") ? "MEB · e-Yaygın" : c.issuer || "Diğer");
  const groups = [];
  for (const c of certificates) {
    const g = groupOf(c);
    let grp = groups.find((x) => x.name === g);
    if (!grp) groups.push((grp = { name: g, items: [] }));
    grp.items.push(c);
  }
  const card = (c) =>
    `<li class="card cert"><span class="skill-icon">${icons.file}</span><span><strong>${esc(c.name)}</strong>${
      [c.status ? c.issuer : c.org, c.year].filter(has).length ? `<span>${esc([c.status ? c.issuer : c.org, c.year].filter(has).join(" · "))}</span>` : ""
    }${has(c.status) ? `<span class="level lvl-1">${esc(c.status)}</span>` : ""}</span></li>`;
  const done = certificates.filter((c) => !has(c.status)).length;
  return `<h3 class="sub-title sub-title-lg" id="sertifikalar">Kurslar ve sertifikalar <span class="cert-count">(${done})</span></h3>
  ${groups
    .map((g) => {
      // Her grupta ilk 6 belge kart olarak, kalanı açılır listede görünür
      const sorted = [...g.items.filter((c) => c.cv !== false), ...g.items.filter((c) => c.cv === false)];
      const main = sorted.slice(0, 6);
      const rest = sorted.slice(6);
      const more = rest.length
        ? `<details class="cert-more"><summary>+${rest.length} diğer sertifika</summary><ul class="cert-mini">${rest
            .map((c) => `<li>${esc(c.name)}${has(c.year) ? ` <span>${esc(c.year)}</span>` : ""}</li>`)
            .join("")}</ul></details>`
        : "";
      return `<h4 class="cert-group">${esc(g.name)} <span class="cert-count">${g.items.length}</span></h4><ul class="cert-grid">${main.map(card).join("")}</ul>${more}`;
    })
    .join("")}`;
}

function skillsSection() {
  const cards = skills
    .map(
      (s) => `<article class="card skill-card">
      <div class="skill-head"><span class="skill-icon">${icons[s.icon] || icons.code}</span><h3>${esc(s.category)}</h3></div>
      <ul class="skill-list">${s.items
        .map((i) => `<li><span>${esc(i.name)}</span>${has(i.level) ? `<span class="level ${levelClass(i.level)}">${esc(i.level)}</span>` : ""}</li>`)
        .join("")}</ul>
    </article>`
    )
    .join("");
  return `<section class="section" id="yetenekler" aria-labelledby="yetenekler-title">
  <div class="container">
    <div class="section-head"><h2 id="yetenekler-title">Teknik beceriler</h2>
    <p class="section-note">Yüzde uydurmadım; yanında yazan seviyeler kendi değerlendirmem.</p></div>
    <div class="skills-grid">${cards}</div>
  </div>
</section>`;
}

function contactSection() {
  const items = [
    has(contact.email) && { key: "mail", label: "E-posta", value: contact.email, url: "mailto:" + contact.email },
    has(contact.github) && { key: "github", label: "GitHub", value: contact.github.replace(/^https?:\/\/(www\.)?/, ""), url: contact.github },
    has(contact.linkedin) && { key: "linkedin", label: "LinkedIn", value: "LinkedIn profilim", url: contact.linkedin },
    { key: "file", label: "CV", value: "PDF olarak indir", url: profile.cvPdf, download: true },
  ].filter(Boolean);
  const list = items
    .map(
      (i) =>
        `<li><a class="contact-item" href="${esc(i.url)}"${i.download ? ' download="Devrim-Daskiran-CV.pdf"' : i.url.startsWith("http") ? ' target="_blank" rel="me noopener"' : ""}>
        <span class="skill-icon">${icons[i.key]}</span><span><strong>${i.label}</strong><span>${esc(i.value)}</span></span></a></li>`
    )
    .join("");
  const other = socialLinks().filter((l) => !["github", "linkedin"].includes(l.key));
  const formNote = has(contact.formEndpoint)
    ? "Mesajın doğrudan bana gelir."
    : "Gönder'e bastığınızda mesajınız, cihazınızdaki e-posta uygulamasında hazır bir e-posta olarak açılır.";
  return `<section class="section section-alt" id="iletisim" aria-labelledby="iletisim-title">
  <div class="container">
    <div class="section-head"><h2 id="iletisim-title">Bir şey mi yapacağız?</h2>
    <p class="section-note">İş, proje ya da sadece “bu nasıl çalışıyor?” sorusu için yaz.</p></div>
    <div class="contact-grid">
      <div>
        <ul class="contact-list">${list}</ul>
        ${other.length ? `<div class="social-row">${other.map((l) => `<a class="btn btn-ghost btn-sm" href="${esc(l.url)}" target="_blank" rel="me noopener">${icons[l.key]}<span>${l.label}</span></a>`).join("")}</div>` : ""}
      </div>
      <form class="card contact-form" id="contact-form" ${has(contact.formEndpoint) ? `action="${esc(contact.formEndpoint)}" method="POST" data-mode="endpoint"` : `action="mailto:${esc(contact.email)}" method="post" enctype="text/plain" data-mode="mailto"`} data-email="${esc(contact.email)}" novalidate>
        ${has(contact.formAccessKey) ? `<input type="hidden" name="access_key" value="${esc(contact.formAccessKey)}">` : ""}
        <input type="hidden" name="subject" value="Web sitesi üzerinden yeni mesaj">
        <input type="hidden" name="from_name" value="devrimdaskiran.github.io">
        <div class="hp" aria-hidden="true"><label for="f-honey">Bu alanı boş bırakın</label><input id="f-honey" type="checkbox" name="botcheck" tabindex="-1" autocomplete="off"></div>
        <div class="field"><label for="f-name">Adın</label><input id="f-name" name="name" type="text" autocomplete="name" required></div>
        <div class="field"><label for="f-email">E-posta adresin</label><input id="f-email" name="email" type="email" autocomplete="email" required></div>
        <div class="field"><label for="f-msg">Mesajın</label><textarea id="f-msg" name="message" rows="5" required></textarea></div>
        <button class="btn btn-primary" type="submit">${icons.mail}<span>Gönder</span></button>
        <p class="form-note">${formNote}</p>
        <p class="form-status" role="status" aria-live="polite"></p>
      </form>
    </div>
  </div>
</section>`;
}

// ---------- sayfalar ----------
function homePage() {
  const body = [heroSection(), projectsSection(), gamesSection(), meSection(), contactSection()].join("\n");
  return layout({
    pagePath: "",
    base: "",
    title: `${profile.name} | ${profile.title}: robotlar, devreler, oyunlar`,
    description: `${profile.name} — ${profile.title}. Robot köpek, akıllı sera, SLAM robotu ve daha fazlası: projelerini tarayıcıda oynanabilir simülasyonlarla anlatan kişisel sitesi, CV’si ve iletişim bilgileri.`,
    body,
    type: "profile",
    jsonld: [profilePageLd(), websiteLd()],
    bodyClass: "home",
    themeColor: "#c9cfcd",
    toys: true,
  });
}

function projectPage(p) {
  const base = "../../";
  const body = `<article class="project-page">
  ${band(p, base, true)}
  <div class="container narrow page-body">
    ${p.world?.toy ? '<p class="sim-note">Yukarıdaki sahne tarayıcıda çalışan bir simülasyon; gerçek proje aşağıda.</p>' : ""}
    ${has(p.image) && p.world?.toy ? projectArt(p, "project-hero-media") : ""}
    ${has(p.video?.youtube) ? videoEmbed(p) : ""}
    ${has(p.context) || has(p.status) ? `<p class="page-meta">${esc([p.context, p.status].filter(has).join(", "))}</p>` : ""}
    <div class="prose">${(p.details || []).map((d) => `<p>${esc(d)}</p>`).join("")}</div>
    ${videoFileBlock(p, base)}
    ${galleryBlock(p, base)}
    ${challengesBlock(p)}
    ${has(p.highlights) ? `<h2 class="sub-title">Öne çıkan özellikler</h2><ul class="tags">${p.highlights.map((h) => `<li>${esc(h)}</li>`).join("")}</ul>` : ""}
    ${has(p.technologies) ? `<h2 class="sub-title">Kullanılan teknolojiler</h2><ul class="tech">${p.technologies.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>` : ""}
    ${has(p.demo) ? `<div class="actions">${btn(esc(p.demo), "Canlı demo", "", "btn", ' target="_blank" rel="noopener"')}</div>` : ""}
    ${projectNav(p, base)}
  </div>
</article>`;
  const url = abs(`projeler/${p.slug}/`);
  return layout({
    pagePath: `projeler/${p.slug}/`,
    base,
    title: `${p.title} | ${profile.name} Portfolyo`,
    description: `${p.summary} — ${profile.name} tarafından geliştirilen ${catName(p.category).toLowerCase()} projesi.`,
    body,
    type: "article",
    ...ogFor(p),
    themeColor: p.world?.bg,
    toys: Boolean(p.world?.toy),
    jsonld: [
      {
        "@context": "https://schema.org",
        "@type": "CreativeWork",
        name: p.title,
        description: p.summary,
        url,
        inLanguage: "tr-TR",
        keywords: p.technologies.join(", "),
        ...(has(p.image) ? { image: abs(p.image) } : {}),
        ...(has(p.github) ? { sameAs: p.github } : {}),
        creativeWorkStatus: p.status || undefined,
        author: { "@type": "Person", name: profile.name, url: SITE_URL },
      },
      breadcrumbLd([["Ana Sayfa", SITE_URL], ["Projeler", SITE_URL + "#projeler"], [p.title, url]]),
    ],
    bodyClass: "subpage",
  });
}

function cvPage() {
  const base = "../";
  const edu = education
    .map((e) => {
      const dates = [e.start, e.end || (has(e.start) && e.status === "Devam ediyor" ? "devam ediyor" : "")].filter(has).join(" – ");
      return `<div class="cv-entry">
        <div class="cv-entry-head"><h3>${esc(e.program)}${has(e.degree) ? ` — ${esc(e.degree)}` : ""}</h3>${has(dates) ? `<span>${esc(dates)}</span>` : ""}</div>
        <p class="cv-org">${esc(e.school)}${has(e.unit) ? `, ${esc(e.unit)}` : ""}${has(e.type) ? ` · ${esc(e.type)}` : ""}${has(e.status) ? ` · ${esc(e.status)}` : ""}${has(e.gpa) ? ` · GNO: ${esc(e.gpa)}` : ""}</p>
      </div>`;
    })
    .join("");
  // CV'de aynı aracın iki kategoride tekrar etmesini önle
  const seen = new Set();
  const sk = skills
    .map((s) => {
      const items = s.items.filter((i) => {
        const key = i.name.replace(/\s*\(.*\)/, "").toLowerCase();
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
      return items.length ? `<li><strong>${esc(s.category)}:</strong> ${items.map((i) => esc(i.name) + (has(i.level) ? ` (${esc(i.level)})` : "")).join(", ")}</li>` : "";
    })
    .join("");
  const pr = projects
    .filter((p) => p.cv !== false)
    .map(
      (p) => `<div class="cv-entry">
        <div class="cv-entry-head"><h3>${esc(p.title)}${has(p.context) ? ` | ${esc(p.context)}` : ""}</h3>${has(p.status) ? `<span>${esc(p.status)}</span>` : ""}</div>
        <p>${esc(p.summary)}</p>
      </div>`
    )
    .join("");
  const exp = experience
    .map(
      (x) => `<div class="cv-entry">
        <div class="cv-entry-head"><h3>${esc(x.role)} <small>· ${esc(x.company)}${has(x.location) ? `, ${esc(x.location)}` : ""}</small></h3><span>${esc([x.start, x.end].filter(has).join(" – "))}</span></div>
        ${has(x.description) ? `<p>${esc(x.description)}</p>` : ""}
      </div>`
    )
    .join("");
  const certs = certificates
    .filter((c) => !has(c.status) && c.cv !== false)
    .map((c) => esc(c.name) + (has(c.year) ? ` (${esc(c.year)})` : ""))
    .join(" · ");
  const certsOngoing = certificates
    .filter((c) => has(c.status) && c.cv !== false)
    .map((c) => esc(c.name) + (has(c.issuer) ? ` (${esc(c.issuer)}${c.status !== "Devam ediyor" ? `, ${esc(c.status.toLocaleLowerCase("tr"))}` : ""})` : ""))
    .join(" · ");
  const extraLines = [
    ...(profile.languages || []).map((l) => `<li><strong>${esc(l.name)}:</strong> ${esc(l.level)}</li>`),
    has(profile.extra?.drivingLicense) && `<li><strong>Sürücü belgesi:</strong> ${esc(profile.extra.drivingLicense)}</li>`,
    has(profile.extra?.military) && `<li><strong>Askerlik:</strong> ${esc(profile.extra.military)}</li>`,
    has(profile.targetPositions) && `<li><strong>Hedef pozisyonlar:</strong> ${profile.targetPositions.map(esc).join(" · ")}</li>`,
  ].filter(Boolean).join("");
  const contactLines = [
    has(contact.email) && `<li>E-posta: <a href="mailto:${esc(contact.email)}">${esc(contact.email)}</a></li>`,
    profile.private.showPhone && has(profile.private.phone) && `<li>Telefon: ${esc(profile.private.phone)}</li>`,
    `<li>Web: <a href="${SITE_URL}">${SITE_URL.replace(/^https?:\/\//, "").replace(/\/$/, "")}</a></li>`,
    has(contact.github) && `<li>GitHub: <a href="${esc(contact.github)}">${esc(contact.github.replace(/^https?:\/\/(www\.)?/, ""))}</a></li>`,
    has(contact.linkedin) && `<li>LinkedIn: <a href="${esc(contact.linkedin)}">${esc(contact.linkedin.replace(/^https?:\/\/(www\.)?/, ""))}</a></li>`,
    `<li>Konum: ${esc(profile.location)}</li>`,
  ]
    .filter(Boolean)
    .join("");
  const body = `<div class="section cv-page">
  <div class="container narrow">
    <div class="cv-toolbar no-print">
      ${btn(base, "Ana sayfa", "back", "btn btn-ghost btn-sm")}
      <div class="actions">
        <button class="btn btn-sm" type="button" data-print>${icons.file}<span>Yazdır</span></button>
        ${btn("devrim-daskiran-cv.pdf", "PDF indir", "download", "btn btn-primary btn-sm", ' download="Devrim-Daskiran-CV.pdf"')}
      </div>
    </div>
    <article class="cv-sheet" aria-labelledby="cv-name">
      <header class="cv-header">
        <h1 id="cv-name">${esc(profile.name)}</h1>
        <p class="cv-title">${esc(profile.headline.slice(0, 2).join(" | "))}</p>
        <ul class="cv-contact">${contactLines}</ul>
      </header>
      <section><h2>Profil</h2><p>${esc(profile.intro)}</p></section>
      <section><h2>Teknik Beceriler</h2><ul class="cv-skills">${sk}</ul></section>
      ${exp ? `<section><h2>Staj Deneyimi</h2>${exp}</section>` : ""}
      <section><h2>Projeler</h2>${pr}</section>
      <section><h2>Eğitim</h2>${edu}</section>
      ${certs ? `<section><h2>Kurslar ve Sertifikalar</h2><p>${certs}</p>${certsOngoing ? `<p><strong>Devam eden:</strong> ${certsOngoing}</p>` : ""}</section>` : ""}
      ${extraLines ? `<section><h2>Dil ve Ek Bilgiler</h2><ul class="cv-inline">${extraLines}</ul></section>` : ""}
    </article>
  </div>
</div>`;
  return layout({
    pagePath: "cv/",
    base,
    title: `${profile.name} CV | ${profile.title}`,
    description: `${profile.name} özgeçmişi (CV): ${profile.title}; eğitim bilgileri, elektronik, otomasyon, CAD ve yazılım becerileri, projeler ve iletişim bilgileri. PDF olarak indirilebilir.`,
    body,
    type: "profile",
    jsonld: [breadcrumbLd([["Ana Sayfa", SITE_URL], ["CV", abs("cv/")]])],
    bodyClass: "subpage cv",
  });
}

function docsPage() {
  const body = [aboutSection(), educationSection(), skillsSection()].join("\n");
  return layout({
    pagePath: "belgeler/",
    base: "../",
    title: `Eğitim, yetenekler ve sertifikalar | ${profile.name}`,
    description: `${profile.name}: mekatronik ve elektrik-elektronik eğitimi, stajlar, teknik beceriler, kurslar ve sertifikalar.`,
    body,
    jsonld: [breadcrumbLd([["Ana Sayfa", SITE_URL], ["Belgeler", abs("belgeler/")]])],
    bodyClass: "subpage docs",
  });
}

function notFoundPage() {
  // 404 sayfası farklı adreslerde gösterilebildiği için mutlak adresler kullanır
  const base = SITE_URL;
  const body = `<section class="section notfound"><div class="container narrow">
    <h1>Sayfa bulunamadı</h1>
    <p class="lead">Lazer bu tarafı taradı ama hiçbir şeye çarpmadı. Adres değişmiş olabilir.</p>
    <div class="actions">${btn(base, "Ana sayfaya dön", "back", "btn btn-primary")}${btn(base + "#projeler", "Projeler", "arrow", "btn")}</div>
  </div></section>`;
  return layout({ pagePath: "404.html", base, title: `Sayfa bulunamadı | ${profile.name}`, description: "Aradığınız sayfa bulunamadı.", body, noindex: true, bodyClass: "subpage" });
}

function sitemap() {
  const urls = [
    { loc: SITE_URL, pr: "1.0" },
    { loc: abs("cv/"), pr: "0.8" },
    { loc: abs("belgeler/"), pr: "0.7" },
    ...games.map((g) => ({ loc: abs(`oyunlar/${g.slug}/`), pr: "0.7" })),
    ...projects.map((p) => ({ loc: abs(`projeler/${p.slug}/`), pr: "0.6" })),
  ];
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${u.loc}</loc><lastmod>${TODAY}</lastmod><priority>${u.pr}</priority></url>`).join("\n")}
</urlset>
`;
}

const robots = () => `User-agent: *
Allow: /

Sitemap: ${abs("sitemap.xml")}
`;

const manifest = () =>
  JSON.stringify(
    {
      name: profile.name,
      short_name: "D. Daşkıran",
      description: `${profile.name} — ${profile.title}`,
      start_url: "./",
      display: "standalone",
      background_color: "#ffffff",
      theme_color: "#ffffff",
      lang: "tr",
      icons: [
        { src: "icon-192.png", sizes: "192x192", type: "image/png" },
        { src: "icon-512.png", sizes: "512x512", type: "image/png" },
      ],
    },
    null,
    2
  );

// ---------- yazma ----------
async function copyDir(src, dest) {
  await fs.mkdir(dest, { recursive: true });
  for (const entry of await fs.readdir(src, { withFileTypes: true })) {
    if (entry.name.startsWith(".")) continue;
    const s = path.join(src, entry.name);
    const d = path.join(dest, entry.name);
    if (entry.isDirectory()) await copyDir(s, d);
    else await fs.copyFile(s, d);
  }
}
async function write(rel, content) {
  const file = path.join(DIST, rel);
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, content);
}

validate();
// Önceki PDF'i koru (PDF adımı ayrı çalışır)
const pdfRel = profile.cvPdf;
let oldPdf = null;
try { oldPdf = await fs.readFile(path.join(DIST, pdfRel)); } catch {}
await fs.rm(DIST, { recursive: true, force: true });
await copyDir(path.join(ROOT, "public"), DIST);
await copyDir(path.join(ROOT, "src/assets"), path.join(DIST, "assets"));
if (oldPdf) await write(pdfRel, oldPdf);

await write("index.html", homePage());
await write("cv/index.html", cvPage());
await write("belgeler/index.html", docsPage());
for (const p of projects) await write(`projeler/${p.slug}/index.html`, projectPage(p));
// Hazır oyun sayfaları public/ altından geldiği için sayaç burada eklenir
if (counter())
  for (const g of games) {
    const rel = `oyunlar/${g.slug}/index.html`;
    const html = await fs.readFile(path.join(DIST, rel), "utf8");
    await write(rel, html.includes("</body>") ? html.replace("</body>", () => `${counter()}\n</body>`) : html + counter());
  }
await write("404.html", notFoundPage());
await write("sitemap.xml", sitemap());
await write("robots.txt", robots());
await write("site.webmanifest", manifest());
await write(".nojekyll", "");

console.log(`✔ Site oluşturuldu → dist/  (${projects.length} proje sayfası, adres: ${SITE_URL})`);
