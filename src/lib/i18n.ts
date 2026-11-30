"use client";

import { useEffect, useSyncExternalStore } from "react";

export type LangCode = "id" | "en" | "ja" | "ko" | "zh" | "de";

export interface LanguageOption {
  code: LangCode;
  upper: string;
  nativeName: string;
  googleCode: string;
  htmlLang: string;
}

export const LANGUAGES: LanguageOption[] = [
  { code: "id", upper: "ID", nativeName: "Bahasa Indonesia", googleCode: "id", htmlLang: "id" },
  { code: "en", upper: "EN", nativeName: "English", googleCode: "en", htmlLang: "en" },
  { code: "ja", upper: "JA", nativeName: "日本語", googleCode: "ja", htmlLang: "ja" },
  { code: "ko", upper: "KO", nativeName: "한국어", googleCode: "ko", htmlLang: "ko" },
  { code: "zh", upper: "ZH", nativeName: "中文", googleCode: "zh-CN", htmlLang: "zh-Hans" },
  { code: "de", upper: "DE", nativeName: "Deutsch", googleCode: "de", htmlLang: "de" },
];

export const VALID_LANG_CODES = new Set<string>(LANGUAGES.map((l) => l.code));

const STORAGE_KEY = "wattara_lang_code";
let fallbackLang: LangCode = "id";
let isTranslatingGlobal = false;

function readSnapshot(): LangCode {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored && VALID_LANG_CODES.has(stored)) {
      return stored as LangCode;
    }
  } catch {}
  return fallbackLang;
}

function subscribeLang(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener("wattara-lang", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("wattara-lang", callback);
  };
}

function subscribeBusy(callback: () => void) {
  window.addEventListener("wattara-lang-busy", callback);
  return () => {
    window.removeEventListener("wattara-lang-busy", callback);
  };
}

export function setTranslatingBusy(busy: boolean) {
  if (isTranslatingGlobal === busy) return;
  isTranslatingGlobal = busy;
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("wattara-lang-busy"));
  }
}

export function useTranslatingBusy(): boolean {
  return useSyncExternalStore(
    subscribeBusy,
    () => isTranslatingGlobal,
    () => false,
  );
}

export function useLanguage() {
  const lang = useSyncExternalStore<LangCode>(
    subscribeLang,
    readSnapshot,
    () => "id",
  );

  useEffect(() => {
    const meta = LANGUAGES.find((l) => l.code === lang) ?? LANGUAGES[0];
    document.documentElement.lang = meta.htmlLang;
    document.documentElement.dataset.lang = lang;
  }, [lang]);

  function setLang(next: LangCode) {
    if (!VALID_LANG_CODES.has(next)) return;
    fallbackLang = next;
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {}
    window.dispatchEvent(new Event("wattara-lang"));
  }

  return { lang, setLang };
}

/**
 * Curated instant glossary for core UI, navigation, controls, and 3D hardware inspector.
 * Guarantees 0ms switching and offline reliability for primary elements while PageTranslator
 * seamlessly covers long-form academic content across all routes.
 */
export const STATIC_DICTIONARY: Record<string, Record<Exclude<LangCode, "id">, string>> = {
  // Navigation & Theme
  "Pengantar": { en: "Overview", ja: "概要", ko: "개요", zh: "简介", de: "Überblick" },
  "Monitor": { en: "Monitor", ja: "モニター", ko: "모니터", zh: "实时监控", de: "Monitor" },
  "Riwayat": { en: "History", ja: "履歴", ko: "기록", zh: "历史记录", de: "Verlauf" },
  "Metode": { en: "Method", ja: "手法", ko: "방법론", zh: "方法理论", de: "Methode" },
  "Data sensor": { en: "Sensor data", ja: "センサーデータ", ko: "센서 데이터", zh: "传感器数据", de: "Sensordaten" },
  "Perangkat": { en: "Hardware", ja: "ハードウェア", ko: "하드웨어", zh: "硬件设备", de: "Hardware" },
  "Buka monitor": { en: "Open monitor", ja: "モニターを開く", ko: "모니터 열기", zh: "打开监控", de: "Monitor öffnen" },
  "Gelap": { en: "Dark", ja: "ダーク", ko: "다크", zh: "深色", de: "Dunkel" },
  "Terang": { en: "Light", ja: "ライト", ko: "라이트", zh: "浅色", de: "Hell" },
  "Sistem": { en: "System", ja: "システム", ko: "시스템", zh: "跟随系统", de: "System" },
  "Langsung ke konten": { en: "Skip to content", ja: "本文へスキップ", ko: "본문으로 건너뛰기", zh: "跳至正文", de: "Zum Inhalt springen" },

  // Footer & LessonNav
  "Jelajahi eksperimen": { en: "Explore experiments", ja: "実験を見る", ko: "실험 탐색", zh: "探索实验", de: "Experimente" },
  "Monitor & kalibrasi": { en: "Monitor & calibration", ja: "モニターと校正", ko: "모니터 및 보정", zh: "监控与校准", de: "Monitor & Kalibrierung" },
  "Riwayat pemakaian": { en: "Usage history", ja: "使用履歴", ko: "사용 기록", zh: "用电历史", de: "Verbrauchsverlauf" },
  "Pahami datanya": { en: "Understand the data", ja: "データを理解する", ko: "데이터 이해", zh: "理解数据", de: "Daten verstehen" },
  "Metode & batasan": { en: "Method & limitations", ja: "手法と限界", ko: "방법론 및 한계", zh: "方法与局限", de: "Methode & Grenzen" },
  "Perangkat & 3D": { en: "Hardware & 3D", ja: "ハードウェアと3D", ko: "하드웨어 및 3D", zh: "硬件与 3D", de: "Hardware & 3D" },
  "Wattara · Proyek Aljabar Linear": { en: "Wattara · Linear Algebra Project", ja: "Wattara · 線形代数プロジェクト", ko: "Wattara · 선형대수학 프로젝트", zh: "Wattara · 线性代数项目", de: "Wattara · Lineare-Algebra-Projekt" },
  "Ruang eksperimen listrik kamar kos.": { en: "Dorm room electricity experiment space.", ja: "寮室の電力実験スペース。", ko: "기숙사 전력 실험 공간.", zh: "宿舍用电实验空间。", de: "Strom-Experimentierraum für Wohnheime." },
  "Aljabar linear, lewat data nyata.": { en: "Linear algebra, through real data.", ja: "実データで学ぶ線形代数。", ko: "실제 데이터로 배우는 선형대수학.", zh: "用真实数据探索线性代数。", de: "Lineare Algebra anhand echter Daten." },
  "Sebelumnya": { en: "Previous", ja: "前へ", ko: "이전", zh: "上一页", de: "Zurück" },
  "Berikutnya": { en: "Next", ja: "次へ", ko: "다음", zh: "下一页", de: "Weiter" },
  "Beranda & Pengantar": { en: "Home & Overview", ja: "ホームと概要", ko: "홈 및 개요", zh: "首页与简介", de: "Start & Überblick" },
  "Telemetri Realtime PZEM": { en: "Realtime PZEM Telemetry", ja: "PZEM リアルタイム計測", ko: "실시간 PZEM 텔레메트리", zh: "PZEM 实时遥测", de: "Echtzeit-PZEM-Telemetrie" },
  "Disagregasi ALIN (NMF)": { en: "Linear Algebra Disaggregation (NMF)", ja: "線形代数ディスアグリゲーション (NMF)", ko: "선형대수 부하 분해 (NMF)", zh: "线性代数负荷分解 (NMF)", de: "Lastdisaggregation (NMF)" },
  "Teori KaTeX & Formulasi": { en: "KaTeX Theory & Formulation", ja: "KaTeX 理論と定式化", ko: "KaTeX 이론 및 수식", zh: "KaTeX 理论与公式", de: "KaTeX-Theorie & Formeln" },
  "Inspeksi Data Mentah": { en: "Raw Data Inspection", ja: "生データ検証", ko: "원시 데이터 검사", zh: "原始数据检查", de: "Rohdatenprüfung" },
  "Perangkat & Inspektor 3D": { en: "Hardware & 3D Inspector", ja: "ハードウェアと3Dインスペクター", ko: "하드웨어 및 3D 인스펙터", zh: "硬件与 3D 检查器", de: "Hardware & 3D-Inspektor" },

  // Landing Hero & Key Sections
  "Aljabar Linier · Eksperimen Energi Kos": {
    en: "Linear Algebra · Dorm Energy Experiment",
    ja: "線形代数 · 寮室エネルギー実験",
    ko: "선형대수학 · 기숙사 에너지 실험",
    zh: "线性代数 · 宿舍能耗实验",
    de: "Lineare Algebra · Wohnheim-Energieexperiment",
  },
  "Satu sensor.": { en: "One sensor.", ja: "1つのセンサーで、", ko: "단 하나의 센서.", zh: "单个传感器，", de: "Ein Sensor." },
  "Kenali": { en: "Recognize", ja: "負荷のパターンを", ko: "부하 패턴을", zh: "识别", de: "Erkenne" },
  "pola bebannya.": { en: "its load patterns.", ja: "見分ける。", ko: "식별하다.", zh: "负载模式。", de: "die Lastmuster." },
  "Dari pembacaan PZEM-004T sampai faktorisasi matriks nonnegatif. Pantau listrik kos, kalibrasikan perangkat, dan pahami cara aljabar linier mengurai dayanya.": {
    en: "From PZEM-004T readings to nonnegative matrix factorization. Monitor dorm room electricity, calibrate appliances, and see how linear algebra disaggregates power.",
    ja: "PZEM-004T の計測値から非負値行列因子分解 (NMF) まで。寮室の電力を監視し、機器を校正して、線形代数がどのように電力を分解するかを理解できます。",
    ko: "PZEM-004T 측정값부터 비음수 행렬 분해(NMF)까지. 기숙사 전력을 모니터링하고 기기를 보정하며 선형대수가 전력을 분해하는 원리를 확인하세요.",
    zh: "从 PZEM-004T 读数到非负矩阵分解（NMF）。监控宿舍用电、校准电器并理解线性代数如何分解负荷功率。",
    de: "Von PZEM-004T-Messwerten bis zur nichtnegativen Matrixfaktorisierung. Überwache den Zimmerstrom, kalibriere Geräte und verstehe, wie lineare Algebra die Leistung zerlegt.",
  },
  "Satu sensor PZEM-004T mengurai lima beban kos": {
    en: "One PZEM-004T sensor disaggregates five dorm room loads",
    ja: "1台の PZEM-004T センサーで寮室の5つの負荷を分解",
    ko: "단일 PZEM-004T 센서로 기숙사 5개 부하를 분해",
    zh: "单个 PZEM-004T 传感器分解五种宿舍负载",
    de: "Ein PZEM-004T-Sensor zerlegt fünf Wohnheimlasten",
  },
  "Wattara · Ruang Kerja": { en: "Wattara · Workspace", ja: "Wattara · ワークスペース", ko: "Wattara · 워크스페이스", zh: "Wattara · 工作区", de: "Wattara · Arbeitsbereich" },
  "Dari perangkat keras hingga datanya.": {
    en: "From hardware to its data.",
    ja: "ハードウェアからデータまで。",
    ko: "하드웨어에서 데이터까지.",
    zh: "从硬件到实测数据。",
    de: "Von der Hardware bis zu den Daten.",
  },
  "01 · Monitor & kalibrasi": { en: "01 · Monitor & calibration", ja: "01 · モニターと校正", ko: "01 · 모니터 및 보정", zh: "01 · 监控与校准", de: "01 · Monitor & Kalibrierung" },
  "02 · Riwayat & animasi solver": { en: "02 · History & solver animation", ja: "02 · 履歴とソルバー可視化", ko: "02 · 기록 및 솔버 애니메이션", zh: "02 · 历史与求解动画", de: "02 · Verlauf & Solver-Animation" },
  "03 · Metode & lab vektor": { en: "03 · Method & vector lab", ja: "03 · 手法とベクトルラボ", ko: "03 · 방법론 및 벡터 랩", zh: "03 · 方法与向量实验室", de: "03 · Methode & Vektorlabor" },
  "04 · Audit data mentah": { en: "04 · Raw data audit", ja: "04 · 生データ監査", ko: "04 · 원시 데이터 감사", zh: "04 · 原始数据审计", de: "04 · Rohdaten-Audit" },
  "05 · Perangkat keras & 3D": { en: "05 · Hardware & 3D", ja: "05 · ハードウェアと3D", ko: "05 · 하드웨어 및 3D", zh: "05 · 硬件与 3D", de: "05 · Hardware & 3D" },
  "Telusuri riwayat": { en: "Explore history", ja: "履歴を見る", ko: "기록 탐색", zh: "查看历史", de: "Verlauf erkunden" },
  "Pelajari metodenya": { en: "Study the method", ja: "手法を学ぶ", ko: "방법론 살펴보기", zh: "学习方法", de: "Methode lernen" },
  "Periksa data": { en: "Inspect data", ja: "データを確認", ko: "데이터 확인", zh: "检查数据", de: "Daten prüfen" },
  "Buka inspektor 3D": { en: "Open 3D inspector", ja: "3Dインスペクターを開く", ko: "3D 인스펙터 열기", zh: "打开 3D 检查器", de: "3D-Inspektor öffnen" },
  "Kalibrasi perangkat": { en: "Calibrate device", ja: "機器を校正", ko: "기기 보정", zh: "校准设备", de: "Gerät kalibrieren" },
  "Baca batasannya": { en: "Read limitations", ja: "限界を読む", ko: "한계점 읽기", zh: "阅读局限性", de: "Grenzen lesen" },
  "Tim Mahasiswa · Aljabar Linier": { en: "Student Team · Linear Algebra", ja: "学生チーム · 線形代数", ko: "학생 팀 · 선형대수학", zh: "学生团队 · 线性代数", de: "Studierendenteam · Lineare Algebra" },
  "Enam anggota pengembang.": { en: "Six project members.", ja: "6名の開発メンバー。", ko: "6명의 개발 팀원.", zh: "六位项目成员。", de: "Sechs Projektmitglieder." },

  // /hardware 3D Inspector & Docs
  "Perangkat keras & inspektor 3D.": {
    en: "Hardware & 3D inspector.",
    ja: "ハードウェアと3Dインスペクター。",
    ko: "하드웨어 및 3D 인스펙터.",
    zh: "硬件与 3D 检查器。",
    de: "Hardware & 3D-Inspektor.",
  },
  "Isometrik": { en: "Isometric", ja: "等角図", ko: "등각 뷰", zh: "等轴测", de: "Isometrisch" },
  "Depan": { en: "Front", ja: "正面", ko: "정면", zh: "正面", de: "Vorne" },
  "Dalam": { en: "Inside", ja: "内部", ko: "내부", zh: "内部", de: "Innen" },
  "Samping": { en: "Side", ja: "側面", ko: "측면", zh: "侧面", de: "Seite" },
  "Belakang": { en: "Back", ja: "背面", ko: "후면", zh: "背面", de: "Hinten" },
  "Buka tutup": { en: "Hide lid", ja: "フタを外す", ko: "덮개 열기", zh: "隐藏上盖", de: "Deckel aus" },
  "Pasang tutup": { en: "Show lid", ja: "フタを戻す", ko: "덮개 닫기", zh: "显示上盖", de: "Deckel an" },
  "Putar 3D": { en: "Orbit", ja: "自動回転", ko: "자동 회전", zh: "自动旋转", de: "Drehen" },
  "Putar": { en: "Play", ja: "再生", ko: "재생", zh: "播放", de: "Abspielen" },
  "Audit / Sensor": { en: "Audit / Sensor", ja: "監査 / センサー", ko: "감사 / 센서", zh: "审计 / 传感器", de: "Audit / Sensor" },
  "AUDIT / SENSOR": { en: "AUDIT / SENSOR", ja: "監査 / センサー", ko: "감사 / 센서", zh: "审计 / 传感器", de: "AUDIT / SENSOR" },
  "Rata. Arus": { en: "Avg. Current", ja: "平均電流", ko: "평균 전류", zh: "平均电流", de: "Ø Strom" },
  "Rata-rata arus": { en: "Average current", ja: "平均電流", ko: "평균 전류", zh: "平均电流", de: "Durchschnittsstrom" },
  "Data jam": { en: "Hourly data", ja: "時間別データ", ko: "시간별 데이터", zh: "每小时数据", de: "Stundendaten" },
  "Jam WIB": { en: "Time (WIB)", ja: "時刻 (WIB)", ko: "시간 (WIB)", zh: "时间 (WIB)", de: "Zeit (WIB)" },
  "Waktu WIB": { en: "Time (WIB)", ja: "時刻 (WIB)", ko: "시간 (WIB)", zh: "时间 (WIB)", de: "Zeit (WIB)" },
  "Ambigu (HP / Laptop)": { en: "Ambiguous (Phone / Laptop)", ja: "曖昧 (スマホ / ノートPC)", ko: "모호함 (휴대폰 / 노트북)", zh: "模糊场景 (手机 / 笔记本)", de: "Mehrdeutig (Handy / Laptop)" },
  "Steker Broco Putih (Input PLN)": { en: "White Broco AC Plug (Grid Input)", ja: "Broco ACプラグ白 (電源入力)", ko: "Broco 흰색 AC 플러그 (전원 입력)", zh: "Broco 白色交流插头 (电网输入)", de: "Weißer Broco AC-Stecker (Netzeingang)" },
  "Stopkontak Outbow Broco (Output Beban)": { en: "Broco Surface Wall Outlet (Load Output)", ja: "Broco 露出コンセント (負荷出力)", ko: "Broco 노출 콘센트 (부하 출력)", zh: "Broco 明装插座 (负载输出)", de: "Broco Aufputz-Steckdose (Lastausgang)" },
  "Inspeksi Data Mentah PZEM • Wattara": { en: "Raw PZEM Sensor Data Audit • Wattara", ja: "PZEM 生データ検証 • Wattara", ko: "PZEM 원시 데이터 검사 • Wattara", zh: "PZEM 原始数据审计 • Wattara", de: "PZEM Rohdatenprüfung • Wattara" },
  "Rakit (0%)": { en: "Assembled (0%)", ja: "組立 (0%)", ko: "조립 (0%)", zh: "装配 (0%)", de: "Montiert (0%)" },
  "Semi (50%)": { en: "Semi (50%)", ja: "半分解 (50%)", ko: "반분해 (50%)", zh: "半分解 (50%)", de: "Halb (50%)" },
  "Explode (100%)": { en: "Explode (100%)", ja: "分解 (100%)", ko: "분해 (100%)", zh: "爆炸图 (100%)", de: "Explosion (100%)" },
  "Inspektor Komponen": { en: "Component Inspector", ja: "部品インスペクター", ko: "부품 인스펙터", zh: "组件检查器", de: "Komponenten-Inspektor" },
  "Daftar Komponen Utama": { en: "Key Components", ja: "主要コンポーネント", ko: "주요 부품 목록", zh: "核心组件列表", de: "Hauptkomponenten" },
  "Dokumentasi Rangkaian": { en: "Circuit Documentation", ja: "回路ドキュメント", ko: "회로 문서", zh: "电路文档", de: "Schaltungsdokumentation" },
  "Prototipe Fisik · Terpasang": { en: "Physical Prototype · Deployed", ja: "実機プロトタイプ · 設置済み", ko: "실물 프로토타입 · 설치됨", zh: "实物原型 · 已部署", de: "Physischer Prototyp · Installiert" },
  "Foto Alat Jadi di Lapangan": { en: "Finished Hardware Photos", ja: "実機ハードウェア写真", ko: "완성된 실물 기기 사진", zh: "实机成品实拍", de: "Fotos des fertigen Geräts" },
  "Foto Asli · Telemetri Aktif": { en: "Real Photo · Live Telemetry", ja: "実機写真 · リアルタイム計測", ko: "실물 사진 · 실시간 측정", zh: "实拍 · 实时遥测", de: "Echtfoto · Live-Telemetrie" },
  "Foto Asli · Antarmuka Lokal": { en: "Real Photo · Local Menu", ja: "実機写真 · ローカルメニュー", ko: "실물 사진 · 로컬 메뉴", zh: "实拍 · 本地菜单", de: "Echtfoto · Lokales Menü" },
  "Mode Monitoring Daya Real-Time": { en: "Real-Time Power Monitoring Mode", ja: "リアルタイム電力監視モード", ko: "실시간 전력 모니터링 모드", zh: "实时功率监控模式", de: "Echtzeit-Leistungsüberwachung" },
  "Menu Navigasi Keypad 4×3": { en: "4×3 Keypad Local Navigation Menu", ja: "4×3 キーパッド操作メニュー", ko: "4×3 키패드 로컬 탐색 메뉴", zh: "4×3 按键本地导航菜单", de: "Lokales 4×3-Tastenfeld-Menü" },
  "Foto alat jadi · Model 3D Explode · Skematik": { en: "Real hardware photo · 3D Explode · Schematic", ja: "実機写真 · 3D分解図 · 回路図", ko: "실물 사진 · 3D 분해도 · 회로도", zh: "实物实拍 · 3D 爆炸图 · 原理图", de: "Echtfoto · 3D-Explosion · Schaltplan" },
  "Foto alat jadi, skematik, dan model 3D.": { en: "Real hardware photos, schematic, and 3D model.", ja: "実機写真・回路図・3Dモデル。", ko: "실물 사진, 회로도 및 3D 모델.", zh: "实物实拍、原理图与 3D 模型。", de: "Echtfotos, Schaltplan und 3D-Modell." },
  "Wiring, Skematik & Spesifikasi": { en: "Wiring, Schematic & Specs", ja: "配線図・回路図・仕様", ko: "배선도, 회로도 및 사양", zh: "接线图、原理图与规格", de: "Verdrahtung, Schaltplan & Daten" },
  "Diagram Kabel": { en: "Wiring Diagram", ja: "配線図", ko: "배선도", zh: "接线图", de: "Schaltbild" },
  "Skematik": { en: "Schematic", ja: "回路図", ko: "회로도", zh: "原理图", de: "Schaltplan" },
  "Render Studio": { en: "Studio Renders", ja: "スタジオレンダー", ko: "스튜디오 렌더", zh: "渲染图", de: "Studio-Renders" },
  "Pemetaan Pin & Jalur": { en: "Pinout & Signal Mapping", ja: "ピン配置と配線", ko: "핀 맵 및 경로", zh: "引脚与线路映射", de: "Pinbelegung & Pfade" },
  "Subsistem": { en: "Subsystem", ja: "サブシステム", ko: "서브시스템", zh: "子系统", de: "Teilsystem" },
  "Pin / Koneksi": { en: "Pin / Connection", ja: "ピン / 接続", ko: "핀 / 연결", zh: "引脚 / 连接", de: "Pin / Anschluss" },
  "Protokol / Catu": { en: "Protocol / Supply", ja: "プロトコル / 電源", ko: "프로토콜 / 전원", zh: "协议 / 供电", de: "Protokoll / Versorgung" },
  "Unduh Berkas Desain": { en: "Download Design Files", ja: "設計ファイルのダウンロード", ko: "설계 파일 다운로드", zh: "下载设计文件", de: "Design-Dateien herunterladen" },
  "Tutup": { en: "Close", ja: "閉じる", ko: "닫기", zh: "关闭", de: "Schließen" },

  // Appliances, Chart.js Canvas Tooltips, Legends & SVG Data-Viz Labels
  "Kipas Angin": { en: "Electric Fan", ja: "扇風機", ko: "선풍기", zh: "电风扇", de: "Ventilator" },
  "Kipas": { en: "Fan", ja: "扇風機", ko: "선풍기", zh: "风扇", de: "Ventilator" },
  "Charger Laptop": { en: "Laptop Charger", ja: "ノートPC充電器", ko: "노트북 충전기", zh: "笔记本充电器", de: "Laptop-Ladegerät" },
  "Laptop": { en: "Laptop", ja: "ノートPC", ko: "노트북", zh: "笔记本", de: "Laptop" },
  "Charger HP": { en: "Phone Charger", ja: "スマホ充電器", ko: "휴대폰 충전기", zh: "手机充电器", de: "Handy-Ladegerät" },
  "HP": { en: "Phone", ja: "スマホ", ko: "휴대폰", zh: "手机", de: "Handy" },
  "Charger Pompa Galon & Standby": { en: "Dispenser Pump & Standby", ja: "ウォーターポンプ・待機", ko: "정수기 펌프 및 대기", zh: "饮水泵与待机", de: "Pumpe & Standby" },
  "Pompa galon & standby": { en: "Dispenser pump & standby", ja: "ウォーターポンプ・待機", ko: "정수기 펌프 및 대기", zh: "饮水泵与待机", de: "Pumpe & Standby" },
  "Pompa & standby": { en: "Pump & standby", ja: "ポンプ・待機", ko: "펌프 및 대기", zh: "水泵与待机", de: "Pumpe & Standby" },
  "Pompa": { en: "Pump", ja: "ポンプ", ko: "펌프", zh: "水泵", de: "Pumpe" },
  "Setrika Listrik": { en: "Electric Iron", ja: "電気アイロン", ko: "전기 다리미", zh: "电熨斗", de: "Bügeleisen" },
  "Setrika": { en: "Iron", ja: "アイロン", ko: "다리미", zh: "电熨斗", de: "Bügeleisen" },
  "Belum teridentifikasi": { en: "Unidentified", ja: "未特定", ko: "미식별", zh: "未识别", de: "Nicht identifiziert" },
  "Total terukur": { en: "Measured total", ja: "実測合計", ko: "측정 합계", zh: "实测总计", de: "Gemessene Summe" },
  "Energi terukur": { en: "Measured energy", ja: "実測電力量", ko: "측정 에너지", zh: "实测电量", de: "Gemessene Energie" },
  "Daya terukur (W)": { en: "Measured power (W)", ja: "実測電力 (W)", ko: "측정 전력 (W)", zh: "实测功率 (W)", de: "Gemessene Leistung (W)" },
  "daya terukur": { en: "measured power", ja: "実測電力", ko: "측정 전력", zh: "实测功率", de: "gemessene Leistung" },
  "kWh terukur": { en: "measured kWh", ja: "実測 kWh", ko: "측정 kWh", zh: "实测 kWh", de: "gemessene kWh" },
  "estimasi biaya rentang": { en: "estimated range cost", ja: "期間推定コスト", ko: "구간 예상 비용", zh: "区间预估电费", de: "geschätzte Kosten" },
  "Interval lainnya": { en: "Other intervals", ja: "その他の区間", ko: "기타 구간", zh: "其他时段", de: "Weitere Intervalle" },
  "Belum ada energi": { en: "No energy recorded", ja: "電力量データなし", ko: "기록된 에너지 없음", zh: "暂无电量数据", de: "Keine Energie erfasst" },
  "Belum ada konsumsi tercatat.": { en: "No consumption recorded yet.", ja: "消費記録はまだありません。", ko: "기록된 소비량이 없습니다.", zh: "尚无用电记录。", de: "Noch kein Verbrauch erfasst." },
  "Area bertumpuk · W": { en: "Stacked area · W", ja: "積み上げ面 · W", ko: "누적 영역 · W", zh: "堆叠面积 · W", de: "Gestapelte Fläche · W" },
  "Energi terukur · kWh": { en: "Measured energy · kWh", ja: "実測電力量 · kWh", ko: "측정 에너지 · kWh", zh: "实测电量 · kWh", de: "Gemessene Energie · kWh" },
  "Kontribusi bertumpuk · kWh": { en: "Stacked contribution · kWh", ja: "積み上げ寄与 · kWh", ko: "누적 기여도 · kWh", zh: "堆叠贡献 · kWh", de: "Gestapelter Anteil · kWh" },
  "Persentase": { en: "Percentage", ja: "割合", ko: "비율", zh: "百分比", de: "Prozent" },
  "Biaya (Rp)": { en: "Cost (IDR)", ja: "費用 (IDR)", ko: "비용 (IDR)", zh: "费用 (IDR)", de: "Kosten (IDR)" },
  "Perlu data menit": { en: "Requires minute data", ja: "分データが必要", ko: "분 단위 데이터 필요", zh: "需要分钟级数据", de: "Minutendaten erforderlich" },
  "Estimasi biaya": { en: "Estimated cost", ja: "推定費用", ko: "예상 비용", zh: "预估费用", de: "Geschätzte Kosten" },
  "Energi": { en: "Energy", ja: "電力量", ko: "에너지", zh: "电量", de: "Energie" },
  "Daya puncak": { en: "Peak power", ja: "ピーク電力", ko: "최대 전력", zh: "峰值功率", de: "Spitzenleistung" },
  "DAYA / W": { en: "POWER / W", ja: "電力 / W", ko: "전력 / W", zh: "功率 / W", de: "LEISTUNG / W" },
  "WAKTU →": { en: "TIME →", ja: "時間 →", ko: "시간 →", zh: "时间 →", de: "ZEIT →" },
  "Daya Aktif P (Watt) →": { en: "Active Power P (Watt) →", ja: "有効電力 P (Watt) →", ko: "유효 전력 P (Watt) →", zh: "有功功率 P (Watt) →", de: "Wirkleistung P (Watt) →" },
  "↑ Daya Nonaktif D (VA)": { en: "↑ Non-Active Power D (VA)", ja: "↑ 非有効電力 D (VA)", ko: "↑ 비유효 전력 D (VA)", zh: "↑ 非有功功率 D (VA)", de: "↑ Blind-/Verzerrungsleistung D (VA)" },
  "Total": { en: "Total", ja: "合計", ko: "합계", zh: "总计", de: "Gesamt" },
  "Residual": { en: "Residual", ja: "残差", ko: "잔차", zh: "残差", de: "Residuum" },
  "Januari": { en: "January", ja: "1月", ko: "1월", zh: "一月", de: "Januar" },
  "Februari": { en: "February", ja: "2月", ko: "2월", zh: "二月", de: "Februar" },
  "Maret": { en: "March", ja: "3月", ko: "3월", zh: "三月", de: "März" },
  "April": { en: "April", ja: "4月", ko: "4월", zh: "四月", de: "April" },
  "Mei": { en: "May", ja: "5月", ko: "5월", zh: "五月", de: "Mai" },
  "Juni": { en: "June", ja: "6月", ko: "6월", zh: "六月", de: "Juni" },
  "Juli": { en: "July", ja: "7月", ko: "7월", zh: "七月", de: "Juli" },
  "Agustus": { en: "August", ja: "8月", ko: "8월", zh: "八月", de: "August" },
  "September": { en: "September", ja: "9月", ko: "9월", zh: "九月", de: "September" },
  "Oktober": { en: "October", ja: "10月", ko: "10월", zh: "十月", de: "Oktober" },
  "November": { en: "November", ja: "11月", ko: "11월", zh: "十一月", de: "November" },
  "Desember": { en: "December", ja: "12月", ko: "12월", zh: "十二月", de: "Dezember" },
  "Agu": { en: "Aug", ja: "8月", ko: "8월", zh: "8月", de: "Aug" },
  "Okt": { en: "Oct", ja: "10月", ko: "10월", zh: "10月", de: "Okt" },
  "Des": { en: "Dec", ja: "12月", ko: "12월", zh: "12月", de: "Dez" },
  "Sen": { en: "Mon", ja: "月", ko: "월", zh: "一", de: "Mo" },
  "Sel": { en: "Tue", ja: "火", ko: "화", zh: "二", de: "Di" },
  "Rab": { en: "Wed", ja: "水", ko: "수", zh: "三", de: "Mi" },
  "Kam": { en: "Thu", ja: "木", ko: "목", zh: "四", de: "Do" },
  "Jum": { en: "Fri", ja: "金", ko: "금", zh: "五", de: "Fr" },
  "Sab": { en: "Sat", ja: "土", ko: "토", zh: "六", de: "Sa" },
  "Min": { en: "Sun", ja: "日", ko: "일", zh: "日", de: "So" },
  "Uji kombinasi nyata": {
    en: "Real combination test",
    ja: "実負荷の組み合わせテスト",
    ko: "실제 조합 테스트",
    zh: "真实组合测试",
    de: "Echter Kombinationstest",
  },
  "/kWh. Estimasi mengikuti tarif aplikasi, termasuk residual.": {
    en: "/kWh. Estimates follow the configured tariff, including residual.",
    ja: "/kWh。推定値は残差を含め設定単価に基づきます。",
    ko: "/kWh. 추정치는 잔차를 포함하여 설정된 요금 기준을 따릅니다.",
    zh: "/kWh。预估基于设定电价计算，包含残差部分。",
    de: "/kWh. Schätzungen folgen dem konfigurierten Tarif inkl. Residuum.",
  },
  "Biaya = energi ×": {
    en: "Cost = energy ×",
    ja: "費用 = 電力量 ×",
    ko: "비용 = 에너지 ×",
    zh: "费用 = 电量 ×",
    de: "Kosten = Energie ×",
  },
  // Electrical & Time Granularity Terms (prevent MT ambiguity: Bulan≠Moon, Arus≠Flow, Kos≠Cost)
  "Bulan": { en: "Month", ja: "月", ko: "월", zh: "月", de: "Monat" },
  "Tahun": { en: "Year", ja: "年", ko: "년", zh: "年", de: "Jahr" },
  "Hari": { en: "Day", ja: "日", ko: "일", zh: "日", de: "Tag" },
  "Jam": { en: "Hour", ja: "時間", ko: "시간", zh: "小时", de: "Stunde" },
  "Menit": { en: "Minute", ja: "分", ko: "분", zh: "分钟", de: "Minute" },
  "Arus": { en: "Current", ja: "電流", ko: "전류", zh: "电流", de: "Strom" },
  "Tegangan": { en: "Voltage", ja: "電圧", ko: "전압", zh: "电压", de: "Spannung" },
  "Daya": { en: "Power", ja: "電力", ko: "전력", zh: "功率", de: "Leistung" },
  "Daya aktif": { en: "Active power", ja: "有効電力", ko: "유효 전력", zh: "有功功率", de: "Wirkleistung" },
  "Daya semu": { en: "Apparent power", ja: "皮相電力", ko: "피상 전력", zh: "视在功率", de: "Scheinleistung" },
  "Daya nonaktif": { en: "Non-active power", ja: "非有効電力", ko: "비유효 전력", zh: "非有功功率", de: "Nicht-Wirkleistung" },
  "Faktor daya": { en: "Power factor", ja: "力率", ko: "역률", zh: "功率因数", de: "Leistungsfaktor" },
  "Frekuensi": { en: "Frequency", ja: "周波数", ko: "주파수", zh: "频率", de: "Frequenz" },
  "Kenalkan beban kosmu.": {
    en: "Calibrate your dorm room loads.",
    ja: "寮室の機器負荷を校正しましょう。",
    ko: "기숙사 기기 부하를 보정하세요.",
    zh: "校准你的宿舍电器负载。",
    de: "Kalibriere deine Zimmerlasten.",
  },
};

export function lookupStaticTranslation(
  text: string,
  lang: LangCode,
): string | undefined {
  if (lang === "id") return text;
  const trimmed = text.trim();
  const entry = STATIC_DICTIONARY[trimmed];
  if (entry) return entry[lang];

  // Dynamic relative timestamps (e.g. "2 detik lalu", "5 menit lalu")
  const secMatch = trimmed.match(/^(\d+)\s+detik\s+lalu$/i);
  if (secMatch) {
    const n = secMatch[1];
    switch (lang) {
      case "en": return `${n}s ago`;
      case "ja": return `${n}秒前`;
      case "ko": return `${n}초 전`;
      case "zh": return `${n}秒前`;
      case "de": return `vor ${n} Sek.`;
    }
  }
  const minMatch = trimmed.match(/^(\d+)\s+menit\s+lalu$/i);
  if (minMatch) {
    const n = minMatch[1];
    switch (lang) {
      case "en": return `${n}m ago`;
      case "ja": return `${n}分前`;
      case "ko": return `${n}분 전`;
      case "zh": return `${n}分钟前`;
      case "de": return `vor ${n} Min.`;
    }
  }
  return undefined;
}

export function tStatic(text: string, lang: LangCode): string {
  return lookupStaticTranslation(text, lang) ?? text;
}
