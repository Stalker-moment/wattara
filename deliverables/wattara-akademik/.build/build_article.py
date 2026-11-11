from pathlib import Path
from docx import Document
from docx.shared import Pt, Cm, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.section import WD_SECTION_START
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
import json

ROOT=Path.cwd().parent
D=Document();s=D.sections[0]
s.page_width=Cm(21);s.page_height=Cm(29.7)
s.top_margin=Cm(1.7);s.bottom_margin=Cm(1.7);s.left_margin=Cm(1.7);s.right_margin=Cm(1.7)
for name in ['Normal','Title','Heading 1','Heading 2','Caption']:
 st=D.styles[name];st.font.name='Times New Roman';st.font.color.rgb=RGBColor(0,0,0)
D.styles['Normal'].font.size=Pt(10)
D.styles['Normal'].paragraph_format.space_after=Pt(5)
D.styles['Normal'].paragraph_format.line_spacing=1.07
D.styles['Normal'].paragraph_format.alignment=WD_ALIGN_PARAGRAPH.JUSTIFY
D.styles['Title'].font.size=Pt(19);D.styles['Title'].font.bold=True
for n in ['Heading 1','Heading 2']:
 D.styles[n].font.size=Pt(11 if n=='Heading 1' else 10)
 D.styles[n].font.bold=True
 D.styles[n].paragraph_format.space_before=Pt(10)
 D.styles[n].paragraph_format.space_after=Pt(5)
D.styles['Caption'].font.size=Pt(9)
D.styles['Caption'].paragraph_format.keep_with_next=True
for st in D.styles:
 for node in list(st.element.iter()):
  if node.tag==qn('w:pBdr'):
   node.getparent().remove(node)
  if node.tag==qn('w:rFonts'):
   for attr in list(node.attrib):
    if 'Theme' in attr:del node.attrib[attr]
 for prop in ['ascii','hAnsi','eastAsia','cs']:
  st.element.get_or_add_rPr().get_or_add_rFonts().set(qn('w:'+prop),'Times New Roman')

def p(t):return D.add_paragraph(t)
def eq(t):
 a=D.add_paragraph();a.alignment=WD_ALIGN_PARAGRAPH.CENTER
 m=OxmlElement('m:oMath');r=OxmlElement('m:r');tx=OxmlElement('m:t');tx.text=t;r.append(tx);m.append(r);a._p.append(m)
 a.paragraph_format.space_before=Pt(6);a.paragraph_format.space_after=Pt(6)
def table(title,rows):
 D.add_paragraph(title,style='Caption');t=D.add_table(rows=1,cols=len(rows[0]));t.style='Table Grid'
 for i,values in enumerate(rows):
  cells=t.rows[0].cells if i==0 else t.add_row().cells
  for j,v in enumerate(values):
   cells[j].text=str(v)
   for a in cells[j].paragraphs:
    a.paragraph_format.space_after=Pt(3);a.paragraph_format.space_before=Pt(3);a.paragraph_format.line_spacing=1;a.alignment=WD_ALIGN_PARAGRAPH.LEFT
    for r in a.runs:r.font.size=Pt(9);r.bold=i==0
  pr=t.rows[i]._tr.get_or_add_trPr();pr.append(OxmlElement('w:cantSplit'))
  if i==0:pr.append(OxmlElement('w:tblHeader'))

a=D.add_paragraph('Wattara untuk Estimasi Beban Listrik Kamar Kos Menggunakan Model Nonnegatif dengan Kamus Tetap',style='Title');a.alignment=WD_ALIGN_PARAGRAPH.CENTER
a=p('[Nama Penulis]   [NIM]\n[Program Studi], [Universitas]\n[Email Penulis]');a.alignment=WD_ALIGN_PARAGRAPH.CENTER
p('Abstrak').runs[0].bold=True
p('Pemantauan listrik kamar kos dengan satu sensor menghasilkan sinyal gabungan yang sulit dihubungkan secara unik dengan perangkat penyusunnya. Artikel ini menyajikan perancangan dan implementasi Wattara, aplikasi web yang mengestimasi kontribusi lima kategori perangkat melalui model nonnegatif dengan kamus profil tetap. Model memakai daya aktif dan fitur nonaktif turunan, enumerasi keadaan, serta bounded nonnegative least squares melalui coordinate descent. Sistem mempertahankan residual dan menandai keadaan ambigu agar kecocokan energi tidak disalahartikan sebagai ketepatan identifikasi. Implementasi menyediakan monitor, kalibrasi, riwayat, animasi perhitungan dan inspeksi data mentah. Pada snapshot sensor asli tanggal 9 November 2026 pukul 07.00–07.59 WIB, 60 titik memuat energi terukur 0,098 kWh. Model mengalokasikan 0,080107 kWh dengan residual 0,017893 kWh. Verifikasi perangkat lunak menghasilkan 26 uji unit dan 76 uji browser lulus serta build produksi berhasil. Temuan tersebut mendukung konsistensi implementasi dan integrasi data, tetapi belum mengukur presisi identitas perangkat karena ground truth lapangan berlabel belum tersedia. Artikel juga merumuskan protokol evaluasi lanjutan dan pemetaan bukti pembelajaran terhadap kriteria IABEE.')
p('Kata kunci: NMF, NILM, bounded NNLS, PZEM, residual, aljabar linear.').runs[0].italic=True
p('Abstract').runs[0].bold=True
p('A single electricity sensor in a boarding room measures an aggregate signal whose appliance contributions are generally not uniquely identifiable. This work presents Wattara, a web application that estimates five appliance categories using a fixed nonnegative dictionary. The implementation combines active power and a derived nonactive feature with state enumeration and bounded nonnegative least squares. Residual consumption and ambiguous alternatives remain visible. A real sensor snapshot containing 60 minutes on 9 November 2026 measures 0.098 kWh. The model allocates 0.080107 kWh and retains 0.017893 kWh as residual. Software verification passes 26 unit tests and 76 browser tests, and the production build succeeds. These findings demonstrate implementation consistency rather than field classification accuracy. A labeled evaluation protocol and an evidence mapping to IABEE learning outcomes define the next validation steps.')
s=D.add_section(WD_SECTION_START.CONTINUOUS)
cols=s._sectPr.xpath('./w:cols')[0];cols.set(qn('w:num'),'2');cols.set(qn('w:space'),'360')

BODY='''
# I Pendahuluan
Pemakaian listrik kamar kos merupakan gabungan beban dengan karakteristik berbeda. Kipas cenderung bertahan pada daya yang relatif stabil, sedangkan charger laptop berubah mengikuti kondisi baterai dan beban komputasi. Setrika memiliki elemen resistif yang diputus oleh termostat. Meter agregat menunjukkan jumlah konsumsi, tetapi tidak langsung menjelaskan perangkat yang bertanggung jawab atas perubahannya. Nonintrusive load monitoring atau NILM mempelajari pemisahan sinyal gabungan menjadi kontribusi perangkat [1], [2].

Satu sensor menarik untuk proyek perkuliahan karena mengurangi kebutuhan pengukuran pada setiap stopkontak. Pilihan ini sekaligus memperbesar ketidakpastian. Daya aktif yang sama dapat terbentuk oleh beberapa kombinasi alat. Sistem berbasis ambang berurutan dapat mengaktifkan indikator beban kecil ketika satu alat berdaya besar menyala. Keluaran model karena itu perlu mempertimbangkan kombinasi keadaan, menyisakan konsumsi yang tidak cocok, dan menjelaskan keterbatasan identifikasi.

Wattara dikembangkan sebagai tugas akhir mata kuliah Aljabar Linear dengan data PZEM dari kamar kos pengguna. Pertanyaan yang ditangani adalah bagaimana menyusun estimasi kontribusi nonnegatif yang konsisten dengan meter, bagaimana menyatakan keadaan ambigu, dan bagaimana menghubungkan ringkasan dengan sampel sumber. Kontribusi aplikasi meliputi kamus tetap untuk menjaga identitas profil, alokasi energi yang menyertakan residual, dan antarmuka penjelasan perhitungan. Artikel membedakan pengujian kode dari eksperimen lapangan berlabel. Tidak ada hasil perbandingan precision antaralgoritma karena data pembanding tersebut belum dikumpulkan.

# II Dasar Teori dan Penelitian Terkait
## A Representasi matriks nonnegatif
NMF mendekati matriks bernilai nonnegatif sebagai perkalian dua faktor nonnegatif. Lee dan Seung membahas pembaruan iteratif untuk mencari faktor tersebut [3]. Dengan orientasi yang dipakai pada artikel ini, V berukuran N × F menyimpan N sampel dan F fitur, W berukuran N × K menyimpan aktivasi, dan H berukuran K × F menyimpan K profil. Representasi dan objektif dasarnya dinyatakan pada Persamaan (1) dan (2).

= V ≈ WH,  W ≥ 0,  H ≥ 0     (1)
= min ‖V − WH‖²     (2)

Implementasi Wattara mempertahankan H sebagai kamus profil agar setiap baris terhubung dengan perangkat dan mode yang diketahui. W dicari melalui optimasi berbatas pada kandidat keadaan. Jadi, aplikasi tidak memperbarui W dan H secara bebas dengan multiplicative updates. Penyebutan yang tepat adalah model nonnegatif dengan kamus tetap atau fixed-dictionary sparse state matching yang terinspirasi NMF. Objektif dasar tetap membantu menjelaskan hubungan pengukuran, basis dan koefisien.

## B Disagregasi dengan sparse coding
Kolter, Batra, dan Ng mempelajari sparse coding untuk disagregasi serta melatih kamus secara diskriminatif menggunakan data sumber individual [2]. Wattara memakai gagasan kombinasi sedikit profil aktif, tetapi tidak mereproduksi pelatihan diskriminatif paper tersebut. Kamus awal berasal dari asumsi nominal, sedangkan kalibrasi lokal memberi jalur penggantian dengan pengukuran terisolasi. Ketepatan yang dilaporkan dalam paper tidak dapat dipindahkan menjadi angka akurasi aplikasi ini.

## C Fitur listrik dan identifiabilitas
Fitur utama ialah daya aktif P. Tegangan dan arus, bila tersedia, membentuk daya semu S. Besaran nonaktif D dihitung melalui Persamaan (3). Notasi D mengikuti kode proyek dan bukan definisi umum daya distorsi. Pada beban nonlinear, besaran ini tidak sama dengan daya reaktif fundamental bertanda Q. Definisi daya untuk kondisi nonsinusoidal perlu diperhatikan [4].

= S = VI,  D = √max(0, S² − P²)     (3)

D bergantung pada P dan S. Memakai S, P dan D tidak menghasilkan tiga informasi independen. Dengan dua fitur dan lima perangkat, rank kamus paling tinggi dua sehingga aktivasi umumnya tidak unik. Pembatas keadaan mengurangi kandidat, tetapi tidak menambah informasi sensor. Penjumlahan D antarbeban digunakan sebagai pendekatan pencocokan yang memerlukan pengujian kombinasi nyata. Ketika fitur listrik hilang, model tidak menggantinya dengan tegangan konstan yang diklaim sebagai pengukuran.

# III Metode dan Perancangan Sistem
## A Data dan lingkup perangkat
Data berasal dari API telemetry PZEM yang telah dipakai di kamar kos. Rincian implementasi mengikuti kode sumber proyek [6]. Sistem memantau kipas, charger laptop, charger HP, pompa galon atau beban siaga, dan setrika. Data terbaru menyediakan timestamp serta besaran listrik yang tersedia. Riwayat menyediakan agregat menurut resolusi waktu. Snapshot artikel diambil melalui route lokal pada 10 November 2026 untuk rentang 9 November 2026 pukul 07.00–07.59 WIB. Sebanyak 60 titik per menit tersedia, tanpa label on/off masing-masing alat.

Energi interval dan energi meter kumulatif dibedakan. usageKwh dalam riwayat menyatakan energi interval, sedangkan energy pada log mentah menyatakan pembacaan meter kumulatif. Menjumlahkan seluruh pembacaan kumulatif akan menghasilkan konsumsi yang keliru. Timestamp ditampilkan dalam Asia/Jakarta. Aplikasi tidak menginterpolasi rata-rata menit menjadi kiriman sensor pada detik yang tidak tersedia.

@PROFILES

Nilai kamus pada Tabel I adalah asumsi awal dalam konfigurasi, bukan hasil kalibrasi alat milik pengguna. Profil laptop memperluas variasi operasi yang dapat dicocokkan. Pompa tetap kandidat, tanpa aturan yang mewajibkannya selalu aktif. Frekuensi dan energi meter tersedia untuk inspeksi, tetapi tidak menjadi fitur independen tambahan pada solver dua fitur.

## B Normalisasi dan enumerasi keadaan
Target v dibentuk dari P dan D yang dinormalisasi. Skala mengikuti implementasi: σP = max(2, 0,025P) dan σD = max(3, 0,08D). Normalisasi mengatur bobot kesalahan fitur dengan rentang berbeda. Ketika informasi listrik tidak tersedia, komponen kedua tidak diberi bukti buatan. Solver memperlakukan daya kurang dari 1 W sebagai idle.

= v = [P/σP, D/σD]     (4)

Algoritma mengelompokkan profil menurut perangkat dan mengenumerasi keadaan tidak aktif atau satu mode aktif per alat. Laptop tidak diaktifkan sekaligus pada mode ringan dan pengisian tinggi. Penyaringan awal membatasi kandidat yang kebutuhan daya minimumnya tidak sesuai pembacaan. Pembatas ini mengurangi kebebasan solusi sambil menjaga makna setiap profil.

## C Bounded NNLS dan pemilihan kandidat
Baris basis b_k berasal dari profil yang telah dinormalisasi dengan skala sampel. Koefisien kandidat mulai dari satu dan diperbarui melalui 45 sapuan coordinate descent. Persamaan (5) menghitung kontribusi koordinat setelah mengeluarkan perkiraan koordinat lain. clip membatasi aktivasi pada [1 − τ_k, 1 + τ_k], dengan τ_k sebagai toleransi profil.

= rₖ = v − Σₗ≠ₖ bₗwₗ;  wₖ ← clip(bₖᵀrₖ / bₖᵀbₖ)     (5)

Skor memakai kesalahan rekonstruksi fitur, jumlah profil aktif K_a dan deviasi dari kondisi nominal. Persamaan (6) dan (7) mengikuti parameter kode, bukan hasil tuning menggunakan ground truth lapangan. Penalti jumlah profil mengurangi kecenderungan menambahkan banyak perangkat kecil hanya untuk memperbaiki residual secara marginal.

= J = ‖v − Σₖ bₖwₖ‖² + 0,9Kₐ + Ω     (6)
= Ω = Σₖ 0,08((wₖ − 1)/0,2)²     (7)

Kandidat dengan jarak skor paling banyak 1,5 dari terbaik dan squared error kurang dari 9 menjadi alternatif yang masuk akal. Perbedaan identitas antaralternatif memicu status ambigu. Bila error kandidat terbaik terlalu besar atau tidak ada profil cocok, kontribusi dikenali dikosongkan dan daya menjadi residual. Ambang tersebut adalah parameter eksperimen, bukan probabilitas statistik.

## D Residual dan alokasi energi
Kontribusi perangkat berasal dari koefisien dikali daya profil. Bila jumlahnya melampaui meter, aplikasi menurunkannya secara proporsional. Aplikasi tidak menaikkan estimasi agar seluruh konsumsi selalu teralokasi. Residual mempertahankan selisih terhadap meter setelah pembulatan. Konservasi pada Persamaan (8) merupakan invarian pengujian, bukan ukuran akurasi klasifikasi.

= Pᵢ = Σₖ P̂ᵢₖ + Pᵣₑₛ,ᵢ     (8)
= Eᵢₖ = Eᵢ P̂ᵢₖ / Pᵢ     (9)
= Eₜₒₜₐₗ = Σᵢ Eᵢ     (10)

Persamaan (9) berlaku untuk P_i positif. Pada daya nol, sistem menghindari pembagian nol dan mempertahankan energi interval yang belum teralokasi sebagai residual. Riwayat jam, hari, bulan dan tahun diperlakukan sebagai ringkasan energi. Rata-rata jam tidak menetapkan identitas alat yang aktif pada setiap menit. Karena itu, estimasi perangkat hanya dihitung pada data menit dengan kamus nominal untuk rentang tersebut.

## E Kalibrasi profil
Kalibrasi meminta satu perangkat terisolasi dan mengumpulkan 15 timestamp baru saat beban stabil. Respons polling berulang pada timestamp yang sama tidak menambah sampel. Profil memakai median P dan fitur nonaktif. Deviasi daya maksimum melebihi 25 persen dari median menyebabkan rekaman ditolak. Toleransi profil hasil kalibrasi dibatasi 6 sampai 25 persen menurut variasi sampel. Kondisi baterai penuh dan pengisian laptop direkam sebagai mode berbeda.

Profil tersimpan di localStorage browser, dapat diekspor, dan diterapkan pada monitor realtime. Kamus riwayat server belum otomatis membaca profil browser. Perbandingan monitor terkalibrasi dengan riwayat nominal harus menyebutkan konfigurasi yang berbeda. Sesi kalibrasi perlu dipisahkan dari sesi evaluasi agar keberhasilan pada sampel pelatihan tidak disalahartikan sebagai generalisasi.

# IV Implementasi dan Transparansi Data
Aplikasi menggunakan Next.js, React, TypeScript dan chart berbasis canvas. Route server menghubungkan dashboard dengan API sensor. Monitor meminta pembacaan terbaru sekitar dua detik setelah permintaan sebelumnya selesai. Tempo polling tersebut tidak menjamin interval kiriman sensor tepat dua detik. Lima log terbaru mengisi chart awal dan digabung berdasarkan timestamp. Status lama, terputus atau dijeda tidak diperlakukan sebagai bukti bahwa perangkat sedang aktif.

Riwayat mempertahankan semua titik dalam rentang yang dimuat, sampai 1.440 titik menit pada satu hari. Pengelompokan canvas menekan beban rendering tanpa mengubah total energi. Cache, pembatalan permintaan dan pembatasan konkurensi mencegah respons lama menimpa pilihan terbaru. Pengelompokan visual tidak mengubah resolusi data sumber untuk tabel dan animasi.

Pemutar satu data merekam langkah koordinat kandidat terpilih dari solver yang sama. Pemutar seluruh rentang merangkum hasil tiap sampel secara kronologis. Prefix sum mendukung seek maju dan mundur tanpa energi ganda. Titik aktif dapat dibuka sebagai trace detail. Tampilan membedakan daya sesaat, energi interval, akumulasi sampai posisi aktif dan total rentang. Tidak ada permintaan sensor tambahan hanya karena pengguna memutar animasi.

Data sensor menyediakan tabel, JSON berwarna, rincian menit dan log bertimestamp detik. Jumlah sampel agregat tidak menjamin seluruh log mentah masih dapat diambil. Route meneruskan filter yang diminta dan antarmuka menampilkan cakupan respons backend. Dukungan historis perlu dibuktikan dengan isi respons, bukan hanya parameter URL. Pembacaan meter kumulatif pada log diberi konteks agar tidak tertukar dengan energi interval.

Data konsumsi dapat mengungkap pola aktivitas penghuni. Dokumentasi publik sebaiknya menyamarkan identitas sensor dan lokasi spesifik. Kredensial API tetap di sisi server dan tidak disertakan dalam artefak akademik. Pemasangan bagian sensor yang terhubung ke listrik utama memerlukan prosedur keselamatan dan penanggung jawab kompeten. Artikel berfokus pada pengolahan data dan tidak memberi petunjuk penyambungan listrik utama.

# V Hasil Verifikasi dan Contoh Analisis
## A Verifikasi perangkat lunak
Pengujian ulang versi lokal pada 10 November 2026 menghasilkan 26 uji unit lulus, 76 uji browser lulus, serta build produksi berhasil. Cakupan mencakup konservasi daya pada 32 subset perangkat, beban tunggal, profil tumpang tindih, data kosong, data lama, cache, kalender, trace solver, token JSON dan prefix sum untuk 1.440 titik. Angka 32 menyatakan semua subset lima kategori dalam fixture, bukan 32 eksperimen fisik.

@TESTS

Viewport browser mencakup desktop 1.440 × 1.100 piksel, mobile 390 × 844, mobile kecil 320 × 740 dan tablet 768 × 1.024. Pengujian memeriksa interaksi serta overflow, tetapi tidak menggantikan uji kegunaan dengan responden. Fixture mengontrol masukan agar hasil dapat diulang. Kelulusan fixture berbasis signature tidak membuktikan generalisasi pada alat yang berbeda.

## B Snapshot sensor asli
Snapshot satu jam memuat energi meter 0,098000 kWh. Model mengalokasikan 0,080107 kWh dan menyisakan 0,017893 kWh setelah pembulatan enam desimal. Jumlah keduanya sesuai energi meter. Biaya aplikasi sebesar Rp142 setelah pembulatan memakai parameter tarif Rp1.444,70 per kWh. Parameter ini belum diverifikasi sebagai tarif pelanggan yang sebenarnya dan tidak dipakai untuk klaim penghematan.

@ENERGY

Porsi energi teralokasi adalah 81,74 persen. Angka ini hanya menyatakan proporsi energi yang diberikan kepada kamus. Laptop menerima alokasi terbesar, tetapi tanpa label lapangan angka itu tidak membuktikan laptop benar-benar menjadi beban dominan. Alokasi nol pada setrika juga tidak mengonfirmasi keadaan fisik colokan. Interpretasi mengikuti batas informasi yang tersedia.

RMSE residual daya aktif pada respons snapshot sekitar 56,06 W. Nilai itu menggambarkan ketidakcocokan daya setelah alokasi dalam rentang tersebut. RMSE, porsi energi teralokasi dan konservasi menjawab pertanyaan berbeda. Ketiganya tidak boleh diubah menjadi satu angka akurasi klasifikasi. Ketepatan identitas memerlukan label aktual tiap perangkat pada waktu yang sama.

# VI Pembahasan dan Evaluasi Lanjutan
Implementasi mendukung Wattara sebagai alat eksplorasi data dan pembelajaran aljabar linear. Hubungan vektor pengukuran, profil, koefisien dan residual terlihat pada animasi serta tabel sumber. Masalah identifiabilitas tetap mendasar: rekonstruksi baik masih dapat memilih kombinasi alat yang salah. Penalti dan toleransi memilih satu penjelasan dari beberapa kemungkinan tanpa menambah informasi pengukuran.

Evaluasi berikutnya perlu mencakup beban tunggal, setiap mode charger, kondisi nol beban, dan kombinasi dua atau tiga perangkat. Setiap sesi merekam timestamp, status aktual, kondisi baterai, kecepatan kipas dan siklus termostat. Sesi uji dikumpulkan setelah kalibrasi pada waktu berbeda. Meter per perangkat diperlukan untuk membandingkan daya. Catatan on/off cukup untuk deteksi biner, tetapi tidak untuk MAE watt per alat.

@EVAL

Precision dihitung sebagai TP/(TP+FP), recall sebagai TP/(TP+FN), dan F1 sebagai rata-rata harmonik keduanya. Definisi aktif dan penyelarasan timestamp harus ditetapkan sebelum evaluasi. Kasus penyebut nol perlu dilaporkan dengan aturan konsisten. Ambigu dan unknown tidak boleh dihapus agar skor tampak lebih tinggi. Laporkan pula cakupan keputusan pasti sehingga kemampuan menolak kondisi sulit terlihat.

MAE daya memerlukan pasangan estimasi dan meter individual. Kesalahan energi perlu memakai interval yang sama. Perbandingan profil nominal dan profil terkalibrasi harus memakai sesi uji identik tanpa kebocoran data. Belum ada target angka presisi yang dinyatakan telah tercapai. Perubahan fitur atau sensor selanjutnya harus didasarkan pada pola kesalahan, khususnya ketika dua perangkat tetap tidak dapat dibedakan.

# VII Keterkaitan dengan Pembelajaran Teknik
Kriteria IABEE versi 2023a menilai capaian program pendidikan, bukan format artikel atau sertifikasi aplikasi [5]. Pemetaan berikut menghubungkan bukti proyek dengan kemampuan relevan. Penetapan CPL dan rubrik tetap menjadi kewenangan program studi. Tabel tidak menyatakan semua capaian telah terpenuhi.

@IABEE

Siklus perbaikan memakai label lapangan untuk menilai profil, memperbarui rancangan dan menguji sesi baru. Bukti kerja tim belum dinilai karena pembagian peran belum terdokumentasi. Versi data, konfigurasi dan hasil uji perlu terlacak agar proses pembelajaran dapat diperiksa.

# VIII Kesimpulan
Wattara menerapkan estimasi beban kos melalui kamus nonnegatif tetap, enumerasi keadaan dan bounded NNLS. Sistem mempertahankan residual, mengungkap ambiguitas dan menelusurkan data sensor ke perhitungan. Verifikasi kode serta integrasi snapshot nyata mendukung konsistensi perangkat lunak. Pada contoh satu jam, energi model dan residual mempertahankan total meter 0,098 kWh.

Artikel belum menyimpulkan precision atau recall identitas perangkat di lapangan. Keterbatasan fitur, variasi mode, pendekatan besaran nonaktif dan perbedaan kamus realtime dengan riwayat masih memerlukan evaluasi. Pengumpulan ground truth terpisah dari kalibrasi, pengukuran per perangkat dan analisis kasus ambigu menjadi pekerjaan berikutnya. Kontribusi saat ini ialah prototipe transparan untuk pembelajaran dan pengujian lanjutan.

# Referensi
[1] G. W. Hart, “Nonintrusive Appliance Load Monitoring,” Proceedings of the IEEE, vol. 80, no. 12, pp. 1870–1891, 1992. Bibliografi penulis: https://www.georgehart.com/research/nalmrefs.html

[2] J. Z. Kolter, S. Batra, dan A. Y. Ng, “Energy Disaggregation via Discriminative Sparse Coding,” Advances in Neural Information Processing Systems, vol. 23, 2010. https://www.cs.cmu.edu/~zkolter/pubs/kolter-nips10.pdf

[3] D. D. Lee dan H. S. Seung, “Algorithms for Non-negative Matrix Factorization,” Advances in Neural Information Processing Systems, vol. 13, NIPS 2000. https://papers.nips.cc/paper_files/paper/2000/hash/f9d1152547c0bde01830b7e8bd60024c-Abstract.html

[4] IEEE, IEEE Std 1459-2025, Standard Definitions for the Measurement of Electric Power Quantities Under Sinusoidal, Nonsinusoidal, Balanced, or Unbalanced Conditions, 2025. https://ieeexplore.ieee.org/document/11004570

[5] IABEE, Accreditation Criteria for Engineering Programs, Common Criteria and Criteria Guide, version 2023a, 2024. Dokumen resmi: https://iabee.or.id/ bagian Unduhan Dokumen. Diakses 10 November 2026.

[6] Wattara, kode lokal web-alin-kos-test, terutama loadSolver.ts, alinNmf.ts, playback.ts, RealtimeMonitor.tsx, HistoryPlayback.tsx dan RawDataDetailed.tsx; snapshot API 9 November 2026 pukul 07.00–07.59 WIB; verifikasi 10 November 2026. Artefak proyek, belum merupakan publikasi eksternal.
'''
actual=json.loads(Path('sensor-hour.json').read_text())
for block in BODY.strip().split('\n\n'):
 block=block.strip()
 if block.startswith('## '):
  lines=block.splitlines();D.add_heading(lines[0][3:],2)
  if len(lines)>1:p(' '.join(lines[1:]))
 elif block.startswith('# '):
  lines=block.splitlines();D.add_heading(lines[0][2:],1)
  if len(lines)>1:
   rest='\n'.join(lines[1:]);
   if rest.startswith('## '):
    sub=rest.splitlines();D.add_heading(sub[0][3:],2);p(' '.join(sub[1:]))
   else:p(rest)
 elif block.startswith('= '):
  for line in block.splitlines():eq(line.removeprefix('= '))
 elif block=='@PROFILES':table('Tabel I Profil nominal awal', [['Perangkat','P dalam W','Kondisi'],['Kipas','42','Nominal'],['Laptop','16 / 52 / 65','Ringan / nominal / tinggi'],['HP','22','Nominal'],['Pompa','3,5','Kandidat aktif'],['Setrika','350','Elemen bekerja']])
 elif block=='@TESTS':table('Tabel II Verifikasi implementasi',[['Pemeriksaan','Hasil','Makna'],['Unit','26 / 26','Invarian / fixture'],['Browser','76 / 76','Empat viewport'],['Build','Berhasil','Kompilasi / tipe'],['API nyata','60 titik','Satu rentang']])
 elif block=='@ENERGY':
  rows=[['Komponen','Energi kWh','Porsi %']]
  for x in actual['applianceBreakdown']:
   name=x['name'].replace('Charger Pompa Galon & Standby','Pompa / siaga').replace('Belum teridentifikasi','Residual')
   rows.append([name,f"{x['totalKwh']:.6f}",f"{x['totalKwh']/0.098*100:.2f}"])
  rows.append(['Meter','0.098000','100.00']);table('Tabel III Alokasi 9 November 2026 pukul 07.00 sampai 07.59 WIB',rows)
 elif block=='@EVAL':table('Tabel IV Rencana evaluasi berlabel',[['Skenario','Variasi','Bukti'],['Tunggal','Semua alat / mode','Label on/off'],['Charger','Penuh / mengisi','Kondisi baterai'],['Kombinasi','Dua / tiga alat','Label simultan'],['Unknown','Di luar kamus','Label alat'],['Sesi baru','Setelah kalibrasi','Timestamp / profil']])
 elif block=='@IABEE':table('Tabel V Pemetaan bukti ke IABEE',[['Butir','Bukti','Asesmen'],['1.2.a','Matriks / optimasi','Penjelasan model'],['1.2.b / d','Rancangan berbatas','Alasan desain'],['1.2.c','Uji dan rencana','Data berlabel'],['1.2.e','Alat dan batasnya','Reproduksi'],['1.2.f / i','Artikel / residual','Komunikasi / etika']])
 else:
  a=p(block.replace('\n',' '))
  if block.startswith('['):
   a.paragraph_format.keep_together=True
   a.paragraph_format.alignment=WD_ALIGN_PARAGRAPH.LEFT
   for r in a.runs:r.font.size=Pt(9)
s=D.add_section(WD_SECTION_START.CONTINUOUS)
s._sectPr.xpath('./w:cols')[0].set(qn('w:num'),'1')
for s in D.sections:
 a=s.footer.paragraphs[0];a.clear();a.alignment=WD_ALIGN_PARAGRAPH.CENTER
 f=OxmlElement('w:fldSimple');f.set(qn('w:instr'),'PAGE');a._p.append(f)
D.core_properties.title='Wattara untuk Estimasi Beban Listrik Kamar Kos'
D.core_properties.subject='Artikel teknik dengan pemetaan bukti pembelajaran IABEE'
D.core_properties.author=''
out=ROOT/'output/03_Artikel_Wattara_IABEE.docx';D.save(out)
print(out);print('Words',sum(len(a.text.split()) for a in D.paragraphs))
