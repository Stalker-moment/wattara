# Dokumentasi Perangkat Keras — Alat Wattara (ESP32 + PZEM-004T v3.0)

Dokumen ini menjelaskan spesifikasi perangkat keras (*hardware*), skema pengkabelan (*wiring*), arsitektur firmware Dual-Core FreeRTOS, panduan menu LCD/Keypad, serta protokol telemetri **Alat Wattara** yang terpasang di kamar kos untuk memasok data listrik *realtime* ke platform disagregasi beban **Wattara** (Proyek Akhir Mata Kuliah Aljabar Linier).

> **Lokasi Source Code Firmware:** `BE-TopsGarden/hardware/BedRoom/Final-Program/Final-Program.ino` (varian produksi `GARDEN_OS v4`) dan `PZEM-Program/PZEM-Program.ino` (varian minimalis PZEM + LCD).

---

## 1. Arsitektur End-to-End Alat Wattara

Satu sensor **PZEM-004T v3.0** dipasang pada sumber listrik utama kamar kos untuk membaca 6 parameter AC ($V, I, P, E, f, \text{PF}$) tiap **2 detik**. Data ditampilkan langsung di LCD 20×4 lokal dan dikirim via WiFi ke server API untuk diurai oleh solver **Fixed-Dictionary Sparse Bounded NNLS ($V \approx WH$)** di web Wattara.

```mermaid
flowchart LR
    PLN["Jalur PLN 220V AC\n(1 Kabel Fasa via CT)"] --> PZEM["PZEM-004T v3.0\n(Modbus RTU)"]
    PZEM -->|"UART2 GPIO 16/17"| C0["ESP32 Core 0\n(FreeRTOS Task / 2s)"]
    C0 -->|"Offline Ring-Buffer\n60 Record + HTTP POST"| API["Backend API\ngardenapi.tierkun.my.id"]
    API --> WEB["Web Wattara (Next.js)\nDisagregasi NMF [P, D]"]
    KP["Keypad 3×4 + LDR"] --> C1["ESP32 Core 1\n(UI Non-Blocking)"]
    C0 -.->|"Volatile Telemetry"| C1
    C1 --> LCD["LCD 20×4 I2C\n+ PWM Backlight"]
    C1 --> RLY["Relay 2 Channel"]
```

### Keunggulan Firmware (`Final-Program.ino`)
- **Dual-Core FreeRTOS:** Core 0 khusus membaca Modbus PZEM-004T, mengirim HTTP POST, mengelola *offline queue*, dan mengambil cuaca Open-Meteo; Core 1 khusus merespons tombol Keypad 3×4 (debounce 10 ms) dan LCD tanpa *lag*.
- **Offline Ring-Buffer (60 Slot):** Menampung hingga 60 sampel telemetri di RAM ESP32 jika WiFi/server terputus, lalu otomatis mengirim ulang (*flush* FIFO) saat koneksi kembali normal.
- **Kontrol Kecerahan Adaptif (PWM + LDR):** Meredupkan LCD otomatis saat lampu kamar dimatikan (`40/255` gelap, `255/255` terang) dengan transisi halus + *screensaver* tersimpan di NVS Flash (`Preferences`).
- **Remote Energy Reset:** Merespons perintah `{"command": "RESET_ENERGY"}` dari API untuk mereset register kWh PZEM dari jarak jauh.

---

## 2. Daftar Komponen (BOM)

| Komponen | Spesifikasi | Fungsi |
| :--- | :--- | :--- |
| **ESP32 DevKit** | Dual-Core 240 MHz, WiFi | Mikrokontroler utama, FreeRTOS, NTP, & HTTP Client |
| **PZEM-004T v3.0** | 80–260V AC, CT 100A, UART Modbus | Pengukuran $V, I, P, E, f, \text{PF}$ akurasi tinggi |
| **LCD 20×4 I2C** | Alamat `0x27` (PCF8574) | Tampilan lokal daya, menu perangkat, sistem, & cuaca |
| **Keypad Matrix 3×4** | 12 Tombol (`0–9`, `*`, `#`) | Navigasi 5 menu & input jadwal `HH:MM` |
| **Sensor LDR Digital** | Output `DO` + trimpot ambang | Deteksi gelap/terang & otomatisasi lampu `AUTO_SUN` |
| **Relay 2 Channel** | Modul 5V | Saklar aktuator beban lokal |
| **Adaptor 5V DC** | 5V ≥ 1.5A / 2A | Catu daya stabil ESP32 (VIN), PZEM TTL, LCD, & Relay |

---

## 3. Keselamatan Listrik AC 220V

> [!CAUTION]
> **PERINGATAN TEGANGAN TINGGI 220V AC**
> 1. **Matikan MCB / cabut steker PLN** sebelum memasang atau memodifikasi jalur AC pada PZEM-004T.
> 2. **Pemasangan CT Clamp:** Masukkan **HANYA 1 KABEL (Fasa / Line)** melalui kumparan CT. Memasukkan kabel Fasa dan Netral bersamaan menyebabkan medan magnet saling meniadakan sehingga arus selalu terbaca **0,000 A**.
> 3. Tempatkan modul PZEM-004T dalam *box enclosure* isolator agar papan PCB AC tidak tersentuh.

---

## 4. Mapping Pinout GPIO ESP32

| Komponen | Pin Modul | GPIO ESP32 | Protokol / Mode | Keterangan |
| :--- | :--- | :--- | :--- | :--- |
| **PZEM-004T v3.0** | `TX` / `RX` | **GPIO 16 (RX2)** / **GPIO 17 (TX2)** | Hardware Serial2 | Modbus RTU 9600 bps (VCC ke **5V**) |
| **LCD 20×4 I2C** | `SDA` / `SCL` | **GPIO 21** / **GPIO 22** | I2C (`0x27`) | VCC ke **5V** |
| | `LED+` *(jumper lepas)* | **GPIO 2** | PWM 5 kHz, 8-bit | Pengatur kecerahan backlight halus |
| **Keypad 3×4** | `Row 1–4` | **GPIO 13, 12, 14, 27** | Digital I/O | Merah, Ungu, Biru, Kuning |
| | `Col 1–3` | **GPIO 26, 25, 33** | Digital I/O | Hijau, Coklat, Orange |
| **LDR Digital** | `DO` | **GPIO 34** | Digital Input | Pin *input-only* (`HIGH` = gelap) |
| **Relay 2 Ch** | `IN 1` / `IN 2` | **GPIO 4** / **GPIO 32** | Digital Output | Kontrol beban 1 & 2 |

### Skematik Elektronik, Pictorial Wiring Route Map & Visualisasi 3D (Revisi v2 & Arsip v1)

Seluruh file *raw* (KiCad 10 `.kicad_sch`, Fusion Electronics `.sch`, Autodesk Fusion 360 `.f3d`/`.step`, Blender `.blend`/`.glb`, dan Pictorial Wiring `.svg`) tersimpan pada `BE-TopsGarden/hardware/BedRoom/` (`schematic-v2/`, `3d-fusion-v2/`, `wiring-diagram-v2/` untuk **Revisi v2 As-Built: Adaptor Eksternal 12V → ESP32 Expansion Base Plate + Steker/Outbow Broco + TB-1504 4-Pole tanpa Relay**, serta `schematic/` & `3d-fusion/` untuk **Arsip v1 dengan Relay 2-Ch**). Salinan gambar presentasi tersedia di [`docs/hardware/v2/`](./docs/hardware/v2/) dan [`docs/hardware/`](./docs/hardware/):

![Real-Photo Wiring Diagram Alat Wattara v2](./docs/hardware/v2/wattara_wiring_real_v2.png)

![Skematik Elektronik Alat Wattara v2](./docs/hardware/v2/wattara_schematic_v2.png)

| 3D Hero v2 (Menu Power) | 3D Internal v2 (TB-1504 di Bawah PZEM) | 3D Exploded Assembly v2 |
| :---: | :---: | :---: |
| ![3D Hero v2](./docs/hardware/v2/wattara_v2_3d_hero_power.png) | ![3D Open v2](./docs/hardware/v2/wattara_v2_3d_internal_open.png) | ![3D Exploded v2](./docs/hardware/v2/wattara_v2_3d_exploded.png) |

### Diagram Skema Ringkas

```text
  PLN 220V AC                     PZEM-004T v3.0                   ESP32 DevKit
  -----------                    +--------------+                 +--------------------+
  Line (L) ---[ CT (1 kabel) ]-->| AC L   TTL TX|---------------->| GPIO 16 (RX2)      |
  Netral (N) ------------------->| AC N   TTL RX|<----------------| GPIO 17 (TX2)      |
                                 +--------------+                 | GPIO 21/22 -> LCD  |
                                                                  | GPIO 2  -> LCD PWM |
  Keypad 3×4 <-------------------- GPIO 13,12,14,27 & 26,25,33 -->| GPIO 34 <- LDR DO  |
                                                                  | GPIO 4/32 -> Relay |
                                                                  +--------------------+
```

---

## 5. Cara Build & Upload Firmware

1. **Software:** Arduino IDE 2.x dengan Board Package **ESP32 by Espressif v3.x** *(diperlukan karena `ledcAttach` menggunakan API Core v3.x)*.
2. **Library Wajib:** `PZEM004Tv30` (Jakub Mandula), `LiquidCrystal I2C`, `Keypad`, dan `ArduinoJson` **v6.x**.
3. **Konfigurasi:** Ubah `ssid`, `password`, `pzemServerUrl`, dan `pzemDeviceId` di bagian atas `Final-Program.ino` (hindari meng-commit password WiFi asli ke repositori publik).
4. **Pantau Serial Monitor (`115200 baud`):**
   ```text
   [DEBUG PZEM] V: 216.4 V | A: 0.452 A | W: 94.2 W | E: 72.415 kWh | F: 50.0 Hz | PF: 0.96
   ```

---

## 6. Navigasi Menu Lokal (`GARDEN_OS v4`)

- **Menu Utama:** `4` / `6` geser carousel (`1. DEVICES`, `2. SYSTEM`, `3. WEATHER`, `4. SETTINGS`, `5. POWER`), `5` pilih.
- **Menu `5. POWER`:** Menampilkan $V$, $I$, $P$, $f$, $E$, $\text{PF}$, dan *bar* daya 0–450 W secara *realtime* (tekan `0` untuk kembali).
- **Menu `1. DEVICES`:** `2`/`8` pilih perangkat, `5` masuk kontrol (`#` ON, `*` OFF, `5` ubah mode `MANUAL`/`AUTO_SUN`/`AUTO_DATETIME`, `1` atur jadwal).
- **Menu `2. SYSTEM` & `4. SETTINGS`:** Memantau RSSI WiFi, IP, RAM, suhu core ESP32, serta mengatur mode *screensaver* (`TIME`/`EYE`).

---

## 7. Format Payload Telemetri

Firmware mengirim `HTTP POST` setiap 2 detik ke `https://gardenapi.tierkun.my.id/api/device/pzem/data`:

```json
{
  "deviceId": "35e824b5-8bd4-4bc1-b023-a133f7388259",
  "voltage": 214.7,
  "current": 1.17,
  "power": 242.5,
  "energy": 84.312,
  "frequency": 50.0,
  "pf": 0.97
}
```

Data mentah inilah yang divisualisasikan pada halaman **Monitor (`/realtime`)**, **Riwayat (`/riwayat`)**, dan **Data Sensor (`/raw-data`)** di aplikasi Web Wattara.

---

## 8. Troubleshooting Singkat

- **`STANDBY 0.0V` / `PZEM:OFFL`:** Cek kabel TX↔RX2 (GPIO 16/17), pastikan VCC sisi TTL PZEM ke **5V**, dan tegangan 220V AC tersambung.
- **Arus selalu `0.00 A`:** Pastikan CT hanya menjepit **1 kabel (Fasa)**, bukan sepasang kabel L+N.
- **Gagal compile `ledcAttach`:** Upgrade ESP32 Board Core ke versi **3.x**.
- **Gagal upload ke ESP32:** Pastikan tidak ada tombol Keypad di baris **GPIO 12** yang tertekan saat proses *flashing*.
