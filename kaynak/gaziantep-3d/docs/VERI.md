# Veri, lisans ve tahminler

| Kaynak | Kullanım | Lisans |
|---|---|---|
| OpenStreetMap (Overture 2026-12-16.0 üzerinden) | yol, bina izi, dere, demiryolu, mahalle | ODbL, "© OpenStreetMap contributors" yazılmalı; türetilen veri tabanı paylaşılırsa ODbL kalır |
| Microsoft ML Buildings (Overture içinde) | OSM'de olmayan 14.772 bina izi | ODbL |
| Overture Places | işletme ve yer adları | CDLA Permissive 2.0 |
| GlobalBuildingAtlas LoD1 | bina yüksekliği | **CC BY-NC 4.0, ticari kullanılamaz** |
| Copernicus DEM GLO-30 | arazi | ücretsiz, kaynak yazısı zorunlu |
| Sentinel-2 L2A (2026-07-13) | yeşil alan | ücretsiz, "Contains modified Copernicus Sentinel data 2026" |
| three.js / n8ao / Barlow | çizim / ortam gölgesi / yazı tipi | MIT / CC0 / SIL OFL |

Ticari sürüm için `client/public/world/*/yukseklik-gba.json` silinir. Oyun dosya yokken de açılır ve yüksekliği taban alanından tahmin eder.

## Tahmin edilenler
- Kat sayısı: 206.632 binanın yalnız 603 tanesinde haritada yazıyor. Diğerleri GBA yüksekliğinden, o da yoksa taban alanından.
- Yol ve kaldırım genişliği: yol sınıfından ve iki yandaki bina aralığından.
- Cephe, renk, pencere, balkon, dükkân görünümü; minare yeri; kalenin sur yüksekliği, burçları, kapısı.
- Yayalar: yürüyüş çizgileri yol ve kaldırım verisinden üretilir (tools/yaya.py, yaya.json); kalabalık, giysi ve davranış tahmin.
- Dükkân ve oda içleri gölgelendiricide çizilen derinlik izlenimidir. Kaldırım babası, çöp kutusu ve bank yerleri tahmin.
- Trafik: yol ağı, tek yönler ve kavşaklar haritadan. Yoğunluk, şerit yeri, hız ve kavşak önceliği tahmin. Trafik ışığı haritada kayıtlı değil; ana yol kesişimlerine kural ile konur (client/src/game/signals.ts). Otobüs hatları için aşağıdaki maddeye bak. Karşılıklı iki aracın sığmadığı dar sokakları iki yön sırayla kullanır.
- Lamba, duran araç ve tek tek ağaç konumu (ağaçlı alan Sentinel-2 yeşilliğinden).
- Atatürk Anıtı: Maarif Meydanı, heykeltıraş Nusret Suman, 1967 (haberler.com). Atlı duruş, kaide ve yön elle modellendi.
- Otobüs hatları ve duraklar: Gaziantep Büyükşehir Belediyesi, Gaziantep Açık Veri Portalı, "Toplu Ulaşım GTFS Verileri", Gaziantep Açık Veri Lisansı (https://acikveri.gaziantep.bel.tr/license, kaynak gösterilir). `tools/otobus.py` ile `hatlar.json`: 153 hat, 1.987 durak; 7.531 km güzergâhın 6.427 km'si yollarla eşleşti. Sefer saatleri, kulübe biçimi ve bekleyenler tahmin. GTFS içindeki places.txt kişi adı içerdiği için kullanılmaz.
- Zemin, duvar, yaprak dokuları: Poly Haven ve ambientCG, CC0 (`tools/doku.py`). Sesler: Kenney, OpenGameArt, Freesound FSD50K, CC0 (`tools/ses.py`).
- İnsan bedenleri: MakeHuman temel ağı, biçim hedefleri ve iskelet ağırlıkları, CC0 (`tools/insan.py`). Kıyafet, saç, örtü elle (`tools/insan_giysi.py`). Araç gövdeleri tümüyle kodla (`client/src/world/araba.ts`), marka modeli kullanılmadı.
- Sokak tabelaları: adlar haritadan, direklerin yeri kuralla (client/src/world/tabela.ts). Görev yerleri haritadaki mekânlardan (client/src/game/gorev.ts), süre hesapla.
- Kalenin içi ve savunma salonu: düzen tahmin; panolardaki tarihler kureansiklopedi.com Antep Savunması maddesinden.
- Hayvanat bahçesi: sınır haritadan, türler kureansiklopedi.com maddesinden; padok yerleri tahmin.
- Çarşı tezgâhları, masalar: dükkân adından ve türünden kuralla (client/src/world/stalls.ts).

- Tramvay: hat ve duraklar GTFS'ten, raylar haritadan (`tools/tramvay.py` -> `tramvay.json`). Araç biçimi, direkler, hız ve sıklık tahmin.
- Şahinbey Millet Camii: taban izi haritadan; 34 m kubbe, 76 m yükseklik, 4 x 107,1 m ve 2 x 91 m minare [KÜRE Ansiklopedi](https://kureansiklopedi.com) maddesinden. Kütle düzeni, süsleme ve iç mekân tahmin. Millet Kütüphanesi: iz gerçek, biçim tahmin (`client/src/world/yapilar.ts`).
- Kurum binaları: ad, yer ve taban gerçek; cephe, giriş, tabela ve bayrak kuralla (`buildings.ts`, `q` alanı).
- Hayvanlar: 0 A.D. (https://github.com/0ad/0ad), Wildfire Games, **CC BY-SA 3.0**. `client/public/figur/hayvan3d.bin` ve `kopek3d.bin` dönüştürülmüş uyarlamadır ve aynı lisansla kalır. Kedi ve devekuşu elle. Türler KÜRE Ansiklopedi ve NTV haberinden; tavus kuşu ve sayılar temsilî.
- Yol ayıklama: binanın içinden geçen adsız/servis/yaya yolları kesildi, ana yolun üstündeki adsız küçük bina izleri çıkarıldı (`tools/sehir.py ayikla`): 1.638 yol kesildi, 689 yol ve 180 bina izi çıkarıldı.

## Bilinen eksikler
177 tünel parçası ve 34 yaya üst geçidi çizilmez, 284 köprü zemindedir. Bölgede adı olan 1.081 cadde ve sokak var; kapı numarası yok. Bazı işletme adları kaynakta bozuk yazılmıştır.

Biga (ShortsAlpha/biga-web) yalnız fikir olarak incelendi; lisans dosyası olmadığı için kodu ve modelleri kullanılmadı. Google içeriği kullanılmadı.

## Dokuzuncu sürüm
- Bina içleri (`client/src/world/icmekan.ts`): yerin adı, türü ve kapının yeri haritadan; oda düzeni, eşya, çalışanlar ve fiyatlar tahmin. Gerçek iç mekân fotoğrafı kullanılmadı.
- Kuryelik (`client/src/game/kurye.ts`): alınan ve gidilen yerler haritadaki gerçek adlar; ücret, süre ve para oyun içidir, `localStorage` içinde durur.
- Parklar (`client/src/world/park.ts`): yeşil alan gerçek, içindeki oyun alanı, çardak, havuz ve çiçek tahmin.
- Hayvanat bahçesi: 325 tür, 7.100 hayvan, 82 tür balık, 30 m kuş kafesi bilgileri kureansiklopedi.com'dan; oyunda 17 tür ve kuşlar ve yaklaşık 170 hayvan var, yerleri tahmin.
- Millet Kütüphanesi: yaklaşık 40.000 m², titanyum çatı ve güneş panelleri haberlerden (trthaber.com, haberler.com); cephe ve iç düzen tahmin.

## Onuncu sürüm

- Stadyum elle kuruldu (`world/stadyum.ts`): yeri ve tabanı haritadan; tribün, çatı, tünel, saha ve tabelalar tahmin. Top, kaleci ve gol oyunu `game/futbol.ts`.
- Otogar peronları, havalimanı apronu, uçaklar ve kontrol kulesi (`world/ulasim.ts`, `landmarks.ts`) tahmin. Terminal ve otogar binalarının izi ile adı haritadan. Uçaklar gerçek bir şirketin boyasını taşımaz.
- Apartman bahçeleri, açık otoparklar ve yeşil adalar (`world/bahce.ts`) üretilir: yalnız haritada boş görünen şehir zeminine, yol ve kapı önü açık kalacak biçimde konur.
- Yolcu taşıma işi (`game/kurye.ts`): alınan ve bırakılan yerlerin adı haritadan, yolcu ve ücret oyun içindir.
- Başlangıç noktalarının bir bölümü elle, kapıyı görecek yere alındı (`tools/regions/sehir.json`).

## On birinci sürüm

- Sıva dokusunun lekesi azaltıldı, boya renkleri soldurulup yumuşatıldı; balkonlar yan cephelere de geldi. Hepsi tahmindir, binanın gerçek cephesi değildir.
- Bordür taşları, yaprakların güneşe karşı beyazlaması ve kameranın duvara girmesi düzeltildi. Yokuşta yere değen balkonlar konmaz.
- Trafik: dönüşten hemen sonra kırmızı ışık varsa araç kavşağa girmeden bekler; arkadaki araç kavşak hakkını tutup öndekini kilitleyemez; dar köşede değip kalan iki araçtan biri kaldırılır. Köşe dönüşlerinde araçlar hâlâ arada bir birbirine kısa süre değebilir.
