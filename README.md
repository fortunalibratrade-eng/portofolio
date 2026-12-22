# Zainal Parhan — Portofolio 3D

Portofolio interaktif berbasis Three.js. Tanpa build step, siap GitHub Pages.

## Struktur
```
index.html          kerangka, importmap Three.js, HUD, drawer, panel kamera
css/style.css       seluruh gaya
js/main.js          entry: input, loop render, boot
js/data.js          SEMUA konten (PRESETS, DATA, daftar KKL) — edit di sini
js/scene.js         renderer, kamera, kontrol, cahaya
js/environment.js   langit shader, kolam pantul, batu, lentera, kunang-kunang, foto 360
js/treeBuilder.js   inti cahaya + akar meruncing
js/labels.js        label DOM yang mengikuti posisi 3D
js/nav.js           pohon folder/file, kamera terbang, tombol kembali
js/ui.js            kartu detail, breadcrumb, lightbox, menu kembali, hash URL
js/audio.js         efek suara prosedural
js/intro.js         timeline intro sinematik (pulau & gerbang bangkit, jembatan, runtuh)
js/intro-assets.js  aset 3D intro: pulau karang, gerbang batu, jembatan modular
js/debris.js        partikel reruntuhan, percikan, riak, kabut (di-pool, dibuang setelah intro)
js/fullscreen.js    mode layar penuh
js/gesture.js       kontrol tangan lewat kamera (opsional)
js/util.js          helper kecil bersama
js/mountains.js     pegunungan: medan tinggi berpunggungan dengan salju dan warna per titik
js/sky.js           bintang nyata (RA/Dek), 12 rasi zodiak, Orion, bintang jatuh, bulan memudarkan bintang
js/quality.js       tingkat kualitas Rendah/Sedang/Tinggi, deteksi perangkat, dan governor FPS
js/post.js          bloom, vignette, dan butiran film (pasca-pemrosesan)
js/textures.js      tekstur PBR prosedural: peta normal, dinding batu, plaza, air
js/fish.js          ikan melompat: arwana, ikan mas, koi, cupang
js/look.js          menengadah ke langit lewat seret (menyatu dengan orbit) + penggeser waktu langit
js/birds.js         kawanan burung di Senja dan Fajar
js/layout.js        sudut tata letak bersama (pulau, titik pendaratan jembatan)
js/lantern.js       lentera berkerangka (platform dan jembatan)
js/guide.js         petunjuk bertahap dan panel bantuan
assets/backgrounds_360/   malam-360.jpg, senja-360.jpg, fajar-360.jpg (opsional)
memories/kkl/             salinan lokal foto: <nama>-<divisi>.png, contoh zainal-humas.png
```

## Menjalankan lokal
Modul ES tidak jalan lewat `file://`. Dari folder ini:
```
python3 -m http.server 8000
```
lalu buka **http://localhost:8000** (bukan 0.0.0.0 — kamera hanya diizinkan di localhost/HTTPS)

## Deploy
Push ke `main`, lalu Settings → Pages → Deploy from a branch → `main` / root.

## Menambah konten
Di `js/data.js`. Node yang punya `children` (atau `items`) = folder, yang tidak punya = file.
```js
{id:"acara", code:"Folder", title:"Dokumentasi Acara", children:[
  {id:"a1", code:"Foto", title:"Pembukaan", desc:"…", img:"memories/kkl/a1.png", tags:["KKL"]}
]}
```
Foto dengan `imgLocal` otomatis dipakai bila link ImgBB gagal.

## Kontrol tangan (fase 1)
Tombol "Tangan" di pojok kanan atas. Telapak terbuka: putar dan zoom. Cubit jempol-telunjuk: klik. Kepalan 0,7 detik: kembali satu langkah.
Memakai MediaPipe dari CDN (jsDelivr + storage.googleapis.com). Video diproses di perangkat. Perlu HTTPS atau localhost.

## Intro sinematik
Alur: loading → tombol masuk layar penuh → pulau & gerbang bangkit dari air → ketuk **Masuk** → jembatan terbentang → kamera melintas → jembatan roboh → kamu tiba di platform.
- Lewati lewat tombol **Lewati intro** di kanan bawah.
- Otomatis dilewati bila URL memuat `#...` (link langsung), `?intro=0`, atau sistem meminta gerakan dikurangi.
- Posisi gerbang diatur oleh `GATE_DIST` dan `DIR` di `js/intro-assets.js`.

## Langit dan suasana
- **Menengadah:** tidak ada mode atau sudut khusus. Seret ke atas melewati horizon dan pandangan naik ke langit; seret ke bawah untuk kembali. Penggeser **Putar waktu langit** muncul otomatis saat menengadah.
- **Rasi bintang:** bintang memakai koordinat nyata (lintang -6,4°). Nama rasi tidak ditulis; **ketuk sebuah bintang** untuk melihat nama dan garisnya. Aries paling terang dan berhalo emas.
- **Tiga suasana** (Malam, Senja, Fajar) berganti dengan transisi halus: matahari terbit/terbenam, bulan turun/naik, awan, kabut, burung, kabut air, dan suara (jangkrik di malam, kicau burung di senja/fajar). Bintang jatuh muncul sesekali di malam hari.

## Kualitas dan perangkat
Tombol **Kualitas** (kanan atas) memilih Otomatis, Rendah, Sedang, atau Tinggi; halaman dimuat ulang setelah diganti dan intro dilewati sekali.
- **Otomatis** membaca GPU, jenis layar, RAM, dan inti CPU; bila FPS terus rendah, kualitas turun bertahap saat berjalan (resolusi, bloom, pantulan air, bayangan).
- **Rendah:** tanpa pantulan air, bayangan, atau bloom; tekstur 256 px, gunung dan batu lebih ringan. **Sedang:** pantulan air setengah resolusi, bayangan 1024, bloom. **Tinggi:** pantulan 70%, bayangan 2048, bloom penuh, tekstur 1024, sudut balok membulat.

## Realisme
Batu memakai peta normal dan roughness sungguhan (hasil peta tinggi), plaza melingkar dari cincin batu kali, balok bersudut membulat, batu karang halus dengan lapisan dan lumut, air bernormal bergerak dengan kilau bulan/matahari, bayangan lunak, bloom, serta ikan yang sesekali melompat dari air.
