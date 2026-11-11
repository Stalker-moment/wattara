# Wattara — eksperimen listrik kos

Salinan pengembangan dari `../web-alin-kos`. Folder sumber, server backend, dan direktori referensi tidak diubah. Salinan tidak membawa `.git`, `.next`, atau dependency lama; dependency dipasang sendiri.

## Menjalankan

```powershell
cd C:\MyProject\TOPS-GARDEN\web-alin-kos-test
npm install
npm run dev
```

Buka http://localhost:3001/realtime. Port uji 3001 terpisah dari versi asli.

Koneksi tetap memakai sensor dan API kos yang sama. Kredensial salinan dipindahkan ke `.env.local` (diabaikan Git), hanya dibaca server melalui `PZEM_AUTH_TOKEN`. Jika token kedaluwarsa, perbarui nilai tersebut lalu restart server. Jangan mengirim token melalui URL browser. Tidak ada perubahan atau deploy ke backend.

## Penyebab indikator lama keliru

- Realtime lama adalah aturan ambang daya, bukan inferensi NMF: `p >= 35` menyalakan kipas, `p >= 68` laptop, `p >= 80` HP. Setrika otomatis memenuhi semuanya.
- Pompa dipaksa aktif pada setiap pembacaan, termasuk saat tidak ada konsumsi.
- Basis H historis berubah selama optimasi tanpa data berlabel sehingga kolom dapat kehilangan identitas alat. Inisialisasi nol juga mengunci aktivasi dalam multiplicative updates.
- Baris setrika pernah diisi watt nominal untuk ketiga fitur, termasuk VAR; ini keliru secara fisik.
- Rekonsiliasi proporsional memaksa jumlah estimasi sama dengan daya terukur. Kesesuaian energi kemudian disebut akurasi, padahal identitas perangkat belum diuji.
- Route realtime lama dapat langsung meneruskan hasil inferensi server lama. Memperbaiki solver lokal saja tidak cukup bila jalur itu masih dipakai.

## Model versi uji

`src/lib/loadSolver.ts` menjalankan model nonnegatif tersupervisi dengan kamus H tetap. Untuk setiap kombinasi on/off, satu mode maksimum per perangkat, koefisien W dihitung memakai coordinate descent bounded NNLS (45 sapuan). Skor memilih kombinasi dengan residual ternormalisasi kecil, penalti jumlah perangkat 0,9 per perangkat, dan penalti penyimpangan dari daya mode. Ini varian fixed-dictionary sparse NMF / pencocokan keadaan, bukan klaim menjalankan pembaruan Lee–Seung bebas pada setiap sampel.

Fitur: daya aktif P dan D = sqrt(S² − P²), dengan S = V × I. PF dipakai sebagai fallback ketika S tidak tersedia. S dan D turunan tidak menambah tiga informasi independen. Untuk beban nonlinear seperti charger, D adalah daya nonaktif dan **tidak sama dengan Q reaktif fundamental**; penjumlahan D antarbeban hanya pendekatan. Uji kombinasi nyata tetap diperlukan.

Lima komponen dengan dua fitur tidak memberi solusi unik secara umum (rank basis maksimal dua). Pembatas keadaan dan kalibrasi mengurangi kandidat, tetapi tidak menciptakan informasi yang tidak diukur sensor. Kandidat dengan skor dalam 1,5 dari terbaik dan squared residual < 9 ditampilkan sebagai alternatif; identitas yang berbeda diberi status ambigu. Ambang tersebut parameter eksperimen, bukan probabilitas statistik.

Tidak ada pompa always-on. Beban di luar kamus menjadi residual, dan hasil hanya diturunkan bila melebihi total terukur; tidak dinaikkan untuk menyamakan total. Daya total = estimasi perangkat + residual, dalam toleransi pembulatan. Nilai keyakinan persen sengaja tidak ditampilkan karena belum dikalibrasi sebagai probabilitas.

Profil bawaan (termasuk laptop ringan 16 W dan pengisian 65 W) adalah **asumsi nominal**, bukan hasil kalibrasi perangkat milik pengguna. Hasil awal tetap estimasi.

## Kalibrasi perangkat nyata

1. Lepaskan semua beban lain, termasuk pompa/adaptor standby. Bila ada beban permanen yang tidak bisa dilepas, catat dan ukur terpisah terlebih dahulu; kalibrasi UI ini mengasumsikan satu beban terisolasi.
2. Pada Monitor, pilih perangkat dan beri nama mode. Tekan **Rekam perangkat ini**. Tunggu 15 timestamp sensor baru; polling berulang atas timestamp yang sama tidak dihitung.
3. Simpan setelah daya stabil. Sampel dengan deviasi daya maksimum >25% dari median ditolak. Profil memakai median P dan D, toleransi 6–25%.
4. Kalibrasi kipas untuk tiap kecepatan; laptop saat baterai penuh dan saat mengisi/berbeban; HP saat fast charge dan mendekati penuh; pompa saat charging; setrika saat elemen pemanas menyala.
5. Profil kalibrasi pertama menggantikan asumsi bawaan perangkat tersebut. Rekaman berikutnya dengan nama mode berbeda menambah mode; nama sama menggantikan mode itu.
6. Profil disimpan di localStorage browser ini, diterapkan pada monitor realtime, dan dapat diekspor ke JSON. Reset mengembalikan asumsi nominal. Riwayat server belum membaca profil browser.

Setrika dengan termostat bisa turun ke 0 W meskipun masih tercolok. Laptop penuh juga bisa terlalu kecil atau mirip charger lain untuk dibedakan. Indikator memperkirakan konsumsi, bukan keadaan fisik colokan.

## Riwayat dan transparansi

Data per menit diurai dengan solver yang sama dan kamus nominal. Energi meter `usageKwh` dibagi menurut proporsi daya, sisanya menjadi energi belum teridentifikasi. Data agregat jam/hari/bulan/tahun tidak diklasifikasikan sebagai keadaan perangkat; seluruh energinya tetap tercatat sebagai belum teridentifikasi. Jam rata-rata tidak dapat membedakan kipas setengah jam dari beban lain selama durasi berbeda.

UI memisahkan energi terukur, energi dialokasikan, dan residual. Properti legacy API `reconstructionAccuracyPct` dipertahankan untuk kompatibilitas tipe, tetapi sekarang berarti **persentase energi dialokasikan model**, bukan accuracy klasifikasi. RMSE historis adalah residual daya aktif setelah alokasi, bukan skor identifikasi.

Monitor dimulai kosong, hanya menambahkan timestamp baru, dan menonaktifkan status perangkat jika data berumur ≥30 detik atau koneksi gagal. Tidak ada grafik realtime contoh, energi fallback buatan, label online statis, maupun progres/RMSE simulasi.

## Validasi

```powershell
npm test
npm run build
# Server uji harus sedang aktif di localhost:3001:
npx playwright install chromium
npm run test:ui
```

Uji solver mencakup beban tunggal, ambiguitas, unknown, data lama, profil kalibrasi, riwayat kosong, serta konservasi daya pada 32 subset perangkat. Dataset uji dibuat dari signature model; kelulusan **bukan pengukuran presisi dunia nyata**.

Uji browser desktop dan mobile mencakup indikator setrika tunggal, kegagalan API, data kedaluwarsa, jeda, tidak ada overflow horizontal, perekaman 15 sampel unik, persistensi profil setelah reload, dan penolakan timestamp duplikat sebagai sampel baru.

Lint seluruh repositori masih memuat pelanggaran bawaan pada komponen akademik/riwayat dan route lama (antara lain explicit-any dan aturan React effects). File solver dan UI utama yang baru diperiksa terpisah. Build/TypeScript tetap harus lolos.

## Mengukur presisi untuk laporan tugas akhir

Setelah kalibrasi, kumpulkan sesi uji baru yang berbeda dari sesi kalibrasi. Catat timestamp, P, V, I, PF, dan perangkat sebenarnya yang menyala. Ambil 1–2 menit per beban tunggal, tiap mode laptop, nol beban, lalu kombinasi 2–3 perangkat. Pisahkan kondisi baterai dan kecepatan kipas. Catat transien dan siklus termostat.

Hitung precision, recall, dan F1 per perangkat, MAE watt jika tersedia pengukuran terpisah, serta proporsi hasil ambigu/unknown. Hasil ambigu jangan dibuang dari pelaporan. MAE energi atau rekonstruksi saja tidak cukup membuktikan identitas alat benar. Realtime API berhasil diakses selama pengembangan; belum ada ground truth berlabel untuk menyatakan peningkatan presisi di kos.

Rujukan primer untuk pendekatan sparse coding pada disaggregation: [Kolter, Batra & Ng (2010)](https://www.cs.cmu.edu/~zkolter/pubs/kolter-nips10.pdf). Implementasi di proyek ini adalah eksperimen sendiri, bukan reproduksi paper tersebut.

## Penyesuaian UI — Demo-PCA

UI mengikuti referensi lokal Demo-PCA: font Inter, navbar kapsul, warna netral dengan aksen ungu, panel membulat, pengantar dengan ilustrasi interaktif, dan tema gelap/terang/sistem yang disimpan per browser. Kontrol tema juga mengubah warna grafik. Ilustrasi beranda berlabel konseptual; tidak mengirim data dan tidak menggunakan telemetry sensor. Menu seluler mendukung Escape dan status expanded. Solver, signature, API, serta penyimpanan kalibrasi tetap memakai implementasi versi uji sebelumnya. Folder referensi Demo-PCA dan web-alin-kos asli tidak diedit.

## Riwayat yang lebih ringan — 9 November 2026

- Riwayat dimulai dari **Jam** (24 titik untuk satu hari), satu permintaan data. Tidak lagi memuat 24 endpoint menit dan tiga endpoint daftar tanggal saat halaman dibuka.
- Tab **Menit** mengambil satu jam (maksimal 60 titik). Pilih tanggal/jam atau gunakan **Buka rincian** dari tabel. API lama untuk seluruh menit sehari tetap tersedia dengan konkurensi maksimum empat permintaan; tidak dipanggil otomatis oleh UI.
- Pergantian rentang membatalkan pembacaan browser sebelumnya, menggunakan parameter periode terbaru, dan tidak membiarkan respons lama menimpa periode baru. Tidak ada modal yang memblokir pergantian tab.
- Cache browser 30 detik (maksimal 32 rentang); cache server 60 detik untuk jam/menit, lima menit untuk hari/bulan/tahun. Cache server dibatasi 64 entri dan dipisah menurut hash token. Permintaan yang bersamaan berbagi pekerjaan; kegagalan tidak disimpan. Cache berada di memori proses dan hilang saat restart.
- **Segarkan** melewati cache browser/server. Waktu perhitungan hasil terakhir ditampilkan. Ringkasan periode panjang dapat tertunda hingga lima menit sebelum disegarkan.
- Grafik hari/bulan/tahun memakai **energi terukur (kWh)**, bukan lima seri daya perangkat yang semuanya nol. Total, biaya, interval dengan energi tertinggi, tabel energi, dan porsi energi ditampilkan. Rincian bisa dibuka bertahap sampai data menit untuk melihat estimasi perangkat.
- Riwayat tidak menjalankan solver untuk data agregat. Solver tetap dijalankan pada data menit. Grafik memoized dan tidak memicu render seluruh komponen saat hover; tabel dibatasi 12 baris per halaman.
- Normalisasi memakai nomor bulan/tahun sebenarnya, label hari backend, panjang bulan kalender, dan tahun kabisat. Nilai energi nol tidak diganti oleh fallback yang salah. Tidak ada tegangan/arus buatan dari asumsi 220 V dalam rentang besar.
- Endpoint daftar tanggal sekarang memakai satu endpoint `available-dates` yang tersedia di backend, bukan menghitung ulang dua bulan dan satu tahun. UI memakai input periode langsung sehingga endpoint daftar tanggal tidak diperlukan saat membuka riwayat.

### Batas performa server asal

Saat diuji dengan API sensor asli, endpoint bulanan pertama memerlukan sekitar 20,9 detik; pembukaan ulang hasil yang sama melalui cache lokal sekitar 10 ms. Endpoint tahunan berhasil memuat lima interval, tetapi satu permintaan upstream sempat mengembalikan HTTP 500 dan berhasil saat dicoba ulang. Waktu ini pengamatan satu sesi, bukan jaminan SLA. Request upstream dibatasi 45 detik, dan UI memberikan pesan error serta tombol coba lagi. Server backend di direktori referensi tidak diubah, sehingga perhitungan pertama periode besar tetap bergantung pada kecepatannya.

Uji tambahan mencakup cache/deduplicasi, retry setelah kegagalan cache, kalender kabisat, label snapshot, penggunaan satu request saat membuka riwayat, pergantian bulan/tahun, seluruh langkah drill-down, refresh manual, dan pencegahan tampilan hasil lama pada rentang yang gagal.

### Visual riwayat kembali ke susunan sebelumnya

Dashboard riwayat kembali menampilkan lima kartu perangkat, area kontribusi di kiri, donut proporsi di kanan, dan batang energi di bawah. Implementasi pemuatan rentang dan cache tetap dipakai. Visualisasi dipisah menjadi komponen memoized; dataset dan opsi grafik dihitung ulang saat data/tema berubah, tanpa state React per hover. Canvas energi di bawah memakai IntersectionObserver sehingga baru dibuat saat mendekati viewport. Grafik memakai maksimal 60 titik untuk satu jam data menit. Render grafik tidak menambah request sensor.

Untuk ringkasan jam/hari/bulan/tahun, grafik utama tetap menampilkan energi meter, donut membagi energi berdasarkan lima interval terbesar dan sisanya, sementara kartu perangkat jelas menyatakan perlu data menit. Pada rincian menit, kartu, area bertumpuk, donut, dan batang menampilkan hasil pemisahan perangkat termasuk residual. Komposisi UI dipulihkan tanpa mengarang identitas perangkat pada data agregat.

### Tampilan keseluruhan sehari

Riwayat sekarang dibuka langsung pada **Menit → Sehari penuh (00:00–23:59)**. Tidak perlu membuka setiap jam untuk melihat pola satu hari, total energi, kartu perangkat, dan donut. Dropdown cakupan tetap menawarkan satu jam untuk pembesaran. Browser mengirim satu permintaan harian; server mengambil jam sensor dengan empat worker, menyusun data sesuai urutan, lalu menyimpan hasilnya dalam cache.

Seluruh 1.440 menit dipakai untuk perhitungan, tabel, dan ekspor JSON. Untuk menjaga canvas ringan, tampilan sehari diringkas menjadi maksimal 360 kelompok: daya dirata-ratakan dengan bobot durasi dan energi tiap perangkat dijumlahkan secara tepat. Total, puncak asli, dan proporsi perangkat tidak diambil dari grafik yang diringkas. Rincian satu jam tetap menggambar setiap menit. Pembacaan listrik identik memakai hasil fit yang sama dalam satu proses analisis tanpa menggabungkan pencatatan energi per menit.

Uji API asli pada 9 November 2026 menghasilkan 1.440 titik dari 00:00 sampai 23:59 dalam sekitar 1,5 detik pada sesi pengembangan; permintaan berikutnya melalui cache sekitar 18 ms. Angka ini hasil satu pengamatan, bukan jaminan latensi server.

## Kontrol custom dan navigasi dekat grafik

Dropdown tema, cakupan jam, tahun, perangkat kalibrasi, dan tampilan data memakai komponen custom bersama. Tanggal dan bulan memakai kalender custom dengan pemilihan bulan/tahun, Hari ini/Bulan ini, navigasi keyboard, Escape, serta klik di luar untuk menutup. Panel memakai portal, dibatasi lebar viewport, dan dapat membuka di atas kontrol bila ruang bawah kurang. Kalender dan listbox bertingkat mempertahankan fokus dengan benar.

Di atas grafik utama riwayat terdapat tombol rentang sebelumnya/berikutnya. Untuk satu jam, tombol berpindah satu jam termasuk lintas tengah malam dan tahun. Untuk sehari penuh, tombol berpindah satu hari; ringkasan harian dan bulanan berpindah bulan/tahun. Tombol Sehari penuh tersedia di dekat grafik ketika melihat satu jam. Saat jam baru dimuat, posisi grafik dipertahankan dan diberi keterangan bahwa hasil sebelumnya masih tampil sampai hasil baru tersedia. Kegagalan rentang baru tidak ditampilkan sebagai hasil lama.

Validasi terbaru: 18 uji data/algoritma/navigasi, build produksi, serta 48 uji browser pada emulasi 1440×1100, 390×844, 320×740, dan 768×1024. Uji mencakup seluruh halaman, fokus keyboard, pergantian tema, kalender tanggal kabisat, nested dropdown, popup di dalam viewport, perekaman kalibrasi, cache, perpindahan jam lintas tanggal, tampilan sehari penuh, dan tidak ada overflow horizontal halaman. Emulasi mobile mengaktifkan touch support; pengujian ini tidak menggantikan pengujian pada perangkat fisik.

## Animasi perhitungan dan inspeksi data — 10 November 2026

Pada Riwayat, buka **Animasi perhitungan** untuk mengikuti sampel dari rentang yang sedang tampil. Pilih timestamp, putar/jeda, maju atau mundur satu langkah, geser timeline, dan ubah kecepatan. Panel dimuat ketika dibuka dan tidak meminta data sensor tambahan.

Untuk data menit, animasi merekam pembaruan coordinate descent dari solver yang sama: fitur sensor, kamus H tetap, normalisasi, pembaruan koefisien berbatas, pemilihan kandidat, rekonstruksi, residual, dan alokasi energi. Masukan solver asli disertakan agar fitur listrik yang tidak tersedia tidak diganti dengan nilai turunan. Langkah optimasi ditampilkan untuk kandidat terpilih; skor kandidat lain ditampilkan sebagai pembanding. Total akhir mencakup seluruh rentang yang dimuat. Untuk agregat jam/hari/bulan/tahun, animasi memperlihatkan penjumlahan energi meter tanpa mengarang identitas perangkat.

Data sensor memakai warna per besaran, indikator relatif daya, dan chip energi. Arus nol ketika daya positif ditandai tidak tersedia. JSON memiliki syntax highlighting, nomor baris, pembungkusan teks, dan halaman 160 baris untuk menjaga DOM ringan. Salin dan unduh tetap menyertakan JSON lengkap; token dirender sebagai teks React tanpa injeksi HTML.

Validasi terbaru: 22 uji unit dan 56 uji browser lolos pada desktop, tablet, serta mobile 390 px dan 320 px; build produksi dan lint file yang diubah lolos. Uji mencakup kesamaan hasil solver dengan/tanpa trace, rumus KaTeX, kontrol pemutar tanpa request tambahan, pagination JSON, keamanan token, dan keutuhan unduhan. Pemutar juga diperiksa dengan 60 sampel API sensor asli tanggal 9 November 2026 pukul 07.00.


## Wattara — 10 November 2026

Nama publik, wordmark, ikon, footer, dan metadata halaman kini memakai Wattara. Kunci penyimpanan tema dan kalibrasi tetap dipertahankan agar profil browser yang tersimpan tetap terbaca.

Monitor memuat lima log nyata terbaru dari endpoint backend `/logs?limit=5` melalui route lokal `/api/kos/recent`. Log awal dan polling realtime berjalan terpisah: kegagalan log awal tidak menghalangi pembacaan terbaru. Timestamp digabung, diurutkan, dan dihapus duplikatnya; chart menyimpan maksimal 60 titik. Log historis hanya mengisi chart, tidak dipakai sebagai sampel kalibrasi baru atau status perangkat saat ini.

Chart memakai sumbu waktu numerik berdasarkan timestamp sensor, garis lurus antar pembacaan, gradasi area, titik terbaru, tooltip, serta ringkasan terakhir/rata-rata/puncak. Skala vertikal mengikuti rentang daya yang terlihat. Tabel riwayat memberi warna energi, biaya, porsi, dan daya agar lebih mudah dipindai.

Pada Data sensor, pencarian teks diganti pemilih rentang jam custom dengan draft, Terapkan/Batal, serta pintasan Sehari/Pagi/Siang/Malam. Jam akhir mencakup seluruh menitnya; jam akhir tidak bisa lebih awal dari jam mulai. Filter hanya mengubah tabel dan ringkasannya, sementara salin/unduh/tampilan JSON tetap memuat sumber lengkap. Kontrol memakai portal yang menyesuaikan viewport, termasuk dropdown bertingkat di mobile 320 px.

## Animasi pemutaran seluruh rentang data & penelusuran langkah — 10 November 2026

Panel **Animasi perhitungan** kini mendukung dua mode terpadu melalui segmented switch di header lab:

1. **Satu data (Langkah solver titik tunggal)**:
   - Menelusuri proses optimasi coordinate descent bounded NNLS (45 sapuan) untuk satu sampel sensor yang dipilih: pembacaan sensor, vektor fitur [P, D], kamus H tetap, inisialisasi koefisien, pembaruan koordinat, perbandingan residual kandidat, rekonstruksi beban, dan pemisahan residual.
   - Dilengkapi pseudocode terfokus dengan highlight baris aktif, formula KaTeX, dan tabel rincian energi titik.

2. **Seluruh rentang (Pemutaran kronologis seluruh data)**:
   - Memutar seluruh data riwayat aktif secara berurutan per titik (misalnya seluruh 1.440 menit untuk data sehari penuh) dengan tempo terkalibrasi (180 ms/titik pada kecepatan 1×, dapat diatur 0,5× hingga 4×).
   - **Prefix sums $O(N)$**: Akumulasi energi total, estimasi biaya PLN, dan alokasi tiap perangkat dihitung sekali saat data dimuat, menghasilkan lookup $O(1)$ yang bebas jeda saat pemutaran, scrub timeline, maupun seek acak.
   - **Konservasi energi eksak**: Nilai akumulasi pada titik ke-$N$ sama persis dengan total energi terukur di kartu metrik riwayat tanpa drift numerik.
   - **Strip ringkasan progres 40 bucket**: Visualisasi garis waktu kompak dengan jarum posisi aktif tanpa membebani DOM dengan ribuan elemen SVG.
   - **Tombol "Lihat langkah data ini"**: Memungkinkan pengguna beralih langsung dari pemutaran rentang ke penelusuran langkah optimasi solver pada titik yang sedang aktif.
   - Tidak pernah mengirim request ulang ke API saat seek, pause, play, maupun switch mode.

Validasi: 26 uji unit solver/prefix-sums (`npm test`), 68 uji browser Playwright (`npm run test:ui`) pada Desktop (1440×1100), Tablet (768×1024), Mobile (390×844), dan Mobile-small (320×740), serta `npm run build` produksi 100% lolos.

## Data sensor Detailed

Menu Tampilan menyediakan Detailed · menit & sampel. Pilih jam untuk memuat maksimum satu jam agregat menit, lalu klik jumlah sampel untuk melihat timestamp detik, daya, tegangan, arus, PF, frekuensi dan energi meter kumulatif. JSON/unduhan sampel terpisah tersedia. Endpoint backend logs hanya menerima limit; route lokal raw-logs mengambil maksimum 500 log terbaru dan UI memfilter menit dalam WIB. Ini bukan pencarian historis lengkap: jumlah sampel ditemukan dapat lebih kecil dari sampleCount agregat. Cakupan waktu dan keterbatasan ditampilkan; tidak ada interpolasi atau sampel buatan. Backend dan direktori asli tidak diubah. Validasi perubahan: build/lint berhasil dan 8 pengujian browser fitur raw data pada desktop, tablet dan mobile lolos.

## Persentase biaya dan arus mentah — 11 November 2026

Riwayat menyediakan pilihan Persentase / Biaya (Rp) pada kontribusi perangkat dan proporsi energi. Kartu selalu menyertakan estimasi biaya. Nilai berasal dari energi per perangkat dikali PLN_RATE_PER_KWH, termasuk residual pada legenda; ini estimasi berdasarkan tarif aplikasi, bukan tarif pelanggan yang telah diverifikasi. Persentase energi teralokasi model tetap terpisah dari tampilan biaya.

Normalisasi riwayat menerima avgCurrent/current/averageCurrent dan mempertahankan penanda ketersediaan, sehingga nol terukur berbeda dari arus yang tidak dikirim. Tabel raw otomatis melengkapi arus yang hilang melalui route /api/kos/current. Satu batch maksimum 10.000 log diminta per tanggal, diringkas di server, lalu disaring lagi berdasarkan timestamp WIB. Hanya sampel dengan tanggal dan jam yang sesuai dipakai. Angka berasal dari rata-rata sampel arus asli, tidak dihitung dari P/V. Jumlah sampel dan peringatan cakupan terbatas tersedia pada tooltip nilai. JSON dan unduhan turut menyertakan sumber dan jumlah sampel. Pembacaan tidak mengubah energi atau menjalankan ulang solver.

Batas server yang diamati: permintaan historis 9 November mengembalikan log 11 November. Arus untuk rentang yang tidak tercakup tetap —. Backend produksi perlu menyediakan filter historis yang benar atau avgCurrent pada agregat agar data lama bisa dilengkapi. Contoh tanggal 11 November pukul 10 dan 11 WIB berhasil memuat rata-rata arus dari sampel asli, dengan cakupan terbatas.

Validasi: 28 unit dan 84 uji browser pada empat viewport lolos, lint file yang diubah serta build produksi berhasil. Browser diuji terhadap build produksi lokal port 3011 menggunakan PLAYWRIGHT_BASE_URL=http://localhost:3011.
