// =====================================================================
//  DEVRİM DAŞKIRAN — SİTENİN TÜM BİLGİLERİ BU DOSYADA
// ---------------------------------------------------------------------
//  Siteyi güncellemek için yalnızca bu dosyayı düzenlemen yeterli.
//  • Metinleri tırnak işaretleri ("...") içinde değiştir.
//  • Boş bırakılan alanlar ("") sitede otomatik olarak gizlenir.
//  • Her satırın sonundaki virgüllere dikkat et.
//  Ayrıntılı anlatım: README.md → "Kişisel bilgileri güncelleme"
// =====================================================================

export const site = {
  // Sitenin yayınlanacağı tam adres (sonunda / olmalı).
  // Depo adı "devrimdaskiran.github.io" olduğu için site alan adının kökünde yayınlanır.
  // Kendi alan adını alırsan: "https://www.devrimdaskiran.com/" (README → "Daha iyi adres")
  url: "https://devrimdaskiran.github.io/",
  language: "tr",
  locale: "tr_TR",
  // Google Search Console "HTML etiketi" doğrulama kodu (yalnızca content="..." içindeki değer).
  googleSiteVerification: "",
  // Ziyaret sayacı (goatcounter.com, çerez kullanmaz). Hesap açarken seçtiğin kod buraya yazılır:
  // adres https://devrimdaskiran.goatcounter.com ise kod "devrimdaskiran" olur. Boşken sayaç kapalıdır.
  goatcounter: "devrimdaskiran",
};

export const profile = {
  name: "Devrim Daşkıran",
  // Başlıkta ve CV'de görünen ana unvan
  title: "Mekatronik Teknikeri",
  // Ana sayfadaki unvan satırı
  headline: ["Mekatronik Teknikeri", "Elektrik-Elektronik Teknisyeni", "Otomasyon ve Robotik"],
  location: "Gaziantep, Türkiye",
  // Ana sayfadaki kısa tanıtım
  intro:
    "Elektrik-elektronik temelli eğitim almış bir Mekatronik Teknikeriyim. Endüstriyel otomasyon, elektrik-elektronik sistemler, robotik ve teknik tasarım alanlarında çalışmaya odaklanıyor; Arduino, ESP32 ve ROS tabanlı projeler geliştiriyorum.",
  // Ana sayfanın girişi ve "Ben Devrim" bölümü (konuşma dili)
  hello: "Mekatronik teknikeriyim. Robot yapıyorum, devre kuruyorum, kod yazıyorum. Bu sayfadaki makinelerle oynayabilirsin.",
  me: [
    "Meslek lisesinde elektrik-elektronikle başladım, Çanakkale Onsekiz Mart Üniversitesi’nde mekatronik okuyup mezun oldum. En sevdiğim an, haftalardır çalışmayan şeyin bir anda çalıştığı an.",
    "Son zamanlarda İHA-1 ticari pilot eğitimini bitirdim, Godot’ta bir göl doldurma oyunu yapıyorum ve şarkı üreten bir botum var.",
    "Gaziantep’te yaşıyorum. Otomasyon, elektrik-elektronik, bakım ve robotik işlerinde çalışmak istiyorum.",
  ],
  // Belgeler sayfasındaki uzun tanıtım
  about: [
    "Meslek lisesinde Elektrik-Elektronik Teknolojisi alanında başlayan teknik eğitimimi, Çanakkale Onsekiz Mart Üniversitesi Çan Meslek Yüksekokulu Mekatronik programında tamamladım. Eğitimim boyunca elektronik, mekanik, otomasyon ve teknik sistemler üzerine çalıştım; endüstriyel ortamda iki dönem staj yaptım.",
    "AutoCAD, Proteus ISIS, Arduino IDE, Festo FluidSIM, Tinkercad, EasyEDA, Visual Studio ve Python ile teknik çalışmalar gerçekleştirdim. Güneş takip sisteminden ESP32 tabanlı robot köpeğe, ROS tabanlı robot süpürgeden akıllı atık konteyneri sistemine kadar fikirleri çalışan prototiplere dönüştürmeyi seviyorum. Yazılım tarafında ise Python ile bulutta kendi kendine çalışan otomasyonlar geliştiriyorum.",
    "Teknik problemlere çözüm odaklı yaklaşan, ekip çalışmasına uyumlu ve üretim ortamında kendini geliştirmeye istekli bir çalışma anlayışına sahibim. Hedefim; endüstriyel otomasyon, elektrik-elektronik, bakım/teknik servis, mekatronik ve robotik alanlarında deneyim kazanmak.",
  ],
  // İlgi / odak alanları (Hakkımda bölümünde etiket olarak görünür)
  interests: [
    "Endüstriyel otomasyon",
    "Elektrik-elektronik sistemleri",
    "Mekatronik uygulamaları",
    "Robotik ve ROS",
    "Arduino ve ESP32",
    "Mikrodenetleyici sistemleri",
    "Elektronik devre tasarımı",
    "Bakım ve teknik servis",
    "CAD ve 3D modelleme",
    "Bilgisayar programlama",
    "Yenilenebilir enerji teknolojileri",
  ],
  // İş ilanlarında hedeflediğin pozisyonlar (CV'de görünür)
  targetPositions: ["Endüstriyel Otomasyon", "Elektrik-Elektronik", "Bakım / Teknik Servis", "Mekatronik", "Robotik"],
  // Profil fotoğrafı: public/images/ klasöründeki dosya adları (README → "Fotoğraf değiştirme")
  photo: {
    webp: "images/profil-640.webp",
    jpg: "images/profil-640.jpg",
    small: "images/profil-320.webp",
    alt: "Devrim Daşkıran'ın portre fotoğrafı",
  },
  // CV PDF dosyası (build sırasında otomatik üretilir)
  cvPdf: "cv/devrim-daskiran-cv.pdf",

  // Dil bilgisi
  languages: [{ name: "İngilizce", level: "Okuma: İyi · Yazma: İyi · Konuşma: İyi" }],

  // CV'nin "Ek Bilgiler" kısmında gösterilir. Göstermek istemediğini "" yap.
  extra: {
    drivingLicense: "B / B1 / A1 / A2 / M / F",
    military: "Tecilli",
  },

  // --- Gizli kişisel bilgiler -----------------------------------------
  // Bu alanlar varsayılan olarak SİTEDE GÖSTERİLMEZ.
  // Yayınlamak istersen ilgili "show..." değerini true yap.
  private: {
    birthDate: "",          // ör. "2006-01-01"
    showBirthDate: false,
    phone: "0 551 065 50 47", // CV'de görünür; gizlemek için showPhone: false yap
    showPhone: true,
  },
};

// İletişim ve sosyal bağlantılar. Boş bırakılan bağlantı sitede gösterilmez.
export const contact = {
  email: "devrimdaskiran@gmail.com",
  github: "https://github.com/devrimdaskiran",
  linkedin: "https://www.linkedin.com/in/devrim-d-065723332",
  instagram: "https://www.instagram.com/devrimdaskiran",
  x: "https://x.com/Dskrn_Devrim",
  // İletişim formu: GitHub Pages sunucu tarafı kod çalıştıramaz.
  //  • Boş bırakılırsa form, ziyaretçinin e-posta uygulamasında hazır bir e-posta açar.
  //  • Şu an Web3Forms (https://web3forms.com) kullanılıyor; mesajlar doğrudan
  //    devrimdaskiran@gmail.com adresine gelir. formAccessKey herkese açık bir anahtardır
  //    (sayfa kaynağında görünmesi normaldir); app.web3forms.com'dan yönetilir.
  formEndpoint: "https://api.web3forms.com/submit",
  formAccessKey: "8911a967-89e9-4e40-889b-909d3f3dca3c",
};

// ---------------------------------------------------------------------
// EĞİTİM — en yeniden en eskiye doğru sırala
//   status : "Mezun", "Devam ediyor", "Öğrenci" vb. (bilmiyorsan "" bırak)
//   start / end : ör. "2023" veya "Eylül 2023" (bilmiyorsan "" bırak)
// ---------------------------------------------------------------------
export const education = [
  {
    school: "Çanakkale Onsekiz Mart Üniversitesi",
    unit: "Çan Meslek Yüksekokulu",
    program: "Mekatronik",
    type: "Önlisans · Elektronik ve Otomasyon",
    status: "Mezun",
    degree: "Mekatronik Teknikeri",
    gpa: "3,13 / 4,00",
    start: "2024",
    end: "2026",
    description:
      "Elektronik, mekanik, otomasyon ve teknik sistemler üzerine eğitim aldım. Bitirme projesi olarak akıllı çöp konteyneri doluluk ve yönlendirme sistemi geliştirdim.",
  },
  {
    school: "Anadolu Üniversitesi",
    unit: "Açıköğretim Fakültesi",
    program: "Bilgisayar Programcılığı",
    type: "Açıköğretim (Önlisans)",
    status: "Devam ediyor",
    start: "2025",
    end: "",
    description:
      "Bilgisayar programlama, yazılım geliştirme ve bilgisayar teknolojileri alanlarında bilgimi geliştiriyorum.",
  },
  {
    school: "Ayvaz Burçkan Çok Programlı Anadolu Lisesi",
    unit: "",
    program: "Elektrik-Elektronik Teknolojisi",
    type: "Mesleki ve Teknik Ortaöğretim",
    status: "Mezun",
    start: "",
    end: "",
    description:
      "Elektrik, elektronik, devreler ve teknik uygulamalar alanlarında mesleki eğitim aldım. Lise projesi olarak akıllı güneş paneli takip sistemini geliştirdim.",
  },
];

// ---------------------------------------------------------------------
// STAJ / İŞ DENEYİMİ — en yeniden en eskiye
// ---------------------------------------------------------------------
export const experience = [
  {
    role: "Mekatronik Teknikeri Stajyeri",
    company: "Asya Suni Dericilik San. ve Tic. Ltd. Şti.",
    location: "Gaziantep",
    start: "07/2025",
    end: "08/2025",
    description: "",
  },
  {
    role: "Elektrik-Elektronik Teknisyeni Stajyeri",
    company: "Asya Suni Dericilik San. ve Tic. Ltd. Şti.",
    location: "Gaziantep",
    start: "06/2023",
    end: "07/2023",
    description: "",
  },
];

// ---------------------------------------------------------------------
// KURSLAR VE SERTİFİKALAR
// ---------------------------------------------------------------------
export const certificates = [
  // org: kartta yılın yanında görünen kurum (isteğe bağlı)
  // issuer: kurum adı (sitede bu başlık altında gruplanır)
  // cv: false → yalnızca sitede görünür, CV PDF'ine girmez
  // status: "Devam ediyor" → devam eden eğitim olarak gösterilir
  { name: "İHA-1 Ticari Pilot Eğitimi", issuer: "Mesleki belgeler", org: "Skyview Havacılık", year: "2026" },
  { name: "İşyeri Açma Belgesi (Ustalık Yetkisi)", issuer: "Mesleki belgeler", year: "" },
  { name: "Usta Öğreticilik Belgesi", issuer: "Mesleki belgeler", year: "" },
  { name: "Temel Radyo Haberleşme Eğitimi", issuer: "Mesleki belgeler", year: "" },
  { name: "Tehlikeli ve Çok Tehlikeli İşlerde Çelik Yapılandırma Eğitimi", issuer: "Mesleki belgeler", year: "" },
  { name: "ROS ile Robotik Programlama", issuer: "BTK Akademi", year: "2026" },
  { name: "C# Programlama", issuer: "BTK Akademi", year: "2026" },
  { name: "AutoCAD ile 2D Tasarımlar", issuer: "BTK Akademi", year: "2025" },
  { name: "AutoCAD ile 3B Mimari Tasarım", issuer: "BTK Akademi", year: "2025" },
  { name: "Proteus ile Devre Tasarımı", issuer: "BTK Akademi", year: "2025" },
  { name: "Projelerle Arduino Programlama", issuer: "BTK Akademi", year: "2025" },
  { name: "Temel Elektronik ve Robotiğe Giriş", issuer: "BTK Akademi", year: "2025" },
  { name: "Tinkercad ile Arduino", issuer: "BTK Akademi", year: "2025" },
  { name: "Tinkercad ile Tasarım Dünyasına Giriş", issuer: "BTK Akademi", year: "2025" },
  { name: "Güvenlik Duvarına Giriş", issuer: "BTK Akademi", year: "2025" },
  { name: "Temel Çizim Teknikleri", issuer: "BTK Akademi", year: "2025", cv: false },
  { name: "Proje Yönetim Temelleri", issuer: "BTK Akademi", year: "2025", cv: false },
  { name: "Ekip Kurma ve Yönetme", issuer: "BTK Akademi", year: "2025" },
  { name: "Etkili İletişim Stratejileri", issuer: "BTK Akademi", year: "2025" },
  { name: "Uygulamalı Canva", issuer: "BTK Akademi", year: "2025" },
  { name: "İkna Becerileri", issuer: "BTK Akademi", year: "2025" },
  { name: "Girişimcilikte Sunum Teknikleri ve İletişim Yönetimi", issuer: "BTK Akademi", year: "2025" },
  { name: "Genç Profesyoneller için Kariyeri Tehdit Eden Yaklaşımlar", issuer: "BTK Akademi", year: "2025", cv: false },
  { name: "Pazar Araştırması ve Fiyatlandırma Stratejileri", issuer: "BTK Akademi", year: "2025" },
  { name: "Müşteriyi Tanımak", issuer: "BTK Akademi", year: "2025", cv: false },
  { name: "LinkedIn'de Etkili Profil Oluşturma", issuer: "BTK Akademi", year: "2025", cv: false },
  { name: "Oyun Pazarlama Temelleri", issuer: "BTK Akademi", year: "2025", cv: false },
  { name: "Patent ve Faydalı Modellerin Korunması", issuer: "BTK Akademi", year: "2025", cv: false },
  { name: "Tasarımların Korunması", issuer: "BTK Akademi", year: "2025", cv: false },
  { name: "Markaların Korunması", issuer: "BTK Akademi", year: "2025", cv: false },
  { name: "Coğrafi İşaretlerin Korunması", issuer: "BTK Akademi", year: "2025", cv: false },
  { name: "KGM Tarihçesi, Görev, Yetki ve Sorumlulukları", issuer: "BTK Akademi", year: "2025", cv: false },
  { name: "Karayolu Projeleri Fizibilite Etütleri", issuer: "BTK Akademi", year: "2025", cv: false },
  { name: "Karayolu Proje Çalışmaları", issuer: "BTK Akademi", year: "2025", cv: false },
  { name: "Kamulaştırma Süreci", issuer: "BTK Akademi", year: "2025", cv: false },
  { name: "Malzeme Ocakları Yönetim Süreci", issuer: "BTK Akademi", year: "2025", cv: false },
  { name: "Karayolu Yapım Çalışmaları", issuer: "BTK Akademi", year: "2025", cv: false },
  { name: "Yol Yapım, Bakım, Onarım Makine ve Ekipmanları", issuer: "BTK Akademi", year: "2025" },
  { name: "Karayollarında Trafik Güvenliği Çalışmaları", issuer: "BTK Akademi", year: "2025", cv: false },
  { name: "Devlet ve İl Yollarında Bakım ve İşletme Sürecine Giriş", issuer: "BTK Akademi", year: "2025", cv: false },
  { name: "Özel ve Tarihi Köprüler", issuer: "BTK Akademi", year: "2025", cv: false },
  { name: "Microsoft Word Temelleri", issuer: "BTK Akademi", year: "2024" },
  { name: "Microsoft Excel Temelleri", issuer: "BTK Akademi", year: "2024" },
  { name: "Microsoft PowerPoint", issuer: "BTK Akademi", year: "2024" },
  { name: "İlk Yardım", issuer: "Çan Halk Eğitimi Merkezi (MEB)", year: "2025" },
  { name: "Afet ve Acil Durum Farkındalık Eğitimi", issuer: "MEB Hayat Boyu Öğrenme", year: "2025" },
  { name: "Bilgisayarda Hızlı Klavye Kullanımı", issuer: "MEB Hayat Boyu Öğrenme", year: "2025", cv: false },
  { name: "Meslek Etiği", issuer: "MEB Hayat Boyu Öğrenme", year: "2026", cv: false },
  { name: "Diksiyon Eğitimi", issuer: "MEB Hayat Boyu Öğrenme", year: "2026" },
  { name: "Genel Sağlık Tarama ve Kontrol Farkındalık Eğitimi", issuer: "MEB Hayat Boyu Öğrenme", year: "2026", cv: false },
  { name: "Ulaşım Sektöründe Mikro İşletmeler İçin Hijyen Eğitimi (İşimiz Temiz)", issuer: "MEB Hayat Boyu Öğrenme", year: "2026", cv: false },
  { name: "Bilgisayar İşletmenliği", issuer: "GASMEK", year: "", status: "Devam ediyor" },
  { name: "Klavye Teknikleri", issuer: "GASMEK", year: "", status: "Devam ediyor" },
  { name: "İHA-1 Ticari Pilot Kaydı", issuer: "SHGM", year: "", status: "Başvuru sürecinde", cv: false },
];

// ---------------------------------------------------------------------
// YETENEKLER
//   level: "İleri düzey" | "Orta düzey" | "Temel düzey" | "Geliştiriyorum" | "İyi" | ""
//   Seviyesini belirtmediğin araçlar seviye etiketi olmadan listelenir.
//   icon: chip | gear | ruler | code | cube | office
// ---------------------------------------------------------------------
export const skills = [
  {
    category: "Elektronik",
    icon: "chip",
    items: [
      { name: "Arduino IDE ve Arduino tabanlı projeler", level: "İleri düzey" },
      { name: "ESP32", level: "İleri düzey" },
      { name: "Tinkercad", level: "İleri düzey" },
      { name: "EasyEDA", level: "İleri düzey" },
      { name: "Proteus ISIS", level: "" },
      { name: "Mikrodenetleyiciler ve sensörler", level: "" },
      { name: "Servo / step motor ve sürücüler", level: "" },
    ],
  },
  {
    category: "Otomasyon ve Robotik",
    icon: "gear",
    items: [
      { name: "Festo FluidSIM", level: "" },
      { name: "ROS ve RViz", level: "Geliştiriyorum" },
      { name: "Raspberry Pi 5", level: "" },
      { name: "LiDAR ile haritalama", level: "" },
      { name: "Temel otomasyon uygulamaları", level: "" },
    ],
  },
  {
    category: "CAD",
    icon: "ruler",
    items: [
      { name: "AutoCAD (2D teknik çizim)", level: "İleri düzey" },
      { name: "Autodesk Fusion 360", level: "Temel düzey" },
    ],
  },
  {
    category: "3D Tasarım",
    icon: "cube",
    items: [
      { name: "Tinkercad (3D tasarım)", level: "İleri düzey" },
      { name: "Autodesk Fusion 360", level: "Temel düzey" },
      { name: "Autodesk Maya", level: "Temel düzey" },
    ],
  },
  {
    category: "Programlama",
    icon: "code",
    items: [
      { name: "Arduino (C/C++)", level: "İleri düzey" },
      { name: "Python", level: "Geliştiriyorum" },
      { name: "C#", level: "Geliştiriyorum" },
      { name: "Visual Studio", level: "" },
      { name: "Godot 4", level: "" },
    ],
  },
  {
    category: "Ofis ve Dil",
    icon: "office",
    items: [
      { name: "Microsoft Word", level: "" },
      { name: "Microsoft Excel", level: "" },
      { name: "Microsoft PowerPoint", level: "" },
      { name: "İngilizce (okuma, yazma, konuşma)", level: "İyi" },
    ],
  },
];

// ---------------------------------------------------------------------
// PROJELER
//   category : "oyun" | "elektronik" | "cad" | "yazilim"
//   context  : "Lise Projesi" | "Üniversite Projesi" | "Bitirme Projesi" | "Kişisel Proje" | ""
//   status   : "Geliştirme aşamasında" | "Tamamlandı" | "Prototip" | "" (boşsa gösterilmez)
//   image    : public/images/projeler/ içindeki dosya (boşsa kategoriye uygun bir görsel çizilir)
//   world    : ana sayfadaki sahne. toy: src/assets/js/toys.js içindeki sahne adı (yoksa fotoğraf),
//              bg/fg: renkler, line: büyük cümle, text: kısa anlatım, war: başımıza gelen,
//              layout: "split" | "flip" | "full" | "photo" (layout yoksa altta satır olarak listelenir)
//   cv       : false → proje sitede görünür, CV PDF'ine girmez
//   github / demo : bağlantı yoksa "" bırak
//   details  : detay sayfasında görünen paragraflar
//   Yeni proje eklemek için bir bloğu kopyalayıp düzenle. slug benzersiz olmalı
//   (yalnızca küçük harf, rakam ve tire).
// ---------------------------------------------------------------------
export const projectCategories = [
  { id: "oyun", name: "Oyun Geliştirme" },
  { id: "elektronik", name: "Elektronik ve Arduino" },
  { id: "cad", name: "CAD ve 3D Tasarım" },
  { id: "yazilim", name: "Yazılım" },
];

export const projects = [
  {
    slug: "akilli-cop-konteyneri",
    world: {"toy": "bins", "bg": "#f2b70a", "fg": "#14181a", "name": "Akıllı çöp kutusu", "line": "Dolunca haber veren kutu.", "text": "Kapağın içindeki sensör boşluğu ölçüyor, kutular kendi aralarında bir ağ kurup haberi merkeze taşıyor. Biri susarsa mesaj başka yoldan gidiyor.", "war": "İlk sürümde her on mesajdan biri havada kayboluyordu. LoRa’yı bırakıp kutuları birbirine bağladık.", "layout": "split"},
    title: "Akıllı Çöp Kutusu — IoT Tabanlı Atık İzleme Sistemi",
    category: "elektronik",
    context: "Bitirme Projesi",
    status: "Tamamlandı",
    summary:
      "ESP32 mesh ağı ve Raspberry Pi 5 ile çöp kutularının doluluğunu, yerinde olup olmadığını ve arızalarını uzaktan izleyen sistem.",
    technologies: ["ESP32", "painlessMesh", "HC-SR04", "Hall sensörü", "DS3231 RTC", "Raspberry Pi 5", "Python", "Flask", "SQLite", "Leaflet"],
    image: "images/projeler/akilli-cop-kutusu.webp",
    imageAlt: "Akıllı çöp kutusu yönetim paneli: dolu, sorunlu ve normal kutuları gösteren renk kodlu kartlar",
    github: "https://github.com/devrimdaskiran/akilli-cop-kutusu",
    demo: "",
    details: [
      "Her çöp kutusundaki ESP32, 4 ultrasonik sensörle doluluğu, iki hall sensörüyle kapağın ve kutunun durumunu izliyor. Kutular painlessMesh ile çok sıçramalı bir kablosuz ağ kuruyor; köprüye uzak kalan kutu, diğer kutuyu aracı olarak kullanıyor.",
      "Veriler ESP32-S3 köprü üzerinden USB ile Raspberry Pi 5'e aktarılıyor. Pi'de Python dinleyici, SQLite veritabanı ve Flask + Leaflet harita paneli systemd servisi olarak çalışıyor. Sistem dolu kutu, yabancı cisim, sensör arızası, kutunun yerinde olmaması, 2 gündür kullanılmama ve RTC hatası dahil 8 durumu otomatik tespit ediyor.",
      "Geliştirme sırasında LoRa yerine WiFi mesh'e geçildi, deep sleep yerine sürekli açık mimari seçildi ve güç, röle ve RTC sorunları sahada test edilerek çözüldü. Süreç, kodlar ve karşılaşılan sorunlar GitHub deposunda belgelendi.",
      "Proje ekibi: Devrim Daşkıran, Abdulsamet Korkmaz, Arda Kora, Bedirhan Omurca ve Yiğitcan Arka. Danışman: Yakup Kılıçarslan; projeyi değerlendiren öğretim elemanları: Recep Yavuz Turan, Adem Yavuz Vural, Memduh Emrah Özcan ve Sevcan Turan.",
    ],
    highlights: ["3 kutu + 1 köprü", "Multi-hop mesh", "8 durum kodu", "Harita tabanlı panel"],
    // Karşılaşılan sorunlar: { problem, solution }
    challenges: [
      { problem: "LoRa ile gönderilen mesajların yaklaşık %10'u kayboluyordu; yayın tek yönlüydü ve alındı onayı yoktu.", solution: "Haberleşme painlessMesh ile WiFi mesh ağına taşındı." },
      { problem: "Deep sleep sırasında lamba sönüyor, kapak açık kalınca cihaz sürekli uyanıp uyuyordu.", solution: "Deep sleep kaldırıldı, sürekli açık mimariye geçildi." },
      { problem: "Röle açılırken bobinin ani akımı ESP32'yi yeniden başlatıyordu.", solution: "Aynı anda tek kanal çalıştırıldı, ölçüm sırasında lamba kapatıldı." },
      { problem: "ESP32-S3 köprü sürekli yeniden başlıyordu: painlessMesh, ESP32 kart paketinin 3.1 ve sonrasıyla uyumsuzdu.", solution: "Kart paketi 3.0.7 sürümüne düşürüldü." },
      { problem: "RTC saati her açılışta kodun derlendiği ana geri dönüyordu.", solution: "Saat ayarı tek seferlik bir derleme seçeneğine bağlandı." },
    ],
    gallery: [
      { src: "images/projeler/akilli-cop-kutusu/web-paneli.webp", thumb: "images/projeler/akilli-cop-kutusu/web-paneli-k.webp", alt: "Çöp kutusu yönetim paneli: doluluk çubuklu üç kutu kartı", caption: "Flask web paneli: kutuların doluluğu, sorun durumu ve son veri zamanı." },
      { src: "images/projeler/akilli-cop-kutusu/test-duzenegi.webp", thumb: "images/projeler/akilli-cop-kutusu/test-duzenegi-k.webp", alt: "Beyaz kutu içinde ESP32, ultrasonik sensörler ve kablolama", caption: "Test düzeneği: ESP32 ve 4 ultrasonik sensör, kutunun içine yerleştirilmiş halde." },
      { src: "images/projeler/akilli-cop-kutusu/blok-semasi.webp", thumb: "images/projeler/akilli-cop-kutusu/blok-semasi-k.webp", alt: "Çöp kutusu düğümünün donanım blok şeması", caption: "Kutu düğümünün donanım blok şeması." },
      { src: "images/projeler/akilli-cop-kutusu/mesh.webp", thumb: "images/projeler/akilli-cop-kutusu/mesh-k.webp", alt: "Köprü ve üç düğümden oluşan ESP mesh ağ topolojisi", caption: "Mesh ağ topolojisi: ESP32-S3 köprü (kök) ve üç kutu düğümü." },
    ],
  },
  {
    slug: "akilli-sera-ros2",
    world: {"toy": "sera", "bg": "#17523a", "fg": "#f1f7ea", "name": "Akıllı sera", "line": "Sen unut, sera hatırlar.", "text": "Sıcaklığı ya da nemi boz, bak ne yapıyor. Gerçeği Raspberry Pi ve ROS 2 ile çalışıyor, 15 bitkinin ne istediğini biliyor.", "war": "Sensör bir süre serayı −45 °C gösterdi. Fideler donmamıştı, kod fazla aceleciydi.", "layout": "flip"},
    cv: false, // CV (docx) ile aynı: CV PDF'inde 4 proje
    title: "Akıllı Sera — ROS 2 Tabanlı Sera Otomasyonu",
    category: "elektronik",
    context: "Üniversite Projesi",
    status: "Tamamlandı",
    summary:
      "Raspberry Pi ve ROS 2 Humble ile sıcaklık/nem ölçüp seçilen bitkiye göre fan ve sulama pompasını otomatik yöneten sera sistemi.",
    technologies: ["ROS 2 Humble", "Raspberry Pi", "Python", "SHT30 (I2C)", "Röle", "FastAPI", "WebSocket", "Chart.js", "RViz2", "systemd"],
    image: "images/projeler/akilli-sera-ros2.webp",
    imageAlt: "Akıllı sera prototipi: ahşap çerçeve, pleksi duvarlar, damla sulama hortumu ve fideler",
    github: "https://github.com/devrimdaskiran/akilli-sera-ros2",
    demo: "",
    details: [
      "SHT30 sensörü I2C üzerinden sıcaklık ve nem ölçüyor; 12 V fan ve 12 V su pompası aktif-LOW röle modülüyle sürülüyor. Sensör okuma, pompa ve fan kontrolü ayrı ROS 2 node'larında çalışıyor; fan için özel bir servis (SetFan), sulama için geri bildirimli bir aksiyon (Irrigate) tanımlandı.",
      "FastAPI + WebSocket tabanlı web panelinde 15 hazır bitki profili, kullanıcı tanımlı bitki ekleme, Manuel / Sunum (2 dk) / Gerçekçi (60 dk) çalışma modları, canlı grafik ve Raspberry Pi sağlık göstergeleri bulunuyor. Sistem systemd ile açılışta kendiliğinden başlıyor, RViz2'de 3B olarak da izlenebiliyor.",
      "Proje ekibi: Devrim Daşkıran, Abdulsamet Korkmaz, Arda Kora, Nilşan Küçükler ve Fatma Serra Yeşilçayır. Ders hocası: Recep Yavuz Turan (ROS 2).",
    ],
    highlights: ["5 ROS 2 node", "Özel service + action", "15 bitki profili", "Fişe tak, çalışsın"],
    // Kendi sunucumuzdaki video: public/images/projeler/ içinde
    videoFile: {
      src: "images/projeler/akilli-sera-ros2/demo.mp4",
      poster: "images/projeler/akilli-sera-ros2/demo-kapak.webp",
      caption: "Çalışan prototip (53 sn, sessiz).",
    },
    // Karşılaşılan sorunlar: { problem, solution }
    challenges: [
      { problem: "SHT30 sensörü sürekli -45 °C ve %0 nem gösteriyordu; ölçüm komutundan sonra beklenmeden okunuyordu.", solution: "Tek seferlik ölçüm komutu ve 20 ms bekleme eklendi." },
      { problem: "Pompa ve fan 12 V'ta çalışmıyordu; adaptörde çizgili kablo eksi çıkmış, kutuplar ters bağlanmıştı.", solution: "Kutuplar multimetreyle ölçülüp düzeltildi." },
      { problem: "Röle komutun tersine davranıyordu.", solution: "Modülün aktif-LOW olduğu görüldü, sürücü kodu buna göre ayarlandı." },
      { problem: "Telefonun hotspot'u her açılışta farklı IP veriyor, panel adresi değişiyordu.", solution: "Statik IP atayan bir betik yazıldı ve bağlantıya öncelik verildi." },
      { problem: "RViz ekranı boştu; TF çerçevesi tanımlı değildi.", solution: "Görselleştirme node'u başlatıldı ve static_transform_publisher eklendi." },
    ],
    gallery: [
      { src: "images/projeler/akilli-sera-ros2/genel.webp", thumb: "images/projeler/akilli-sera-ros2/genel-k.webp", alt: "Ahşap çerçeveli, pleksi duvarlı sera prototipi", caption: "Sera prototipi: ahşap çerçeve, pleksi duvarlar ve fideler." },
      { src: "images/projeler/akilli-sera-ros2/ic-detay.webp", thumb: "images/projeler/akilli-sera-ros2/ic-detay-k.webp", alt: "Seranın içi: fideler, sulama hortumu ve fan", caption: "İç görünüm: sulama hortumu, fideler ve fan." },
      { src: "images/projeler/akilli-sera-ros2/ust-gorunum.webp", thumb: "images/projeler/akilli-sera-ros2/ust-gorunum-k.webp", alt: "Seranın üstten görünümü; su deposu, fan ve hortum", caption: "Üstten görünüm: su deposu, fan ve sulama hattı." },
      { src: "images/projeler/akilli-sera-ros2/elektronik.webp", thumb: "images/projeler/akilli-sera-ros2/elektronik-k.webp", alt: "Karton kutu içinde Raspberry Pi ve röle modülü", caption: "Elektronik kutusu: Raspberry Pi ve röle modülü." },
      { src: "images/projeler/akilli-sera-ros2/web-paneli.webp", thumb: "images/projeler/akilli-sera-ros2/web-paneli-k.webp", alt: "Akıllı sera web paneli: sıcaklık, nem, çalışma modu ve grafik", caption: "Web paneli: canlı sıcaklık/nem, çalışma modu, grafik ve sunucu sağlığı." },
      { src: "images/projeler/akilli-sera-ros2/baglanti.webp", thumb: "images/projeler/akilli-sera-ros2/baglanti-k.webp", alt: "Sensör, röle, pompa ve fan bağlantı şeması", caption: "Bağlantı şeması: SHT30, röle, pompa, fan ve ortak GND." },
    ],
  },
  {
    slug: "dert-yenilenebilir-enerji",
    world: {"toy": "dert", "bg": "#1d232b", "fg": "#f3f5f2", "name": "DERT", "line": "Araba geçsin, lamba yansın.", "text": "Yolun ortasına dikilen bir türbin, geçen araçların rüzgârıyla dönüyor. Maketinde döndürünce LED’leri yaktı.", "war": "İlk türbin düşük rüzgârda hiç dönmedi. Mazgalın altından çıkarıp baştan tasarladık.", "layout": "full"},
    cv: false, // CV (docx) ile aynı: CV PDF'inde 4 proje
    title: "DERT — Kentsel Mikro Rüzgâr Enerjisi Hasadı",
    category: "cad",
    context: "Üniversite Projesi",
    status: "Prototip",
    summary:
      "Taşıt geçişlerinin oluşturduğu hava akışından enerji üretmek için önce mazgal altı türbin, ardından refüje yerleştirilen Savonius türbini geliştirildi.",
    technologies: ["3D baskı (PLA)", "CAD", "Savonius VAWT", "DC jeneratör", "Arduino", "LED"],
    image: "images/projeler/dert-yenilenebilir-enerji.webp",
    imageAlt: "Mazgal altı türbin ve refüje entegre Savonius türbininin kavramsal çizimi",
    github: "https://github.com/devrimdaskiran/dert-yenilenebilir-enerji",
    demo: "",
    details: [
      "İlk prototipte yol kenarı mazgalının altına Venturi etkili huni ve turbo kanatlı bir türbin yerleştirildi. Düşük başlangıç torku, türbülans ve sürtünme kayıpları nedeniyle bu tasarımın kent koşullarında yetersiz kaldığı görüldü.",
      "Geliştirilen tasarımda her yönden gelen rüzgârı alabilen, düşük hızda yüksek tork üreten dikey eksenli Savonius türbini yol ortası refüjüne entegre edildi. 3D baskıyla üretilen türbin, karton/strafor yol-refüj maketinde döndürüldüğünde DC motor üzerinden Arduino devresindeki LED'leri yaktı.",
      "Proje ekibi: Abdulsamet Korkmaz, Devrim Daşkıran, Arda Kora ve Bedirhan Omurca. Yenilenebilir Enerji Kaynakları dersi projesi.",
    ],
    highlights: ["2 prototip aşaması", "3D baskı", "Savonius VAWT", "4 kişilik ekip"],
    // Karşılaşılan sorunlar: { problem, solution }
    challenges: [
      { problem: "Mazgal altı türbinin başlangıç torku düşüktü; düşük rüzgâr hızında hiç dönmedi.", solution: "Düşük hızda yüksek tork üreten Savonius tipi dikey eksenli türbine geçildi." },
      { problem: "Türbülanslı akışta kanatlar titreşti ve deforme oldu.", solution: "Her yönden rüzgâr alabilen S profilli kanat tasarlandı." },
      { problem: "Kapalı ve dar hacimde mekanik kayıplar yüksekti.", solution: "Türbin mazgalın altından yol ortasındaki refüje taşındı." },
    ],
    gallery: [
      { src: "images/projeler/dert-yenilenebilir-enerji/tasarim-evrimi.webp", thumb: "images/projeler/dert-yenilenebilir-enerji/tasarim-evrimi-k.webp", alt: "Mazgal altı türbinden refüje entegre türbine tasarım evrimi", caption: "Tasarımın evrimi: mazgal altı türbinden refüje entegre Savonius türbinine." },
      { src: "images/projeler/dert-yenilenebilir-enerji/savonius.webp", thumb: "images/projeler/dert-yenilenebilir-enerji/savonius-k.webp", alt: "Savonius rotorunun 3B modeli", caption: "Savonius rotorunun temsili 3B modeli." },
      { src: "images/projeler/dert-yenilenebilir-enerji/tahmini.webp", thumb: "images/projeler/dert-yenilenebilir-enerji/tahmini-k.webp", alt: "İki tasarımın hava hızına göre tahmini voltaj ve güç grafiği", caption: "Tahmini performans karşılaştırması. Değerler ölçüm değil, rapordaki öngörülerdir." },
    ],
  },
  {
    slug: "ros-robot-supurge",
    world: {"bg": "#c9cfcd", "fg": "#14181a", "name": "SLAM robot süpürge", "line": "Yukarıda gezen robot, bu robot.", "text": "Önce odayı lazerle tarıyor, sonra kendi çizdiği haritada nerede olduğunu buluyor. Adımı nasıl çizdiyse odayı da öyle çizdi.", "layout": "photo"},
    title: "SLAM Robot Süpürge — ROS ve LiDAR ile Haritalama",
    category: "elektronik",
    context: "Üniversite Projesi",
    status: "Tamamlandı",
    summary: "LiDAR ile ortamı tarayıp ROS üzerinde SLAM ile haritasını çıkaran, NEMA 17 step motorlarla hareket eden robot süpürge platformu.",
    technologies: ["ROS", "SLAM", "LiDAR", "RViz", "Raspberry Pi 5", "NEMA 17", "ESP32"],
    image: "images/projeler/slam-robot-supurge.webp",
    imageAlt: "İki katlı şasi üzerinde LiDAR bulunan robot süpürge prototipi",
    github: "https://github.com/devrimdaskiran/slam-robot-supurge",
    demo: "",
    details: [
      "Raspberry Pi 5, 360° LiDAR ve iki adet NEMA 17 step motorla diferansiyel sürüşlü, iki katlı bir mobil robot platformu geliştirildi.",
      "LiDAR taramaları ROS üzerinde SLAM ile birleştirilerek ortamın haritası çıkarıldı; robotun harita üzerindeki konumu ve hareketi RViz'de canlı izlendi.",
      "Gömülü Sistemler dersi kapsamında 3. dönemde geliştirildi. Proje ekibi: Alparslan Kılıçarslan, Abdulsamet Korkmaz, Devrim Daşkıran, Mustafa Çakıcı, Ali Ekinci, Fedai Koyun, Abdussamed Orhan ve Hakan Cem Tapu. Ders hocası: Recep Yavuz Turan.",
    ],
    highlights: ["LiDAR", "SLAM haritalama", "RViz", "Diferansiyel sürüş"],
    videoFile: {
      src: "images/projeler/slam-robot-supurge/tanitim.mp4",
      poster: "images/projeler/slam-robot-supurge/tanitim-kapak.webp",
      caption: "Robotun tanıtım videosu (14 sn, sessiz).",
    },
    gallery: [
      { src: "images/projeler/slam-robot-supurge/on.webp", thumb: "images/projeler/slam-robot-supurge/on-k.webp", alt: "Robotun önden görünümü; üstte LiDAR", caption: "Üst katta LiDAR, alt katta step motorlar ve elektronik." },
      { src: "images/projeler/slam-robot-supurge/yan.webp", thumb: "images/projeler/slam-robot-supurge/yan-k.webp", alt: "Robotun yandan görünümü", caption: "Ahşap ara parçalarla iki katlı şasi, altta sarhoş teker." },
      { src: "images/projeler/slam-robot-supurge/elektronik.webp", thumb: "images/projeler/slam-robot-supurge/elektronik-k.webp", alt: "Breadboard üzerinde step motor sürücüleri", caption: "Elektronik katı: step motor sürücüleri ve kablolama." },
      { src: "images/projeler/slam-robot-supurge/atolye.webp", thumb: "images/projeler/slam-robot-supurge/atolye-k.webp", alt: "Atölyede taşlama sırasında çıkan kıvılcımlar", caption: "Atölyede yapım aşaması." },
    ],
  },
  {
    slug: "robotik-kopek",
    world: {"toy": "dog", "bg": "#ff7a3d", "fg": "#14181a", "name": "Robot köpek", "line": "Sekiz servo, dört bacak, sıfır havlama.", "text": "Gövdesi 3D baskı, beyni ESP32, kumandası Wi-Fi. Havlamayı da eklerim bir gün.", "layout": "full"},
    title: "ESP32 Tabanlı Akıllı Robot Köpek",
    category: "elektronik",
    context: "Üniversite Projesi",
    status: "Tamamlandı",
    summary: "ESP32, PCA9685 ve 8 adet MG90S servo motor ile Wi-Fi üzerinden kontrol edilen dört ayaklı robotik platform.",
    technologies: ["ESP32", "PCA9685", "MG90S servo", "Wi-Fi", "3D baskı", "2× 18650 Li-ion", "DC-DC dönüştürücü"],
    image: "images/projeler/robotik-kopek.webp",
    imageAlt: "3D baskı gövdeli, dört ayaklı ESP32 robot köpeğin yandan görünümü",
    github: "",
    demo: "",
    details: [
      "ESP32 tabanlı dört ayaklı bir robotik platform geliştirildi. Servo motorların kontrolü, hareket mekanizması ve mikrodenetleyici tabanlı elektronik sistem üzerinde çalışıldı.",
      "Bacak hareketleri, PCA9685 PWM sürücü kartı üzerinden yönetilen 8 adet MG90S servo motorla sağlanıyor; robot Wi-Fi üzerinden kontrol ediliyor.",
      "Gövde ve bacaklar 3D baskıyla üretildi. Robot iki adet 18650 Li-ion pille besleniyor; servoların ihtiyaç duyduğu gerilim soğutuculu bir DC-DC düşürücü dönüştürücüyle sağlanıyor. Montajdan önce servolar breadboard üzerinde tek tek test edildi.",
    ],
    highlights: ["4 bacak · 8 servo", "Wi-Fi kontrol", "3D baskı gövde", "Pille çalışır"],
    gallery: [
      { src: "images/projeler/robotik-kopek/tamamlanmis.webp", thumb: "images/projeler/robotik-kopek/tamamlanmis-k.webp", alt: "Tamamlanmış robot köpeğin yandan görünümü", caption: "Tamamlanmış robot: 3D baskı gövde ve bacaklar, ayak eklemlerinde MG90S servolar." },
      { src: "images/projeler/robotik-kopek/yandan-acili.webp", thumb: "images/projeler/robotik-kopek/yandan-acili-k.webp", alt: "Robot köpeğin açılı görünümü; üstte PCA9685 sürücü, önde pil yuvası", caption: "Gövde üzerinde PCA9685 sürücü ve servo kabloları; önde 2 adet 18650 Li-ion pil yuvası." },
      { src: "images/projeler/robotik-kopek/ustten.webp", thumb: "images/projeler/robotik-kopek/ustten-k.webp", alt: "Robot köpeğin üstten görünümü: PCA9685 ve ESP32 gövdenin içinde", caption: "Üstten görünüm: 16 kanallı PCA9685 PWM sürücü ve ESP32; yanda DC-DC dönüştürücü ve pil yuvası." },
      { src: "images/projeler/robotik-kopek/elektronik.webp", thumb: "images/projeler/robotik-kopek/elektronik-k.webp", alt: "Gövdedeki ESP32, PCA9685 ve soğutuculu DC-DC dönüştürücü", caption: "Elektronik yerleşim: ESP32, PCA9685 ve soğutuculu DC-DC düşürücü dönüştürücü gövdeye monte edilmiş." },
      { src: "images/projeler/robotik-kopek/servo-testi.webp", thumb: "images/projeler/robotik-kopek/servo-testi-k.webp", alt: "Devrim Daşkıran montaj öncesinde MG90S servoları breadboard üzerinde test ediyor", caption: "Montaj öncesi test: 8 MG90S servo breadboard üzerinde bağlanıp multimetreyle kontrol ediliyor." },
    ],
  },
  {
    slug: "is-radar",
    world: {"bg": "#14181a", "fg": "#ffffff", "name": "AI Career Radar", "line": "İş ilanlarını benim yerime okuyan bot."},
    title: "AI Career Radar — İş İlanı Takip Botu",
    category: "yazilim",
    context: "Kişisel Proje",
    status: "Aktif kullanımda",
    cv: false, // CV PDF'ine girmez
    summary:
      "İş ilanlarını toplayan, şartlarını okuyup 100 üzerinden puanlayan ve uygun olanları Telegram'dan bildiren Python botu.",
    technologies: ["Python", "GitHub Actions", "Telegram Bot API", "Gemini API", "SQLAlchemy", "BeautifulSoup", "pytest", "Fernet şifreleme"],
    image: "images/projeler/is-radar.webp",
    imageAlt: "AI Career Radar akışı: topla, oku, puanla, bildir",
    github: "https://github.com/devrimdaskiran/is-radar",
    demo: "",
    details: [
      "Bot, özel sektör ve kamu ilan kaynaklarını gün boyu her 30 dakikada bir tarıyor. GitHub Actions üzerinde çalıştığı için bilgisayarın açık olması gerekmiyor.",
      "Her ilandan eğitim, bölüm, deneyim, askerlik ve ehliyet şartları çıkarılıyor. Zorunlu şartlar puandan ayrı değerlendiriliyor: karşılanmayan bir zorunlu şart varsa ilan, puanı ne olursa olsun bildirilmiyor. Kalanlar altı ağırlıklı ölçütle puanlanıyor.",
      "Depo herkese açık olduğu için kişisel profil ve kayıtlar şifreli saklanıyor, anahtar yalnızca GitHub Secrets'ta duruyor.",
    ],
    highlights: ["Bulutta kendi kendine çalışır", "Zorunlu şart kontrolü", "Şifreli kayıt", "Otomatik testler"],
  },
  {
    slug: "akilli-gunes-takip-paneli",
    world: {"toy": "gunes", "bg": "#a5dcf8", "fg": "#14181a", "name": "Güneş takip paneli", "line": "Güneş nereye, panel oraya.", "text": "2022’de lisede üç arkadaş yapıp TÜBİTAK 4006 Bilim Fuarı’nda sergiledik. Güneşi istediğin yere çek, panel peşinden gelsin.", "layout": "full"},
    title: "Akıllı Güneş Paneli Takip Sistemi",
    category: "elektronik",
    context: "Lise Projesi, TÜBİTAK 4006 (2022)",
    status: "Tamamlandı",
    summary: "Güneşi 4 ışık sensörüyle bulan ve paneli 3 servoyla ona çeviren, Arduino Uno tabanlı takip sistemi.",
    technologies: ["Arduino Uno", "4× LDR", "3× servo motor", "3B baskı", "C++"],
    image: "images/projeler/akilli-gunes-paneli.webp",
    imageAlt: "Bilim fuarı standında 3B baskı gövdeli güneş paneli, dişli taban ve proje panosu",
    github: "https://github.com/devrimdaskiran/akilli-gunes-paneli",
    demo: "",
    details: [
      "Dört ışık sensörü arasındaki fark, güneşin hangi yönde olduğunu gösteriyor. Arduino Uno bu farka bakıp paneli X, Y ve Z eksenlerindeki üç servoyla çeviriyor.",
      "Gövdeyi 3B yazıcıda bastık, tabanı dişlilerle döndürdük ve elle kontrol için bir kumanda ekledik. Proje 2022'de \"Işığı Takip Eden Robotik Kol\" adıyla TÜBİTAK 4006 Bilim Fuarı'nda sergilendi, TEKNOFEST başvurusunda da kullanıldı.",
      "Proje ekibi: Devrim Daşkıran, Ramazan Aka ve Ahmet Çoban. Danışman öğretmen: Mustafa Kartal. Ayvaz Burçkan Çok Programlı Anadolu Lisesi.",
      "Lisedeki orijinal kod kayıp. Aşağıdaki şemalar ve yazılım, aynı donanım düzeni için 2026'da yeniden hazırlandı ve simülasyonda test edildi.",
    ],
    galleryTitle: "Fotoğraflar ve şemalar",
    highlights: ["TÜBİTAK 4006 Bilim Fuarı", "3 eksen hareket", "4 LDR ile takip"],
    gallery: [
      { src: "images/projeler/akilli-gunes-paneli/bilim-fuari.webp", thumb: "images/projeler/akilli-gunes-paneli/bilim-fuari-k.webp", alt: "Bilim fuarı standı: güneş paneli, rüzgâr türbini maketi ve proje panosu", caption: "TÜBİTAK 4006 Bilim Fuarı, 2022. Fotoğraf: Ayvaz Burçkan ÇPAL Instagram hesabı." },
      { src: "images/projeler/akilli-gunes-paneli/panel-yakin.webp", thumb: "images/projeler/akilli-gunes-paneli/panel-yakin-k.webp", alt: "Güneş paneli, 3B baskı dişli taban ve Arduino bağlantıları", caption: "Panel, 3B baskı dişli taban ve elektronik." },
      { src: "images/projeler/akilli-gunes-paneli/baglanti.webp", thumb: "images/projeler/akilli-gunes-paneli/baglanti-k.webp", alt: "Arduino Uno, 4 LDR ve 3 servonun bağlantı şeması", caption: "Bağlantı şeması (2026 sürümü)." },
      { src: "images/projeler/akilli-gunes-paneli/mantik.webp", thumb: "images/projeler/akilli-gunes-paneli/mantik-k.webp", alt: "Dört sensörle güneşin yönünü bulma mantığı", caption: "Dört sensör ve gölgelikle güneşin yönü nasıl bulunuyor." },
      { src: "images/projeler/akilli-gunes-paneli/simulasyon.webp", thumb: "images/projeler/akilli-gunes-paneli/simulasyon-k.webp", alt: "Sanal bir günde güneş ve servo açıları grafiği", caption: "Simülasyon sonucu; gerçek ölçüm değildir." },
    ],
    // YouTube videosu: yalnızca video kimliğini yaz (youtu.be/BURASI)
    video: {
      youtube: "coYgVs55yGs",
      title: "Akıllı Güneş Paneli",
      caption: "Projenin tanıtım videosu (Mustafa Kartal'ın YouTube kanalında yayınlandı).",
    },
  },
  {
    slug: "damla-damla-gol-olur",
    world: {"toy": "damla", "bg": "#e6c48f", "fg": "#14181a", "name": "Damla Damla Göl Olur", "line": "Avucunla başla, gölle bitir.", "text": "Godot’ta yaptığım oyun tam olarak bu, sadece çok daha büyüğü: 150 seviye ve 5 milyar litrelik Hazar Gölü.", "layout": "full"},
    title: "Damla Damla Göl Olur",
    category: "oyun",
    context: "Kişisel Proje",
    status: "Geliştirme aşamasında",
    summary:
      "Avucunla su taşıyarak başlayıp pompa, boru ve otomasyon sistemleriyle koca bir göl doldurduğun 3B ilerleme oyunu.",
    technologies: ["Godot 4", "GDScript"],
    image: "images/projeler/damla-damla-gol-olur.webp",
    imageAlt: "Damla Damla Göl Olur oyunundan ekran görüntüsü: göl dolduğunda çıkan \"Damla damla göl oldu!\" ekranı",
    github: "",
    demo: "",
    details: [
      "Damla Damla Göl Olur, Godot 4 oyun motoruyla geliştirdiğim bir oyun projesi. Oyuncu başlangıçta çok küçük miktarlarda su taşıyarak işe başlar ve amacı zamanla bir göl oluşturmaktır.",
      "Oyun ilerledikçe kaşık, bardak, kova ve el arabası gibi taşıma araçlarının yanı sıra boru sistemleri, hidrofor ve otomasyon sistemleri gibi geliştirmeler açılır. Projenin amacı, su toplama ve göl oluşturma sürecini adım adım büyüyen bir ilerleme deneyimine dönüştürmek.",
      "Oyunda 150 seviye, teknoloji ağacı ve sekiz kategorili bir Su Dükkânı var. Haritalar 300 litrelik Küçük Gölet'ten 5 milyar litrelik Hazar Gölü'ne kadar uzanıyor. Android için test sürümleri de hazırlandı.",
    ],
    cv: false,
    highlights: ["150 seviye", "Teknoloji ağacı", "8 kategorili dükkân", "Su çarkı, pompa ve boru hatları"],
    gallery: [
      { src: "images/projeler/damla-damla-gol-olur/gol-doldu.webp", thumb: "images/projeler/damla-damla-gol-olur/gol-doldu-k.webp", alt: "Oyunda göl tamamen dolduğunda çıkan Damla damla göl oldu ekranı", caption: "Göl tamamen dolduğunda: seviye 34, 12.000 L/sn otomasyon; arkada su çarkları, şelale ve boru hatları." },
      { src: "images/projeler/damla-damla-gol-olur/seviye-150.webp", thumb: "images/projeler/damla-damla-gol-olur/seviye-150-k.webp", alt: "Oyunda en yüksek seviye olan 150'de Hazar Gölü haritası, zincirli kovalı bant ve su çarkları", caption: "Son seviye (150): Hazar Gölü haritasında 5 milyar litrelik göl, 17.400 L/sn otomasyon; zincirli kovalı bant, su çarkları, şelale ve boru hatları." },
      { src: "images/projeler/damla-damla-gol-olur/su-dukkani.webp", thumb: "images/projeler/damla-damla-gol-olur/su-dukkani-k.webp", alt: "Oyundaki Su Dükkânı ekranı: el ekipmanları, taşıma, kanallar, pompa ve otomasyon kategorileri", caption: "Su Dükkânı: önce teknoloji ağacından açılır, sonra satın alınır ve yükseltilir. Büyük kova, bidon, su fıçısı gibi kaplar; pompa, boru ve otomasyon kategorileri." },
    ],
  },
  {
    slug: "lumivane",
    world: {"toy": "lumivane", "bg": "#251748", "fg": "#ffffff", "name": "Lumivane", "line": "Işığa tutun. Rüzgârı bırak.", "text": "Telefonu eğerek oynanan bir gökyüzü oyunu yaptım. Dev taş adaların arasında ışıktan ipler gerili; kopuk yerleri süzülerek geçiyorsun.", "layout": "full"},
    title: "Lumivane",
    category: "oyun",
    context: "Kişisel Proje",
    status: "Geliştirme aşamasında",
    summary:
      "Telefonun eğimiyle kontrol edilen 3B gökyüzü oyunu: ışık iplerinin üzerinde bir ışık yelkeni uçuruyorsun.",
    technologies: ["JavaScript", "three.js", "WebAudio", "Android (Java, WebView)"],
    image: "images/projeler/lumivane.webp",
    imageAlt: "Lumivane oyununun dört bölümünden yan yana ekran görüntüleri",
    github: "",
    demo: "",
    details: [
      "Lumivane, güneşin hiç tam batmadığı bir gökyüzünde geçiyor. Taş adaları birbirine bağlayan ışık ipleri sönmek üzere; bir ipi baştan sona sürdüğünde ip yeniden tutuşuyor.",
      "Telefonu sağa sola yatırınca yön değişiyor, öne eğince araç hızlanıyor, geri çekince yavaşlıyor. İki başparmağın ekrandayken ipe kenetlisin; kaldırınca ipi bırakıp süzülüyorsun. Kopuk iplerin üzerinden böyle geçiliyor.",
      "Beş bölüm ve sürüşü birbirinden farklı sekiz araç var: Işık Yelkeni, Hover Araba, Manyetik Tren, Işık Küresi, Kâğıt Turna, Nabız Motoru, Rüzgâr Sörfü ve Gök Balinası. Jiroskopu olmayan telefonlar için dokunmatik kontrol de var, oyun Türkçe ve İngilizce.",
    ],
    cv: false,
    highlights: ["5 bölüm", "8 araç", "Günlük görevler", "14 başarım", "İnternetsiz oynanır"],
    galleryTitle: "Oyundan görüntüler",
    gallery: [
      ["safak-kiyisi", "Şafak Kıyısı: ilk bölüm, pembe bir gün doğumu."],
      ["ruzgar-tezgahi", "Rüzgâr Tezgâhı: kopuk ipler ve yan rüzgâr."],
      ["prizma-oyugu", "Prizma Oyuğu: ip ikiye ayrılıyor, araç Manyetik Tren."],
      ["burgu", "Burgu: kendi etrafında dönen ip, araç Işık Küresi."],
      ["dokumacinin-kalbi", "Dokumacının Kalbi: ip arkandan çözülüyor, yavaşlarsan yakalıyor."],
      ["garaj", "Garaj: araçların hız, çeviklik, süzülme ve dayanıklılık değerleri."],
    ].map(([n, caption]) => ({ src: `images/projeler/lumivane/${n}.webp`, thumb: `images/projeler/lumivane/${n}-k.webp`, alt: `Lumivane ekran görüntüsü. ${caption}`, caption })),
    challenges: [
      { problem: "Bir bölümde geçilmesi imkânsız bir yer kalırsa oyuncu bunu kendi hatası sanar.", solution: "Her bölümü önce bir otopilot oynuyor. Hiç hasar almadan ve düşmeden bitiremiyorsa o bölüm testten geçmiyor." },
      { problem: "Dönen kristaller dar ipin ortasındayken yanından geçecek yer neredeyse kalmıyordu.", solution: "Kristaller yana kaydırıldı ve yavaşlatıldı. Artık bir tarafta her zaman güvenli bir şerit var." },
      { problem: "Bazı tarayıcı sürümlerinde sensör izni gelmeyince eğim kontrolü sessizce ölüyordu.", solution: "Sensör artık her durumda dinleniyor; çalışıp çalışmadığına gelen veriye bakılarak karar veriliyor." },
    ],
  },
  {
    slug: "kac-kaydirdin",
    world: {"toy": "kaydir", "bg": "#9addf1", "fg": "#35221b", "name": "Kaç Kaydırdın?", "line": "Kendi kuyunu kazıyorsun", "text": "TikTok, Instagram ve YouTube’da günde kaç kez kaydırdığını sayan bir Android uygulaması yaptım. Sen kaydırdıkça köstebek Kazım derine iniyor. Bu siteyi gezerken de kazıyordu.", "layout": "split"},
    title: "Kaç Kaydırdın?",
    category: "yazilim",
    context: "Kişisel Proje",
    status: "Geliştirme aşamasında, test sürümü v0.10.0",
    summary:
      "TikTok, Instagram ve YouTube gibi uygulamalarda gün içinde kaç kez kaydırdığını sayan ve hedefini aşınca seni sesli uyaran Android uygulaması.",
    technologies: ["Java", "Android SDK", "AccessibilityService", "Android Canvas", "Piper (seslendirme)"],
    image: "images/projeler/kac-kaydirdin.webp",
    imageAlt: "Kaç Kaydırdın uygulamasından dört ekran: günlük sayaç, Yeter artık uyarısı, haftalık kazı raporu ve Kuyudan çık oyunu",
    github: "",
    demo: "",
    details: [
      "Günlük hedefini ve uyarı aralığını sen seçiyorsun. Gün boyunca küçük bir sayaç ekranda duruyor; kaydırdıkça köstebek Kazım kuyusunu derinleştiriyor, belirlediğin aralıkta da karşına çıkıp seni sesli uyarıyor. Günü hedefini aşmadan bitirirsen bahçende bir lale açıyor.",
      "Uygulama, erişilebilirlik izniyle Android’in kaydırma bildirimlerini dinliyor. Video uygulamalarında bir videodan ötekine geçişi, X ve Reddit gibi akışlarda kaydırmayı sayıyor. Ekrandaki yazıları ve görüntüyü okumuyor. İnternet izni yok, veriler telefonda kalıyor.",
      "İçinde bir de mini oyun var: lav yükselmeden Kazım’ı yüzeye çıkarıyorsun. O da bağımlılık yapmasın diye günde 5 turla sınırlı; önceki gün hedefinde kalan 3 tur daha kazanıyor. Karakteri, sahneleri ve oyunu Android Canvas ile kodla çizdim, dış kütüphane kullanmadım.",
    ],
    cv: false,
    highlights: ["Ekranda duran sayaç", "12 sesli çıkartma, kendininkini de ekleyebilirsin", "Haftalık rapor", "Lale bahçesi ve rozetler", "40 bölümlük mini oyun"],
    galleryTitle: "Uygulamadan görüntüler (örnek verilerle)",
    gallery: [
      ["bugun", "Bugün: kaydırma sayısı, kuyunun derinliği ve günlük hedef."],
      ["uyari", "Uyarı: hedef dolunca Kazım karşına çıkıyor."],
      ["rapor", "Kazı raporu: haftanın her günü bir kuyu, hedefin altında kalan gün lale açıyor."],
      ["bahce", "Bahçe: hedefte kalınan günler, seri ve takvim."],
      ["cikartmalar", "Sesli çıkartmalar: uyarıda konuşan Kazım’lar; kendi görselini ve sesini de ekleyebiliyorsun."],
      ["oyun", "Kuyudan çık: taşlarla Kazım’a yeni başlıklar alınan mini oyun."],
    ].map(([n, caption]) => ({ src: `images/projeler/kac-kaydirdin/${n}.webp`, thumb: `images/projeler/kac-kaydirdin/${n}-k.webp`, alt: `Kaç Kaydırdın ekran görüntüsü. ${caption}`, caption })),
    challenges: [
      { problem: "Yanlış sayıyordu: YouTube menüsünde gezinmek sayıyı artırıyor, Shorts’ta aynı videodayken bile sayı yükseliyordu.", solution: "Sayım baştan yazıldı; artık yeni videoya geçilip hareket durunca 1 artıyor. Menü, yorum ve yarım kaydırmalar eleniyor. Kural 16 senaryoyla sınandı." },
      { problem: "İlk tasarımdaki beyin karakteri benzer bir uygulamayı andırıyordu.", solution: "Karakter tamamen kaldırıldı. Yerine “kendi kuyunu kazıyorsun” fikri, köstebek Kazım ve lale bahçesi tasarlandı." },
      { problem: "Xiaomi telefonda uygulama son kullanılanlardan silinince sayaç duruyordu.", solution: "Açılışta ve güncellemede durumu denetleyen bir kontrol ile kapanınca haber veren bir bildirim eklendi. Kalıcı çözüm üzerinde çalışıyorum." },
    ],
  },
  {
    slug: "musicai",
    world: {"bg": "#5b35d5", "fg": "#ffffff", "name": "MUSİCAİ", "line": "Haftada iki şarkı yapıp onayımı bekleyen bot."},
    title: "MUSİCAİ — Yapay Zekâ ile Şarkı Üretim Hattı",
    category: "yazilim",
    context: "Kişisel Proje",
    status: "Aktif kullanımda",
    cv: false,
    summary:
      "Haftada iki kez Türkçe şarkı sözü, müzik, kapak ve video üreten; Telegram'dan onay alınca yayına hazırlayan otomasyon.",
    technologies: ["Python", "GitHub Actions", "ACE-Step 1.5", "Gemini API", "FFmpeg", "Telegram Bot API"],
    image: "images/projeler/musicai.webp",
    imageAlt: "MUSİCAİ akışı: söz, müzik, video, onay",
    github: "https://github.com/devrimdaskiran/musicai",
    demo: "",
    details: [
      "Sözleri yapay zekâ yazıyor, kod denetliyor: yasaklı kelimeler, eski şarkılarla tekrar, hece ölçüsü ve şarkı yapısı kontrol ediliyor. Kurala uymayan sözler modele düzelttiriliyor.",
      "Müzik, açık kaynaklı ACE-Step 1.5 modeliyle ekran kartı olmadan GitHub'ın sunucularında üretiliyor. Ardından kapak, tam video ve dikey kısa video hazırlanıyor.",
      "Hiçbir şarkı onaysız yayınlanmıyor: sonuç Telegram'a geliyor, onaylanırsa yapay içerik etiketiyle yükleniyor.",
    ],
    highlights: ["Uçtan uca otomasyon", "Kodla söz denetimi", "İnsan onayı", "Açık kaynak model"],
  },
];

/* Yakında Play Store'da. slug varsa proje sayfasına bağlanır. Yayınlanınca "play" alanına mağaza adresini yaz. */
export const apps = [
  { name: "Damla Damla Göl Olur", slug: "damla-damla-gol-olur", icon: "images/projeler/damla-damla-gol-olur/simge.webp", text: "Avucunla su taşıyarak başla, koca bir göl doldur.", play: "" },
  { name: "Lumivane", slug: "lumivane", icon: "images/projeler/lumivane/simge.webp", text: "Telefonu eğ, ışık iplerine tutun, boşlukların üstünden süzül.", play: "" },
  { name: "Kaç Kaydırdın?", slug: "kac-kaydirdin", icon: "images/projeler/kac-kaydirdin/simge.webp", text: "Gün içinde kaç kez kaydırdığını say, hedefini aşmazsan lale açsın.", more: "Nasıl çalışıyor?", play: "" },
];

/* Oyunlar: dosyaları public/oyunlar/<slug>/ altında durur, olduğu gibi yayınlanır. */
export const games = [
  {
    slug: "gaziantep-3d",
    name: "Gaziantep 3D",
    text: "Gaziantep, gerçek haritasından kurulmuş 3D bir şehir olarak. Kaleyi ve çarşıyı gez, kafeye girip kahve iç, kuryelik yap, otobüse ve tramvaya bin, hayvanat bahçesini dolaş.",
    note: "Geliştirmesi sürüyor. Yanlış gördüğün yeri oyunun içindeki Hata bildir düğmesinden yaz. En rahatı bilgisayarda oynamak, telefonda da açılır.",
    alt: "Oyundan bir görüntü: sırtında kurye çantası olan karakter, karşısında Gaziantep Kalesi, kale eteğinde dükkânlar ve yürüyen insanlar",
  },
  {
    slug: "can",
    name: "Çan açık dünya",
    text: "Çanakkale’nin Çan ilçesi, gerçek haritasından kurulmuş 3D bir oyun olarak. Yakup Power ile çarşıyı gez, araba ya da motor sür, kuryelik ve taksicilik yap, stadyumda maç izle.",
    note: "Geliştirmesi sürüyor. Oyunun içindeki Geri bildirim düğmesinden yaz, ona göre düzeltelim. En rahatı bilgisayarda oynamak, telefonda da açılır.",
    alt: "Oyundan bir görüntü: cübbeli karakter Çan meydanında, karşıda renkli apartmanlar ve dükkânlar",
  },
];
