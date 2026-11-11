# Instruksi Antigravity — Animasi seluruh data Riwayat Wattara

## Tugas dan batas direktori

Kerjakan implementasi sampai selesai, jangan berhenti pada rencana. Proyek aktif:
`C:\MyProject\TOPS-GARDEN\web-alin-kos-test`

Jangan mengubah `web-alin-kos` asli, backend, atau direktori referensi. Baca `AGENTS.md` dan dokumentasi Next.js lokal yang relevan sebelum mengedit. Pertahankan perubahan pengguna yang sudah ada. Jangan deploy atau mengubah kredensial.

## Kebutuhan pengguna

Pemutar Riwayat saat ini menjelaskan solver untuk satu titik sensor terpilih. Tambahkan pilihan mode agar pengguna bisa:
1. **Satu data**: mempelajari seluruh langkah rumus untuk satu sampel, seperti sekarang.
2. **Seluruh rentang**: memutar semua sampel dari data yang sedang tampil secara kronologis. Untuk sehari penuh berarti hingga 1.440 titik; jangan dibatasi hanya satu jam, 60 titik, atau sampel chart yang sudah dikelompokkan.

Ini animasi analisis NMF/NNLS, bukan algoritma sorting. Gunakan gaya edukatif: nilai nyata berubah, posisi data terlihat, bar perangkat bergerak, rumus dan baris pseudocode aktif mengikuti proses.

## File yang perlu dipahami

- `src/components/HistoryPlayback.tsx`: panel, kontrol, formula, bar, timer pemutar satu titik.
- `src/lib/playback.ts`: `createPlayback(data, index)`, `PlaybackFrame`, `sampleEnergy`.
- `src/lib/loadSolver.ts`: solver bounded NNLS dan `traceLoad`; jangan mengganti algoritma demi animasi.
- `src/components/HistoryDisaggregation.tsx`: hasil rentang aktif dan lazy mounting pemutar.
- `src/types/alin.ts`: `DisaggregationResult`, titik sensor dan `solverInput`.
- `src/components/inputs/`: kontrol custom dan portal yang sudah ada.
- `src/app/globals.css`: tema dan styling playback.
- `tests/playback.spec.ts`, `tests/history-fixture.ts`, `tests/wattara.spec.ts`, `scripts/solver.test.cjs`: pola validasi.

Periksa isi terbaru; nama dan struktur di atas adalah petunjuk, bukan alasan menimpa file secara menyeluruh.

## Perilaku mode satu data

Pertahankan seluruh fitur: pilih titik, langkah rumus aktual, jejak koordinat solver, play/pause, previous/next step, restart, seek, kecepatan, kandidat dan residual. Jangan menghapus rincian solver agar mode seluruh rentang lebih mudah dibuat.

## Perilaku mode seluruh rentang

- Tambahkan switch/segmented control custom **Satu data / Seluruh rentang** pada panel. Default tidak autoplay.
- Gunakan semua `data.points` dari hasil aktif. Jangan fetch ulang API ketika membuka, memutar, seek, atau berganti mode.
- Tampilkan timestamp aktif, urutan `n / N`, persentase progres, serta rentang yang diputar.
- Play berjalan dari titik pertama atau posisi pengguna sampai titik terakhir, lalu berhenti dengan status selesai. Tidak loop otomatis.
- Sediakan play/pause, sebelumnya/berikutnya satu titik, restart, slider seek seluruh rentang, dan kecepatan. Label slider harus membedakan posisi titik dengan posisi langkah rumus.
- Pisahkan indeks titik, indeks langkah, mode dan status bermain dengan jelas. Beralih mode harus pause, mempertahankan titik aktif, dan menginisialisasi posisi langkah secara aman.
- Mode seluruh rentang secara default bergerak **per titik** (misalnya 100–300 ms/titik pada 1x, nyatakan tempo di UI). Jangan memutar ratusan koordinat solver pada setiap titik sehingga 1.440 data memerlukan berjam-jam.
- Pada tiap titik, tampilkan daya meter, hasil kontribusi perangkat, residual, energi interval dan akumulasi energi sampai titik itu. Animasi bar merepresentasikan hasil titik aktif; jangan mencampur satuan daya W dengan akumulasi kWh.
- Sorot tahap pseudocode yang sesuai dengan pemrosesan data/rangkaian alokasi. Jelaskan bahwa mode seluruh rentang merangkum hasil per sampel. Jangan memberi kesan seluruh koordinat optimizer sedang direplay jika yang diputar hanya hasil akhir per titik.
- Tambahkan aksi **Lihat langkah data ini** yang pause dan membuka mode satu data pada timestamp aktif, memakai jejak solver aslinya.
- Tambahkan grafik progres daya/energi atau penanda posisi di overview ringkas, agar pengguna bisa melihat perjalanan seluruh hari. Pakai chart/canvas yang sudah tersedia; jangan render 1.440 elemen DOM interaktif.
- Pada akhir pemutaran, ringkasan akumulasi harus sama dengan total hasil aktif, termasuk seluruh residual. Tidak boleh menghitung titik terakhir dua kali atau melewatkan titik pertama.

## Kebenaran data dan matematika

- Pakai hasil asli `data.points`; tidak boleh ada angka random, demo fallback, atau interpolasi yang diklaim sebagai pengukuran sensor.
- Untuk rincian satu titik, gunakan `solverInput` dan `traceLoad` yang sama dengan alur sekarang. Hormati fitur listrik yang tidak tersedia; jangan mengarang S, PF atau D.
- Akumulasi perangkat mengikuti `sampleEnergy`/alokasi yang sudah berlaku. Cocokkan dengan `applianceBreakdown` dan metadata hasil; periksa struktur aktual untuk nama properti.
- Rumus energi: E perangkat = E meter interval × P perangkat / P meter. P meter nol harus ditangani tanpa pembagian nol; energi yang belum teralokasi menjadi residual sesuai aturan proyek.
- Hitung prefix sum energi satu kali per dataset (O(N)), lalu baca prefix untuk frame aktif. Akumulasi harus benar saat seek maju, seek mundur, restart, atau ulang pemutaran; jangan hanya menambah ke state setiap timer berjalan.
- Angka akhir dibandingkan dalam toleransi floating point yang wajar, sebelum pembulatan UI. Biaya tetap memakai tarif proyek.
- Agregat jam/hari/bulan/tahun tetap hanya menjelaskan pengukuran dan akumulasi energi. Jangan menjalankan identifikasi perangkat dari rata-rata agregat atau menampilkan perangkat seolah terdeteksi.
- Data kosong, satu titik, missing sample, timestamp tidak seragam, titik nol dan residual penuh harus aman. Jangan mengisi menit yang hilang dengan data palsu.

## Performa dan lifecycle

- Jangan membangun seluruh trace solver untuk 1.440 titik saat panel dibuka. Mode seluruh rentang memakai hasil yang sudah dihitung, sementara trace detail dihitung hanya untuk titik yang sedang diperiksa.
- Jangan memanggil `createPlayback` seluruh titik atau menjalankan ulang solver pada setiap tick. Jika perlu pisahkan komponen mode detail dan mode rentang agar trace detail tidak ikut dihitung selama playback rentang.
- Simpan state minimal dan memoize data chart/prefix sum. Update pemutar tidak boleh merender ulang seluruh dashboard/history chart pada setiap frame.
- Satu scheduler aktif; bersihkan saat pause, unmount, perubahan data/rentang, pergantian mode dan perubahan kecepatan. Cegah stale closure dan pembaruan dari dataset sebelumnya.
- Saat hasil rentang berubah, hentikan playback dan reset ke data baru; jangan menampilkan angka lama dengan judul baru.
- Jika memakai requestAnimationFrame, throttle pergantian titik sesuai kecepatan. Seek yang cepat tidak boleh memicu antrean komputasi panjang.
- Hormati reduced motion untuk transisi; pengguna tetap bisa mengontrol pemutaran secara eksplisit.

## UI/UX

Pertahankan identitas Wattara, tema terang/gelap, font dan komponen custom saat ini. Gunakan label bahasa Indonesia yang jelas. Tombol playback tetap terjangkau dekat visualisasi; di mobile susun kontrol tanpa overflow horizontal. Target sentuh minimal sekitar 44 px, kontrol keyboard dan aria-label bermakna. Jangan memakai dropdown native baru atau menambahkan dependency animasi besar untuk fitur ini.

Progress titik dan progress rumus berbeda: tampilkan keduanya hanya saat relevan. Bedakan **energi interval aktif**, **akumulasi sampai titik aktif**, dan **total rentang**. Total rentang yang sudah diketahui boleh terlihat, tetapi jangan ditampilkan sebagai hasil akumulasi sebelum playback mencapainya.

## Validasi wajib

Tambahkan pengujian bermakna:
- Prefix sum perangkat/residual/total benar, termasuk seek mundur dan P=0.
- Seluruh 1.440 titik benar-benar bisa dicapai; timestamp terakhir dan total akhir tepat. Gunakan seek atau clock terkontrol dalam tes, bukan menunggu animasi beberapa menit.
- Play/pause, restart, kecepatan, previous/next titik dan seek berfungsi.
- Pergantian mode mempertahankan titik dan menghentikan timer lama.
- Aksi lihat langkah membuka trace data aktif yang benar.
- Perubahan rentang dan unmount menghentikan playback lama.
- Tidak ada tambahan request sensor akibat interaksi animasi.
- Mode agregat tidak mengarang identifikasi perangkat.
- Data kosong dan satu titik aman.
- Desktop, mobile 390 px, mobile kecil 320 px, tablet, tema terang/gelap: tidak overflow dan kontrol bisa digunakan.

Jalankan `npm test`, `npm run test:ui`, `npm run build`, serta lint file yang diubah. Server uji di localhost:3001; gunakan yang sudah aktif bila ada. Periksa screenshot desktop dan mobile, bukan hanya hasil tes otomatis. Uji performa dengan fixture 1.440 titik; pastikan membuka panel dan seek tidak membekukan UI. Jangan mengklaim pengujian API nyata jika hanya memakai fixture.

## Hasil yang harus diserahkan

Implementasikan kode dan tes, perbarui README seperlunya, lalu laporkan singkat dalam bahasa Indonesia: fitur yang berubah, cara memakai kedua mode, hasil validasi sebenarnya, serta keterbatasan yang tersisa. Jangan mengklaim peningkatan presisi model karena perubahan ini hanya fitur visualisasi.
