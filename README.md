<div align="center">

# Wattara

### Perancangan Perangkat Keras & Disagregasi Beban Listrik Satu Sensor Berbasis Faktorisasi Matriks Nonnegatif Berkunci (*Fixed-Dictionary Bounded NNLS*)

**Tugas Besar Mata Kuliah Aljabar Linier · Kelompok 2**
Fakultas Teknik, Universitas Sebelas Maret (UNS), Surakarta

[![Live Platform](https://img.shields.io/badge/Live_Demo-wattara.tierkun.com-1e3a5f?style=flat-square)](https://wattara.tierkun.com)
[![Unit Tests](https://img.shields.io/badge/Unit_Tests-39%2F39_Passing-2e6a66?style=flat-square)](#-verifikasi-perangkat-lunak)
[![Field Data](https://img.shields.io/badge/Field_Telemetry-11%2C520_Minutes_(8_Days)-547294?style=flat-square)](#-evaluasi-lapangan-8-hari-2027-november-2026)
[![Stack](https://img.shields.io/badge/Stack-Next.js_16_·_TypeScript_·_ESP32_·_PZEM--004T_v3.0-333333?style=flat-square)](#-menjalankan-secara-lokal)

[Demo Langsung](https://wattara.tierkun.com) · [Lab Aljabar & Bukti Training](https://wattara.tierkun.com/teori#validasi-training) · [Inspektor Perangkat Keras 3D](https://wattara.tierkun.com/hardware) · [Riwayat & Animasi Solver](https://wattara.tierkun.com/riwayat)

</div>

---

## Ringkasan Proyek

**Wattara** adalah sistem *Non-Intrusive Load Monitoring* (NILM) dan platform laboratorium Aljabar Linier yang dikembangkan untuk proyek Tugas Besar Mata Kuliah Aljabar Linier di Fakultas Teknik, Universitas Sebelas Maret.

Dengan memanfaatkan **satu modul sensor listrik utama (`PZEM-004T v3.0`)** dan mikrokontroler **`ESP32 DevKit v1`**, Wattara mengurai sinyal daya agregat kamar hunian menjadi estimasi kontribusi lima kategori perangkat listrik (**Kipas Angin**, **Charger Laptop**, **Charger HP**, **Pompa Galon / Standby**, dan **Setrika Listrik**) melalui pendekatan **Fixed-Dictionary Sparse NMF** yang diselesaikan dengan *coordinate descent* **Bounded NNLS** serta prinsip **konservasi daya eksak dengan residual transparan**.

### Kontribusi Utama
1. **Perangkat Keras Terpasang (*As-Built*):** Unit akuisisi berisolasi IP65 dengan jalur AC 220V langsung tanpa relay (`TB-1504`), klem arus `CT 100A` fasa tunggal, LCD 20×4 lokal, keypad 4×3, dan sensor cahaya `LDR LM393`.
2. **Analisis Aljabar Linier Eksak:** Pemodelan ruang vektor 2D $[P, D]$, perhitungan matriks Gram, kemiripan kosinus ($\theta_{\min} = 0{,}53^\circ$ antara Laptop & HP), serta SVD ($\operatorname{rank}(\mathbf{H}) = 2$, $\operatorname{nullity} = 3$, $\kappa(\mathbf{H}) = 14{,}05$).
3. **Solver Bounded NNLS & Kejujuran Residual:** Mengatasi penyebaran bobot fiktif (*smearing*) pada algoritma Lee–Seung klasik, menandai kombinasi ambigu secara terbuka, serta mempertahankan beban asing di luar kamus sebagai residual jujur ($R_P \ge 0$).
4. **Validasi Statistik Data Training (`n = 15` vs `n = 30–60`):** Pembuktian Student-*t* 95% dan uji ketahanan lonjakan arus awal (*inrush spike* +180%) pada **478 jendela uji nyata** sensor PZEM-004T.
5. **Platform Web Interaktif 6 Bahasa:** Monitor langsung tiap 2 detik, kalibrasi adaptif (`15 / 30 / 60` sampel), pemutar animasi langkah solver pada 1.440 menit harian, inspektor 3D Three.js, dan ekspor data mentah JSON.

---

## Prototipe Perangkat Keras & Pengkabelan

Unit fisik Wattara dirakit dalam *enclosure* polikarbonat transparan IP65 (`158 × 90 × 60 mm`) dengan pemisahan fisik antara jalur tegangan tinggi AC 220V dan bus logika DC (12V → 5V / 3,3V). Jalur AC mengalir langsung dari steker Broco melalui terminal *barrier* 4-pole `TB-1504` menuju stopkontak beban tanpa relay mekanis untuk mencegah rugi kontak, sementara klem `CT 100A` hanya menjepit **satu konduktor fasa (L)** agar fluks magnet tidak saling meniadakan.

<table>
  <tr>
    <td align="center" width="50%">
      <img src="public/hardware/wattara_real_power.jpg" alt="Prototipe fisik Wattara membaca 222 W" height="270" /><br />
      <sub><b>(a) Unit fisik terpasang di kamar kos</b><br />Pembacaan aktual: 218,8 V · 1,10 A · 222 W · PF 0,93</sub>
    </td>
    <td align="center" width="50%">
      <img src="public/hardware/wattara_real_menu.jpg" alt="Antarmuka menu lokal LCD 20x4 dan keypad 4x3" height="270" /><br />
      <sub><b>(b) Antarmuka lokal LCD 20×4 & Keypad 4×3</b><br />Inspeksi status lokal tanpa bergantung pada browser</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="public/hardware/wattara_wiring_real_v2.png" alt="Diagram jalur kabel terpasang Wattara" height="260" /><br />
      <sub><b>(c) Diagram jalur kabel terpasang</b><br />Isolasi bus AC 220V langsung dari bus logika 12V/5V/3,3V</sub>
    </td>
    <td align="center" width="50%">
      <img src="public/hardware/wattara_v2_3d_exploded.png" alt="Model 3D Explode View enclosure IP65 Wattara" height="260" /><br />
      <sub><b>(d) Susunan mekanik 3D (Explode View)</b><br />Tersedia file CAD <code>.step</code> & <code>.glb</code> interaktif pada web</sub>
    </td>
  </tr>
</table>

| Modul Perangkat Keras | Antarmuka / Pin ESP32 | Fungsi dalam Sistem |
|---|---|---|
| **ESP32 DevKit v1 + Base Plate** | Input 12V DC → Regulasi 5V / 3,3V | Akuisisi telemetri & transmisi Wi-Fi tiap 2 detik |
| **PZEM-004T v3.0 + Split-Core CT 100A** | `UART2` (`GPIO 16 RX2`, `GPIO 17 TX2`) | Pembacaan $V$, $I$, $P$, $f$, PF, dan energi kWh |
| **Terminal Block TB-1504 + Broco AC** | Jalur AC 220V langsung (tanpa relay) | Distribusi beban kontinu bebas rugi kontak mekanis |
| **LCD 20×4 I²C** | `I²C 0x27` (`GPIO 21 SDA`, `GPIO 22 SCL`) | Tampilan metrik listrik dan status jaringan lokal |
| **Keypad Matriks 4×3** | 7 pin GPIO digital (`13, 12, 14, 27, 26, 25, 33`) | Navigasi menu tampilan dan kontrol lokal |
| **Sensor Cahaya LDR LM393** | `ADC1_CH6` (`GPIO 34`) | Pengaturan lampu latar layar LCD otomatis |

---

## Landasan Aljabar Linier

### 1. Model Faktorisasi Matriks & Ruang Fitur 2D $[P, D]$

Setiap pembacaan sensor pada menit ke-$i$ dipetakan ke vektor observasi dua dimensi menggunakan daya aktif $P_i$ dan daya nonaktif turunan $D_i$ (sesuai **IEEE Std 1459-2025**, mencakup daya reaktif fundamental dan distorsi harmonisa pada beban SMPS nonlinear):

$$S_i = V_i I_i, \qquad D_i = \sqrt{\max\!\left(0,\; S_i^2 - P_i^2\right)}$$

$$\mathbf{V} \approx \mathbf{W}\mathbf{H} + \mathbf{R}, \qquad \mathbf{W} \ge 0,\;\; \mathbf{H} \ge 0,\;\; \mathbf{R} \ge 0$$

Matriks kamus $\mathbf{H}$ (5 perangkat, 9 mode operasi) **dikunci** agar identitas kolom perangkat tidak tertukar (*fixed-dictionary NMF*).

<p align="center">
  <img src="docs/figures/vector-space-pd.png" alt="Ruang vektor 2D [P, D] dan penjumlahan vektor beban" width="92%" />
  <br />
  <sub><b>Gambar 1.</b> (a) Lima vektor basis nominal pada bidang fitur [P, D] beserta kerucut kombinasi nonnegatif cone(H); (b) Penjumlahan vektor Kipas dan Laptop menuju sampel nyata 20 Nov 2026 pukul 00.00 WIB (91,90 W; 36,45 VA).</sub>
</p>

### 2. Matriks Gram, Kemiripan Kosinus, SVD, dan Rank–Nullity

Analisis struktur matriks basis $\mathbf{H} \in \mathbb{R}_+^{5 \times 2}$ menggunakan matriks Gram $\mathbf{G} = \mathbf{H}\mathbf{H}^\top$, kemiripan kosinus $C_{ij} = \cos\theta_{ij}$, dan dekomposisi nilai singular (SVD) membuktikan sifat *underdetermined* secara kuantitatif:

$$\operatorname{rank}(\mathbf{H}) = 2 \quad (\sigma_1 = 357{,}59\text{ VA},\;\; \sigma_2 = 25{,}44\text{ VA},\;\; \kappa(\mathbf{H}) = 14{,}05)$$

$$\operatorname{rank}(\mathbf{H}) + \dim\ker(\mathbf{H}^\top) = K = 5 \;\Longrightarrow\; \dim\ker(\mathbf{H}^\top) = 3$$

Sudut pisah terkecil adalah **$0{,}53^\circ$ ($\cos\theta = 0{,}99996$)** antara Charger Laptop (PF 0,920) dan Charger HP (PF 0,917), sedangkan sudut pisah terbesar adalah **$65{,}93^\circ$ ($\cos\theta = 0{,}4079$)** antara Setrika Listrik dan Pompa Galon.

<p align="center">
  <img src="docs/figures/cosine-svd-analysis.png" alt="Matriks kemiripan kosinus dan spektrum nilai singular SVD" width="88%" />
  <br />
  <sub><b>Gambar 2.</b> (a) Matriks kemiripan kosinus dan sudut antar-vektor basis; (b) Spektrum nilai singular SVD yang membuktikan rank = 2 dan nullity = 3.</sub>
</p>

### 3. Bounded NNLS vs Lee–Seung NMF

Karena $\operatorname{nullity} = 3$, aturan multiplikatif klasik Lee–Seung menyebarkan bobot secara tidak fisik ke seluruh lima perangkat sekaligus (*smearing*). Wattara menerapkan *coordinate descent* **Bounded NNLS** (45 sapuan) dengan pembatasan fisik $w_k \in [1-\tau_k, 1+\tau_k]$, penalti sparsitas $0{,}9\|\mathbf{w}\|_0$, serta konservasi daya eksak $P_i^{\text{meter}} = \sum_k \widehat{P}_{i,k} + R_{P,i}$:

$$w_k \leftarrow \operatorname{clip}_{[1-\tau_k,\, 1+\tau_k]}\!\left(\frac{\mathbf{b}_k^\top\!\left(\tilde{\mathbf{v}} - \sum_{l \neq k}\mathbf{b}_l w_l\right)}{\mathbf{b}_k^\top \mathbf{b}_k}\right), \qquad J(\mathbf{w}) = \|\tilde{\mathbf{v}} - \mathbf{w}\mathbf{B}\|_2^2 + 0{,}9\|\mathbf{w}\|_0 + \sum_k 0{,}08\!\left(\frac{w_k - 1}{0{,}2}\right)^2$$

<p align="center">
  <img src="docs/figures/solver-comparison-nnls-vs-leeseung.png" alt="Perbandingan Lee-Seung NMF vs Bounded NNLS" width="88%" />
  <br />
  <sub><b>Gambar 3.</b> Uji pada sampel nyata 20 Nov 2026 pukul 00.00 WIB (91,90 W): Lee–Seung memecah daya ke 5 perangkat (termasuk setrika 51,5 W fiktif), sedangkan Bounded NNLS menghasilkan solusi sparse Kipas 38,66 W + Laptop 53,23 W dengan residual 0,01 W.</sub>
</p>

---

## Hasil Pengujian Empiris & Validasi

### 1. Evaluasi Lapangan 8 Hari (20–27 November 2026)

Solver dievaluasi pada rekaman telemetri nyata berkelanjutan selama **8 hari penuh (11.520 menit; total energi meter 11,5437 kWh)**:

<p align="center">
  <img src="docs/figures/empirical-24h-and-8day.png" alt="Profil 24 jam dan konsistensi 8 hari Wattara" width="92%" />
  <br />
  <sub><b>Gambar 4.</b> (a) Dekomposisi 24 jam pada 20 Nov 2026 (1.440 menit; alokasi 99,96%; puncak setrika 449,5 W pukul 08.13 WIB); (b) Konsistensi alokasi dan residual transparan selama 8 hari penuh.</sub>
</p>

| Tanggal | Energi Meter (kWh) | Teralokasi (kWh) | Alokasi (%) | Residual (%) | RMSE (W) | Puncak (W) |
|---|---:|---:|---:|---:|---:|---:|
| 20 Nov 2026 | 1,8658 | 1,8650 | 99,96% | 0,04% | 0,11 | 449,5 |
| 21 Nov 2026 | 0,9726 | 0,9717 | 99,91% | 0,09% | 0,11 | 130,5 |
| 22 Nov 2026 | 0,8534 | 0,8475 | 99,31% | 0,69% | 0,58 | 46,6 |
| 23 Nov 2026 | 1,0654 | 0,9640 | 90,48% | 9,52% | 28,05 | 191,5 |
| 24 Nov 2026 | 1,8343 | 1,6361 | 89,19% | 10,81% | 40,83 | 292,2 |
| 25 Nov 2026 | 1,5267 | 1,5167 | 99,35% | 0,65% | 8,62 | 442,8 |
| 26 Nov 2026 | 0,9528 | 0,9523 | 99,94% | 0,06% | 0,06 | 119,4 |
| 27 Nov 2026 | 2,4727 | 2,3926 | 96,76% | 3,24% | 25,28 | 235,8 |
| **Total / Rata-rata** | **11,5437** | **11,1459** | **96,55%** | **3,45%** | **12,96** | **449,5** |

> **Catatan Kejujuran Ilmiah:** Angka **96,55%** adalah **porsi energi teralokasi** (*energy allocation coverage*) yang membuktikan konservasi daya dan cakupan kamus—bukan akurasi klasifikasi *ground truth*. Peningkatan residual pada 23–24 Nov (9,52%–10,81%) menunjukkan mekanisme penolakan beban asing di luar kamus bekerja secara transparan tanpa memaksa alokasi fiktif.

---

### 2. Validasi Statistik Data Training: Apakah 15 Sampel Cukup?

Untuk membuktikan secara objektif akurasi pengambilan data kalibrasi 1 perangkat (default `n = 15` sampel / 30 detik pada interval 2 detik), Wattara menghitung margin galat relatif 95% Student-*t* dan ukuran sampel minimum:

$$\mathrm{RME}_{95\%}(n) = t_{0.975,\,n-1}\cdot\frac{\mathrm{CV}}{\sqrt{n}}, \qquad n_{\min}(E) = \left\lceil\left(\frac{t_{0.975,\,n-1}\cdot\mathrm{CV}}{E}\right)^2\right\rceil, \qquad \max_{1\le i\le n}\frac{|P_i - \tilde{P}|}{\tilde{P}} \le 0{,}25$$

Pengujian dilakukan pada **478 jendela geser nyata** dari 4 rekaman PZEM-004T (`src/lib/calibrationBenchmarksData.json`):

<p align="center">
  <img src="docs/figures/training-validation-15-samples.png" alt="Validasi statistik 15 sampel training dan uji lonjakan inrush +180%" width="92%" />
  <br />
  <sub><b>Gambar 5.</b> (a) Kurva konvergensi galat empiris P95 pada 4 rekaman nyata (n = 3–59); (b) Ketahanan estimator Median (0,00%–0,58%) vs Rata-rata (+12,0%–16,0%) saat diinjeksi lonjakan arus awal +180% pada 1 dari 15 sampel.</sub>
</p>

| Rekaman Nyata PZEM-004T | $N$ | Median Ref | CV | $\mathrm{RME}_{95\%}$ ($n=15$) | Galat P95 ($n=15$) | Galat P95 ($n=30$) | Tolak Gerbang >25% | Geser Median (+180% Spike) | Keputusan $n = 15$ |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---|
| Laptop Stabil (20 Nov) | 133 | 51,90 W | 1,46% | ±0,70% | 0,58% | 0,39% | 0% (0/119) | 0,00% *(Mean +12,1%)* | Terverifikasi cukup |
| Pengisian Tinggi (13 Nov) | 115 | 68,90 W | 1,37% | ±0,75% | 0,73% | 0,65% | 0% (0/101) | 0,58% *(Mean +12,0%)* | Terverifikasi cukup |
| Beban Riak Sedang (20 Nov) | 226 | 53,50 W | 2,31% | ±0,95% | 2,06% | 1,59% | 0% (0/212) | 0,00% *(Mean +13,1%)* | Cukup (`n=30` lebih ketat) |
| Setrika Termostat (13 Nov) | 60 | 224,85 W | 35,25% | ±12,44% | 50,90% | 5,96% | **100% (46/46)** | 0,00% *(Mean +16,0%)* | Tidak cukup · Ditolak otomatis |

Pembuktian interaktif ini juga tersedia langsung bagi pengguna pada halaman **`/teori#validasi-training`** bersama kalibrasi adaptif (`15 / 30 / 60` sampel + pita CI 95% langsung) di **`/realtime#kalibrasi`**:

<p align="center">
  <img src="docs/figures/web-training-proof.png" alt="Antarmuka web interaktif Pembuktian Akurasi Data Training Wattara" width="88%" />
  <br />
  <sub><b>Gambar 6.</b> Panel pembuktian interaktif <code>/teori#validasi-training</code> pada aplikasi web Wattara.</sub>
</p>

---

### 3. Verifikasi Perangkat Lunak

Seluruh fungsi inti solver, analisis matriks, *prefix sum*, dan statistik kalibrasi diverifikasi melalui **39 / 39 unit test otomatis** (`scripts/solver.test.cjs`) yang lolos 100%:

- Konservasi daya eksak pada seluruh 32 subset kombinasi 5 perangkat (termasuk residual).
- Isolasi beban tunggal dan deteksi ambiguitas pada pasangan charger tumpang tindih.
- Perhitungan eksak matriks Gram, kemiripan kosinus, nilai singular SVD, dan monotonisitas norma Frobenius Lee–Seung.
- Konservasi *prefix sum* pada 1.440 titik menitan dan rata-rata arus berbobot jumlah sampel.
- Formula Student-*t* $\mathrm{RME}_{95\%}$, ukuran sampel minimum $n_{\min}$, penolakan 100% setrika siklis oleh gerbang 25%, dan ketahanan Median terhadap lonjakan +180%.

---

## Arsitektur Aplikasi Web & Menjalankan Secara Lokal

### Halaman Utama
| Rute | Modul | Deskripsi |
|---|---|---|
| `/` | Pengantar | Ringkasan sistem, alur 4 tahap, dan navigasi cepat |
| `/realtime` | Monitor & Kalibrasi | Telemetri 2 detik, deteksi ambigu, kalibrasi adaptif (`15/30/60` sampel + CI 95%), evaluator *Confusion Matrix* |
| `/riwayat` | Riwayat & Animasi Solver | Dekomposisi 1.440 menit harian, agregasi jam–tahun, pemutar animasi langkah *coordinate descent* |
| `/teori` | Lab Aljabar & Bukti Training | Ruang vektor 2D, heatmap kosinus, SVD, Lee–Seung vs Bounded NNLS, pembuktian validasi 15 sampel |
| `/hardware` | Perangkat Keras & 3D | Foto fisik, skematik pengkabelan, BOM, dan penampil 3D Three.js (*Explode View*) |
| `/raw-data` | Audit Data Mentah | Tabel arus rata-rata berbobot sampel, inspektor JSON, dan unduhan data |

### Menjalankan Secara Lokal

```bash
git clone https://github.com/Stalker-moment/wattara.git
cd wattara
npm install

# Jalankan seluruh 39 unit test solver & validasi statistik
npm test

# Pemeriksaan lint & kompilasi produksi
npm run lint
npm run build

# Jalankan server pengembangan (http://localhost:3001)
npm run dev
```

> Untuk menghubungkan ke sensor langsung, salin kredensial endpoint telemetri ke `.env.local` (`PZEM_AUTH_TOKEN`, diabaikan Git). Tanpa koneksi sensor lokal, seluruh modul Lab Aljabar, Pembuktian Training, Perangkat 3D, dan snapshot demo 1.440 menit tetap berjalan penuh.

---

## Tim Pengembang

**Kelompok 2 · Mata Kuliah Aljabar Linier · Fakultas Teknik, Universitas Sebelas Maret (UNS)**

<table>
  <tr>
    <td align="center" width="33%">
      <img src="public/team/21113032610045.jpg" alt="Muhammad Sahrul Nabawi" width="110" /><br />
      <b>Muhammad Sahrul Nabawi</b><br />
      <code>21113032610045</code>
    </td>
    <td align="center" width="33%">
      <img src="public/team/21113032610046.jpg" alt="Muhammad Singgih" width="110" /><br />
      <b>Muhammad Singgih</b><br />
      <code>21113032610046</code>
    </td>
    <td align="center" width="33%">
      <img src="public/team/21113032610047.jpg" alt="Muhammad Tier Sinyo Cahyo Utomo Suharjo" width="110" /><br />
      <b>Muhammad Tier Sinyo Cahyo Utomo Suharjo</b><br />
      <code>21113032610047</code>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <img src="public/team/21113032610048.jpg" alt="Muhammad Zayyinul Fachri" width="110" /><br />
      <b>Muhammad Zayyinul Fachri</b><br />
      <code>21113032610048</code>
    </td>
    <td align="center" width="33%">
      <img src="public/team/21113032610049.jpg" alt="Nadiya Shidqiya Hania" width="110" /><br />
      <b>Nadiya Shidqiya Hania</b><br />
      <code>21113032610049</code>
    </td>
    <td align="center" width="33%">
      <img src="public/team/21113032610050.jpg" alt="Natanael Akenanda Lie" width="110" /><br />
      <b>Natanael Akenanda Lie</b><br />
      <code>21113032610050</code>
    </td>
  </tr>
</table>

---

## Referensi

1. G. W. Hart, *"Nonintrusive Appliance Load Monitoring,"* Proceedings of the IEEE, vol. 80, no. 12, pp. 1870–1891, Dec. 1992.
2. J. Z. Kolter, S. Batra, and A. Y. Ng, *"Energy Disaggregation via Discriminative Sparse Coding,"* in Advances in Neural Information Processing Systems (NIPS), vol. 23, 2010, pp. 1153–1161.
3. D. D. Lee and H. S. Seung, *"Algorithms for Non-negative Matrix Factorization,"* in Advances in Neural Information Processing Systems (NIPS), vol. 13, 2000, pp. 556–562.
4. IEEE, *IEEE Std 1459-2025: Standard Definitions for the Measurement of Electric Power Quantities Under Sinusoidal, Nonsinusoidal, Balanced, or Unbalanced Conditions*, IEEE Power and Energy Society, 2025.
5. G. Strang, *Introduction to Linear Algebra*, 5th ed., Wellesley-Cambridge Press, 2016.
