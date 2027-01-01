# Gaziantep 3D

Şahinbey ve Şehitkamil'i gerçek coğrafi veriyle tarayıcıda gezdiren 3D şehir. Oyun `sehir` bölgesini açar: iki ilçenin kentsel alanı ve çevre köyler tek dünya, 25 x 27,5 km. `merkez` kale çevresindeki ilk küçük denemedir, yalnız ayarı durur.

## Çalıştırma
```
npm install
npm run dev            # geliştirme
npm run build          # dist/ klasörüne yayın sürümü
npx vite preview --port 4199 &
node tests/tarayici.mjs yuru   # araba, cadde, taksi, trafik, arayuz, mobil, isik, gbasiz, gez, yaya, yakin, araclar, isiklar, carpma, yuk, ag, ses, hat, gorev, tabela
node tests/acilis.mjs
```
Yeni senaryolar: `is` (kuryelik ve kapı), `ic` (bina içleri, `TUR=kafe,okul`), `otobusyolcu`. Görüntü için: `bak`, `kapibak`, `parkbak`.

Testler Chrome ister (`CHROME` ortam değişkeni yolu verir). `npm run dev` ve `build` için hazır dünya dosyaları depoda; veriyi yeniden üretmek gerekmez.

## Yeni bölge üretmek
Python: numpy, scipy, shapely, pyproj, pyarrow, rasterio, pillow.
```
python3 tools/indir.py merkez   # ham veriyi data/merkez/ içine indirir
python3 tools/uret.py merkez    # client/public/world/merkez/ dosyalarını yazar
```
Bölge ayarı `tools/regions/merkez.json`. `chunks` sınırını büyütmek bölgeyi genişletir; sonra indir.py ve uret.py yeniden çalıştırılır (15x15 parça yaklaşık 4 dakika). Oyun kodu değişmez: çevredeki 250 m'lik parçaları yükler, uzaktakileri bellekten atar. Parçalar 3x3'lük `p*_*.json` dosyalarında durur, her satırda bir parça.

`tools/trafik.py` yol ağından trafik şeritlerini ve kavşak dönüşlerini çıkarır (`trafik.json`).

`tools/otobus.py <gtfs klasörü>` belediyenin GTFS verisini bu şeritlere oturtur (`hatlar.json`). Şerit numaralarına bağlıdır: `trafik.json` yenilenirse o da yeniden çalıştırılır.

`tools/tramvay.py <gtfs klasörü>` tramvay hatlarını üretir. `birlestir` klasörü baştan yazdığı için sonra sırayla otobus.py ve tramvay.py çalıştırılır.

`tools/hayvan3d/doku.py` ve `cevir.mjs`: 0 A.D. hayvanlarını `data/hayvan/` içinden oyunun biçimine çevirir.

`sunucu/bildirim.php`: "Hata bildir" tuşunun alıcısı. Adres `client/public/ayar.json` içinde; başka bir adres de yazılabilir.

Bütün şehir tek seferde belleğe sığmaz, karolarla üretilir:
```
python3 tools/sehir.py sehir hazirla     # ham veriyi karolara böler
python3 tools/sehir.py sehir karo        # her karoyu uret.py ile üretir (istenirse: karo i,j)
python3 tools/sehir.py sehir birlestir   # client/public/world/sehir/
```
Ayar `tools/regions/sehir.json`: sınır, başlangıç yerleri ve `carsi` (yaya çarşısı olan sokaklar).
`tools/insan.py` insanları üretir (`client/public/figur/insan.json`, üç ayrıntı kademesi). Önce MakeHuman deposundaki `makehuman/data` altından `3dobjs`, `rigs`, `targets`, `eyes` klasörlerini `data/insan/` içine koy. Hızlı önizleme: `node tests/vitrin/cek.mjs insan|araba <ad> '{}'`.
`tools/figurler.py` ve `tools/yontu.py` hayvan ve heykel modellerini (`client/public/figur/`), `tools/hayvanat.py` hayvanat bahçesi yerleşimini üretir.

## Siteye koymak
`npm run build && node tools/site.mjs <devrimdaskiran.github.io yolu>` oyunu `public/oyunlar/gaziantep-3d/` içine yazar; site deposu `main`e gönderilince kendisi yayınlar.

## Yapı
- `tools/`: veri indirme ve parça üretimi
- `shared/types.ts`: dosya biçimi ve oyuncu durumu (`Pose`, çok oyunculu sürümde ağdan gidecek olan)
- `client/src/world/`: arazi, bina, malzeme, parça yükleme, çarpışma
- `client/src/game/`: oyuncu, kamera, otomobil, taksi, trafik, girdi
- `client/src/ui/`: menü, harita, arama, paneller

Veri, lisans ve tahminler: [docs/VERI.md](docs/VERI.md).
