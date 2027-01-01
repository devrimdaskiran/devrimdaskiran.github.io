# Gaziantep 3D kaynak kodu

Oyunun yayındaki hâli bu deponun `public/oyunlar/gaziantep-3d/` klasöründedir. Bu klasör onun kaynak kodudur.

Şehir verisi, dokular, modeller ve sesler iki kez durmasın diye burada yoktur. Çalıştırmak için önce yayındaki klasörden alın:

```
cd kaynak/gaziantep-3d
mkdir -p client/public
cp -r ../../public/oyunlar/gaziantep-3d/{doku,figur,ses,world} client/public/
echo '{}' > client/public/ayar.json
npm install
npm run dev
```

Derleyip siteye koymak için: `npx vite build && node tools/site.mjs ../..`

Veri kaynakları ve lisanslar `docs/VERI.md` dosyasındadır. Bina yükseklikleri CC BY-NC lisanslıdır, bu veriyle oyun ticari olarak kullanılamaz.
