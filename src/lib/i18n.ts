"use client";

import { useEffect, useSyncExternalStore } from "react";

export type LangCode = "id" | "en" | "ja" | "ko" | "zh" | "de";
export type TargetLangCode = Exclude<LangCode, "id">;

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

// Pre-compiled full-site translation bundles loaded lazily as static Edge CDN chunks
const loadedBundles: Partial<Record<TargetLangCode, Record<string, string>>> = {};
const bundlePromises: Partial<Record<TargetLangCode, Promise<Record<string, string>>>> = {};

export function getLoadedBundle(lang: TargetLangCode): Record<string, string> | undefined {
  return loadedBundles[lang];
}

export function loadLanguageBundle(lang: TargetLangCode): Promise<Record<string, string>> {
  const existing = loadedBundles[lang];
  if (existing) return Promise.resolve(existing);
  const inflight = bundlePromises[lang];
  if (inflight) return inflight;

  const loader = (async (): Promise<Record<string, string>> => {
    let mod: { default: Record<string, string> };
    switch (lang) {
      case "en":
        mod = await import("./i18n-bundles/en.json");
        break;
      case "ja":
        mod = await import("./i18n-bundles/ja.json");
        break;
      case "ko":
        mod = await import("./i18n-bundles/ko.json");
        break;
      case "zh":
        mod = await import("./i18n-bundles/zh.json");
        break;
      case "de":
        mod = await import("./i18n-bundles/de.json");
        break;
    }
    const dict = mod.default ?? {};
    loadedBundles[lang] = dict;
    return dict;
  })().finally(() => {
    delete bundlePromises[lang];
  });

  bundlePromises[lang] = loader;
  return loader;
}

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
 * Curated instant glossary for core UI, navigation, controls, Chart.js canvas tooltips,
 * and technical domain overrides that always take precedence over machine translation.
 */
export const STATIC_DICTIONARY: Record<string, Record<TargetLangCode, string>> = {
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
  "Jan": { en: "Jan", ja: "1月", ko: "1월", zh: "1月", de: "Jan" },
  "Feb": { en: "Feb", ja: "2月", ko: "2월", zh: "2月", de: "Feb" },
  "Mar": { en: "Mar", ja: "3月", ko: "3월", zh: "3月", de: "Mär" },
  "Apr": { en: "Apr", ja: "4月", ko: "4월", zh: "4月", de: "Apr" },
  "Jun": { en: "Jun", ja: "6月", ko: "6월", zh: "6月", de: "Jun" },
  "Jul": { en: "Jul", ja: "7月", ko: "7월", zh: "7月", de: "Jul" },
  "Agu": { en: "Aug", ja: "8月", ko: "8월", zh: "8月", de: "Aug" },
  "Sep": { en: "Sep", ja: "9月", ko: "9월", zh: "9月", de: "Sep" },
  "Okt": { en: "Oct", ja: "10月", ko: "10월", zh: "10月", de: "Okt" },
  "Nov": { en: "Nov", ja: "11月", ko: "11월", zh: "11月", de: "Nov" },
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
  // Electrical & Time Granularity Terms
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
  "bergantung secara kuadratik pada daya aktif dan nonaktif (": {
    en: "depends quadratically on active and non-active power (",
    ja: "有効電力と非有効電力に二次的に依存します（",
    ko: "유효 전력과 비유효 전력에 이차적으로 의존합니다 (",
    zh: "二次依赖于有功功率与非有功功率（",
    de: "hängt quadratisch von Wirk- und Nicht-Wirkleistung ab (",
  },
  "Nominal": { en: "Nominal", ja: "公称", ko: "공칭", zh: "标称", de: "Nennwert" },
  "Pengisian tinggi": { en: "High charging", ja: "急速充電", ko: "고속 충전", zh: "高功率充电", de: "Schnellladung" },
  "Baterai penuh / ringan": { en: "Full battery / light", ja: "満充電 / 軽負荷", ko: "완충 / 경부하", zh: "满电 / 轻载", de: "Akku voll / leicht" },
  "Siklus termostat": { en: "Thermostat cycle", ja: "サーモスタット周期", ko: "서모스탯 주기", zh: "温控周期", de: "Thermostatzyklus" },
  "Pemanasan tinggi": { en: "High heating", ja: "高加熱", ko: "강가열", zh: "高功率加热", de: "Starkes Heizen" },
  "Sehari penuh": { en: "Full day", ja: "終日", ko: "하루 전체", zh: "全天", de: "Ganzer Tag" },
  "Cocok": { en: "Matched", ja: "一致", ko: "일치", zh: "匹配", de: "Passend" },
  "Ambigu": { en: "Ambiguous", ja: "曖昧", ko: "모호함", zh: "模糊", de: "Mehrdeutig" },
  "Switched-Mode Power Supply (SMPS)": {
    en: "Switched-Mode Power Supply (SMPS)",
    ja: "スイッチング電源 (SMPS)",
    ko: "스위칭 모드 전원 공급 장치 (SMPS)",
    zh: "开关电源 (SMPS)",
    de: "Schaltnetzteil (SMPS)",
  },
  "USB-PD Fast Charge": {
    en: "USB-PD Fast Charge",
    ja: "USB-PD 急速充電",
    ko: "USB-PD 고속 충전",
    zh: "USB-PD 快充",
    de: "USB-PD Schnellladen",
  },
  "Singular Values (σ₁, σ₂)": {
    en: "Singular Values (σ₁, σ₂)",
    ja: "特異値 (σ₁, σ₂)",
    ko: "특잇값 (σ₁, σ₂)",
    zh: "奇异值 (σ₁, σ₂)",
    de: "Singulärwerte (σ₁, σ₂)",
  },
  "Condition Number κ(H)": {
    en: "Condition Number κ(H)",
    ja: "条件数 κ(H)",
    ko: "조건수 κ(H)",
    zh: "条件数 κ(H)",
    de: "Konditionszahl κ(H)",
  },
};

const MONTH_PATTERN =
  "Januari|Februari|Maret|April|Mei|Juni|Juli|Agustus|September|Oktober|November|Desember|Jan|Feb|Mar|Apr|Jun|Jul|Agu|Sep|Okt|Nov|Des";

const FULL_DATE_RE = new RegExp(`^(\\d{1,2})\\s+(${MONTH_PATTERN})\\s+(\\d{4})$`);
const MONTH_YEAR_RE = new RegExp(`^(${MONTH_PATTERN})\\s+(\\d{4})$`);
const DAY_MONTH_RE = new RegExp(`^(\\d{1,2})\\s+(${MONTH_PATTERN})$`);

function trWord(text: string, lang: TargetLangCode): string {
  const t = text.trim();
  return STATIC_DICTIONARY[t]?.[lang] ?? loadedBundles[lang]?.[t] ?? t;
}

function translateDateLike(raw: string, lang: TargetLangCode): string {
  const t = raw.trim();
  let m = t.match(FULL_DATE_RE);
  if (m) {
    const [, day, mon, year] = m;
    const mTr = trWord(mon, lang);
    switch (lang) {
      case "en": return `${mTr} ${day}, ${year}`;
      case "ja": return `${year}年${mTr}${day}日`;
      case "ko": return `${year}년 ${mTr} ${day}일`;
      case "zh": return `${year}年${mTr}${day}日`;
      case "de": return `${day}. ${mTr} ${year}`;
    }
  }
  m = t.match(MONTH_YEAR_RE);
  if (m) {
    const [, mon, year] = m;
    const mTr = trWord(mon, lang);
    switch (lang) {
      case "en": return `${mTr} ${year}`;
      case "ja": return `${year}年${mTr}`;
      case "ko": return `${year}년 ${mTr}`;
      case "zh": return `${year}年${mTr}`;
      case "de": return `${mTr} ${year}`;
    }
  }
  m = t.match(DAY_MONTH_RE);
  if (m) {
    const [, day, mon] = m;
    const mTr = trWord(mon, lang);
    switch (lang) {
      case "en": return `${mTr} ${day}`;
      case "ja": return `${mTr}${day}日`;
      case "ko": return `${mTr} ${day}일`;
      case "zh": return `${mTr}${day}日`;
      case "de": return `${day}. ${mTr}`;
    }
  }
  return t;
}

function translateApplianceAtom(atom: string, lang: TargetLangCode): string | undefined {
  const t = atom.trim();
  if (STATIC_DICTIONARY[t]?.[lang]) return STATIC_DICTIONARY[t][lang];
  // "<Appliance> (<Mode>)"
  const paren = t.match(/^(.+?)\s*\(([^)]+)\)$/);
  if (paren) {
    const aTr = STATIC_DICTIONARY[paren[1].trim()]?.[lang];
    if (aTr) {
      const modeTr = trWord(paren[2].trim(), lang);
      return `${aTr} (${modeTr})`;
    }
  }
  // "<Appliance> · <Mode>"
  const dot = t.match(/^(.+?)\s*·\s*(.+)$/);
  if (dot) {
    const aTr = STATIC_DICTIONARY[dot[1].trim()]?.[lang];
    if (aTr) {
      const modeTr = trWord(dot[2].trim(), lang);
      return `${aTr} · ${modeTr}`;
    }
  }
  return undefined;
}

function pick<T>(lang: TargetLangCode, map: Record<TargetLangCode, T>): T {
  return map[lang];
}

/**
 * Instant (0 ms, zero-network) translator for dynamic strings containing live numbers,
 * timestamps, dates, device combinations, and solver playback traces.
 */
export function matchDynamicTranslation(
  trimmed: string,
  lang: TargetLangCode,
): string | undefined {
  let m: RegExpMatchArray | null;

  // 1. Relative timestamps
  if ((m = trimmed.match(/^(\d+)\s+detik\s+lalu$/i))) {
    const n = m[1];
    return pick(lang, { en: `${n}s ago`, ja: `${n}秒前`, ko: `${n}초 전`, zh: `${n}秒前`, de: `vor ${n} Sek.` });
  }
  if ((m = trimmed.match(/^(\d+)\s+menit\s+lalu$/i))) {
    const n = m[1];
    return pick(lang, { en: `${n}m ago`, ja: `${n}分前`, ko: `${n}분 전`, zh: `${n}分钟前`, de: `vor ${n} Min.` });
  }
  if ((m = trimmed.match(/^(\d+)\s+jam\s+lalu$/i))) {
    const n = m[1];
    return pick(lang, { en: `${n}h ago`, ja: `${n}時間前`, ko: `${n}시간 전`, zh: `${n}小时前`, de: `vor ${n} Std.` });
  }

  // 2. Live monitor telemetry & status strings
  if ((m = trimmed.match(/^Data sensor:\s*(.+?)\s+WIB$/i))) {
    const ts = m[1];
    return pick(lang, {
      en: `Sensor time: ${ts} WIB`,
      ja: `センサー時刻: ${ts} WIB`,
      ko: `센서 시각: ${ts} WIB`,
      zh: `传感器时间：${ts} WIB`,
      de: `Sensorzeit: ${ts} WIB`,
    });
  }
  if ((m = trimmed.match(/^(\d+)\s+log awal dari sensor\s*·\s*dilanjutkan secara langsung$/i))) {
    const n = m[1];
    return pick(lang, {
      en: `${n} initial sensor logs · streaming live`,
      ja: `初期センサーログ ${n} 件 · リアルタイム継続中`,
      ko: `초기 센서 로그 ${n}건 · 실시간 스트리밍 중`,
      zh: `${n} 条初始传感器日志 · 实时续传中`,
      de: `${n} initiale Sensor-Logs · Live-Stream läuft`,
    });
  }
  if ((m = trimmed.match(/^(\d+)\s+perangkat terindikasi$/i))) {
    const n = m[1];
    return pick(lang, {
      en: `${n} ${n === "1" ? "device" : "devices"} detected`,
      ja: `${n} 台の機器を検出`,
      ko: `${n}개 기기 감지됨`,
      zh: `检测到 ${n} 台设备`,
      de: `${n} ${n === "1" ? "Gerät" : "Geräte"} erkannt`,
    });
  }
  if ((m = trimmed.match(/^Merekam\s+(\d+)\/(\d+)$/i))) {
    return pick(lang, {
      en: `Recording ${m[1]}/${m[2]}`,
      ja: `記録中 ${m[1]}/${m[2]}`,
      ko: `기록 중 ${m[1]}/${m[2]}`,
      zh: `正在采集 ${m[1]}/${m[2]}`,
      de: `Aufnahme ${m[1]}/${m[2]}`,
    });
  }
  if ((m = trimmed.match(/^Profil kalibrasi\s*\((\d+)\)$/i))) {
    const n = m[1];
    return pick(lang, {
      en: `Calibration profiles (${n})`,
      ja: `校正プロファイル (${n})`,
      ko: `보정 프로필 (${n})`,
      zh: `校准配置 (${n})`,
      de: `Kalibrierungsprofile (${n})`,
    });
  }
  if ((m = trimmed.match(/^Profil\s+(.+?)\s+tersimpan di browser ini\.$/i))) {
    const mode = trWord(m[1], lang);
    return pick(lang, {
      en: `Profile "${mode}" saved in this browser.`,
      ja: `プロファイル「${mode}」をこのブラウザに保存しました。`,
      ko: `프로필 "${mode}"이(가) 이 브라우저에 저장되었습니다.`,
      zh: `配置“${mode}”已保存至此浏览器。`,
      de: `Profil „${mode}“ in diesem Browser gespeichert.`,
    });
  }
  if ((m = trimmed.match(/^Mode\s+(.+?)\s+dihapus\.$/i))) {
    const mode = trWord(m[1], lang);
    return pick(lang, {
      en: `Mode "${mode}" deleted.`,
      ja: `モード「${mode}」を削除しました。`,
      ko: `모드 "${mode}"이(가) 삭제되었습니다.`,
      zh: `模式“${mode}”已删除。`,
      de: `Modus „${mode}“ gelöscht.`,
    });
  }
  if ((m = trimmed.match(/^(\d+)\s+profil kalibrasi berhasil diimpor\.$/i))) {
    const n = m[1];
    return pick(lang, {
      en: `${n} calibration profile(s) imported successfully.`,
      ja: `${n} 件の校正プロファイルをインポートしました。`,
      ko: `${n}개의 보정 프로필을 가져왔습니다.`,
      zh: `成功导入 ${n} 个校准配置。`,
      de: `${n} Kalibrierungsprofil(e) erfolgreich importiert.`,
    });
  }
  if ((m = trimmed.match(/^Memuat\s+(.+?)(?:…|\.\.\.)$/i))) {
    const what = trWord(m[1].charAt(0).toUpperCase() + m[1].slice(1), lang).toLowerCase();
    return pick(lang, {
      en: `Loading ${what}…`,
      ja: `${trWord(m[1].charAt(0).toUpperCase() + m[1].slice(1), lang)}を読み込み中…`,
      ko: `${trWord(m[1].charAt(0).toUpperCase() + m[1].slice(1), lang)} 불러오는 중…`,
      zh: `正在加载${trWord(m[1].charAt(0).toUpperCase() + m[1].slice(1), lang)}…`,
      de: `Lade ${trWord(m[1].charAt(0).toUpperCase() + m[1].slice(1), lang)}…`,
    });
  }

  // 3. History chart summaries & dates
  if (
    (m = trimmed.match(
      /^Seluruh\s+([\d.,]+)\s+menit tetap dihitung\.\s*Grafik diringkas menjadi\s+([\d.,]+)\s+kelompok\s*\(rata-rata daya\);\s*pilih satu jam untuk melihat tiap menit\.$/i,
    ))
  ) {
    const [, mins, groups] = m;
    return pick(lang, {
      en: `All ${mins} minutes are still computed. The chart is summarized into ${groups} buckets (average power); select a single hour to view every minute.`,
      ja: `全 ${mins} 分が計算に含まれます。グラフは ${groups} 区間（平均電力）に集約されています。各分を見るには1時間を選択してください。`,
      ko: `전체 ${mins}분이 모두 계산됩니다. 차트는 ${groups}개 구간(평균 전력)으로 요약되며, 1시간을 선택하면 분 단위로 확인할 수 있습니다.`,
      zh: `全部 ${mins} 分钟均参与计算。图表汇总为 ${groups} 组（平均功率）；选择单个小时即可查看每分钟明细。`,
      de: `Alle ${mins} Minuten werden berechnet. Das Diagramm fasst ${groups} Gruppen (Durchschnittsleistung) zusammen; wähle eine Stunde für die Minutenansicht.`,
    });
  }
  if (
    (m = trimmed.match(
      /^Garis putus-putus menunjukkan daya meter\.\s*Energi belum teridentifikasi:\s*([\d.,]+)\s*kWh\.$/i,
    ))
  ) {
    const val = m[1];
    return pick(lang, {
      en: `Dashed line shows measured meter power. Unidentified energy: ${val} kWh.`,
      ja: `破線はメーター実測電力を示します。未特定電力量: ${val} kWh。`,
      ko: `점선은 계량기 실측 전력을 나타냅니다. 미식별 에너지: ${val} kWh.`,
      zh: `虚线表示电表实测功率。未识别电量：${val} kWh。`,
      de: `Die gestrichelte Linie zeigt die gemessene Zählerleistung. Nicht identifizierte Energie: ${val} kWh.`,
    });
  }

  // Date & period headers
  if ((m = trimmed.match(/^Tahun\s+(\d{4})$/i))) {
    const y = m[1];
    return pick(lang, { en: `Year ${y}`, ja: `${y}年`, ko: `${y}년`, zh: `${y}年`, de: `Jahr ${y}` });
  }
  if ((m = trimmed.match(/^(.+?)\s*·\s*Sehari penuh(?:\s*\(([^)]+)\))?$/i))) {
    const datePart = translateDateLike(m[1], lang);
    const paren = m[2];
    let suffix = "";
    if (paren) {
      if (/Snapshot Rekaman 13 Nov/i.test(paren)) {
        suffix = pick(lang, {
          en: " (Nov 13 Recorded Snapshot)",
          ja: " (11月13日 実測スナップショット)",
          ko: " (11월 13일 실측 스냅샷)",
          zh: " (11月13日 实测快照)",
          de: " (Aufnahme-Snapshot 13. Nov)",
        });
      } else {
        suffix = ` (${paren})`;
      }
    }
    return `${datePart} · ${trWord("Sehari penuh", lang)}${suffix}`;
  }
  if ((m = trimmed.match(/^(.+?)\s*·\s*(\d{2}:00–\d{2}:59)(?:\s*\(Snapshot Rekaman\))?$/i))) {
    const datePart = translateDateLike(m[1], lang);
    const hasSnap = /Snapshot Rekaman/i.test(trimmed);
    const snap = hasSnap
      ? pick(lang, {
          en: " (Recorded Snapshot)",
          ja: " (実測スナップショット)",
          ko: " (실측 스냅샷)",
          zh: " (实测快照)",
          de: " (Aufnahme-Snapshot)",
        })
      : "";
    return `${datePart} · ${m[2]}${snap}`;
  }
  if ((m = trimmed.match(/^(.+?)\s*·\s*Snapshot Rekaman Asli \(Offline\)$/i))) {
    const datePart = translateDateLike(m[1], lang);
    return pick(lang, {
      en: `${datePart} · Real Recorded Snapshot (Offline)`,
      ja: `${datePart} · 実測スナップショット (オフライン)`,
      ko: `${datePart} · 실측 기록 스냅샷 (오프라인)`,
      zh: `${datePart} · 实测记录快照（离线）`,
      de: `${datePart} · Echter Aufnahme-Snapshot (Offline)`,
    });
  }
  if (FULL_DATE_RE.test(trimmed) || MONTH_YEAR_RE.test(trimmed) || DAY_MONTH_RE.test(trimmed)) {
    return translateDateLike(trimmed, lang);
  }

  // 4. Raw Data Viewer & Detailed Logs
  if ((m = trimmed.match(/^Seluruh Log Sensor\s*·\s*(.+?)\s*·\s*Jam\s+(\d{2}:00–\d{2}:59)\s+WIB$/i))) {
    const [, dt, hr] = m;
    return pick(lang, {
      en: `All Sensor Logs · ${dt} · ${hr} WIB`,
      ja: `全センサーログ · ${dt} · ${hr} WIB`,
      ko: `전체 센서 로그 · ${dt} · ${hr} WIB`,
      zh: `全部传感器日志 · ${dt} · ${hr} WIB`,
      de: `Alle Sensor-Logs · ${dt} · ${hr} WIB`,
    });
  }
  if ((m = trimmed.match(/^Sampel Log\s+(.+?)\s+WIB$/i))) {
    const ts = m[1];
    return pick(lang, {
      en: `Log Sample ${ts} WIB`,
      ja: `ログサンプル ${ts} WIB`,
      ko: `로그 샘플 ${ts} WIB`,
      zh: `日志样本 ${ts} WIB`,
      de: `Log-Stichprobe ${ts} WIB`,
    });
  }
  if ((m = trimmed.match(/^Rata-rata\s+(\d+)\s+sampel arus asli\s*\(agregat per menit\)$/i))) {
    const n = m[1];
    return pick(lang, {
      en: `Average of ${n} raw current samples (per-minute aggregate)`,
      ja: `生電流サンプル ${n} 件の平均（1分集計）`,
      ko: `원시 전류 샘플 ${n}개 평균 (분 단위 집계)`,
      zh: `${n} 条原始电流样本均值（按分钟聚合）`,
      de: `Durchschnitt aus ${n} Rohstrom-Messwerten (Minutenaggregat)`,
    });
  }
  if ((m = trimmed.match(/^Rata-rata\s+(\d+)\s+sampel arus asli(\s*·\s*cakupan log terbatas)?$/i))) {
    const n = m[1];
    const lim = Boolean(m[2]);
    return pick(lang, {
      en: `Average of ${n} raw current samples${lim ? " · limited log coverage" : ""}`,
      ja: `生電流サンプル ${n} 件の平均${lim ? " · ログ範囲制限あり" : ""}`,
      ko: `원시 전류 샘플 ${n}개 평균${lim ? " · 제한된 로그 범위" : ""}`,
      zh: `${n} 条原始电流样本均值${lim ? " · 日志覆盖受限" : ""}`,
      de: `Durchschnitt aus ${n} Rohstrom-Messwerten${lim ? " · begrenzte Log-Abdeckung" : ""}`,
    });
  }
  if ((m = trimmed.match(/^Arus ditemukan untuk\s+(\d+)\s+dari\s+(\d+)\s+jam yang diperiksa\./i))) {
    const [, found, total] = m;
    return pick(lang, {
      en: `Current found for ${found} of ${total} inspected hours. Hours without samples remain —. Values reflect the mean of available raw samples and coverage may be partial.`,
      ja: `検証した ${total} 時間中 ${found} 時間で電流データを取得しました。サンプルがない時間帯は — のままです。値は利用可能な生サンプルの平均で、カバレッジが部分的な場合があります。`,
      ko: `확인된 ${total}시간 중 ${found}시간의 전류 데이터를 찾았습니다. 샘플이 없는 시간은 —로 유지됩니다. 값은 가용 원시 샘플의 평균이며 범위가 제한될 수 있습니다.`,
      zh: `在检查的 ${total} 个小时中，有 ${found} 个小时找到电流数据。无样本时段保持 —。数值取自可用原始样本平均值，覆盖范围可能有限。`,
      de: `Stromdaten für ${found} von ${total} geprüften Stunden gefunden. Stunden ohne Messwerte bleiben —. Werte entsprechen dem Mittel verfügbarer Rohproben bei teils begrenzter Abdeckung.`,
    });
  }
  if ((m = trimmed.match(/^Arus untuk\s+(\d{4}-\d{2}-\d{2})\s+tidak ditemukan dalam log/i))) {
    const dt = m[1];
    return pick(lang, {
      en: `No current readings for ${dt} were found in server logs. Loading finished, so the column remains —. The backend needs to provide avgCurrent or historical logs for this date.`,
      ja: `${dt} の電流データはサーバーログに見つかりませんでした。読み込みは完了したため列は — のままです。バックエンド側で avgCurrent または該当日時の履歴ログが必要です。`,
      ko: `${dt}의 전류 데이터가 서버 로그에서 발견되지 않았습니다. 로드가 완료되었으며 열은 —로 유지됩니다. 백엔드에서 해당 날짜의 avgCurrent 또는 이력 로그를 제공해야 합니다.`,
      zh: `服务器返回的日志中未找到 ${dt} 的电流数据。加载已完成，该列保持 —。后端需提供该日期的 avgCurrent 或历史日志。`,
      de: `Für ${dt} wurden keine Stromdaten in den Server-Logs gefunden. Die Spalte bleibt —; das Backend muss avgCurrent oder historische Logs für dieses Datum liefern.`,
    });
  }
  if ((m = trimmed.match(/^Server sensor mengembalikan HTTP\s+(\d+)\.?$/i))) {
    const code = m[1];
    return pick(lang, {
      en: `Sensor server returned HTTP ${code}.`,
      ja: `センサーサーバーが HTTP ${code} を返しました。`,
      ko: `센서 서버가 HTTP ${code}을(를) 반환했습니다.`,
      zh: `传感器服务器返回 HTTP ${code}。`,
      de: `Sensor-Server meldete HTTP ${code}.`,
    });
  }

  // 5. History Playback & Solver Trace
  if ((m = trimmed.match(/^Sapuan\s+(\d+)\/(\d+)(?:\s*·\s*(.+))?$/i))) {
    const [, sw, tot, dev] = m;
    const devSuffix = dev ? ` · ${trWord(dev, lang)}` : "";
    return pick(lang, {
      en: `Sweep ${sw}/${tot}${devSuffix}`,
      ja: `スイープ ${sw}/${tot}${devSuffix}`,
      ko: `스윕 ${sw}/${tot}${devSuffix}`,
      zh: `扫描 ${sw}/${tot}${devSuffix}`,
      de: `Durchlauf ${sw}/${tot}${devSuffix}`,
    });
  }
  if ((m = trimmed.match(/^Memutar\s*\(([\d.,]+)\s*ms\/titik\)$/i))) {
    const ms = m[1];
    return pick(lang, {
      en: `Playing (${ms} ms/point)`,
      ja: `再生中 (${ms} ms/点)`,
      ko: `재생 중 (${ms} ms/지점)`,
      zh: `播放中 (${ms} ms/点)`,
      de: `Wiedergabe (${ms} ms/Punkt)`,
    });
  }
  if ((m = trimmed.match(/^·\s*([\d.,]+)\s*ms\/titik\.?$/i))) {
    const ms = m[1];
    return pick(lang, {
      en: `· ${ms} ms/point.`,
      ja: `· ${ms} ms/点。`,
      ko: `· ${ms} ms/지점.`,
      zh: `· ${ms} ms/点。`,
      de: `· ${ms} ms/Punkt.`,
    });
  }
  if ((m = trimmed.match(/^Langkah\s+(\d+)\s*\/\s*(\d+)$/i))) {
    return pick(lang, {
      en: `Step ${m[1]} / ${m[2]}`,
      ja: `ステップ ${m[1]} / ${m[2]}`,
      ko: `단계 ${m[1]} / ${m[2]}`,
      zh: `步骤 ${m[1]} / ${m[2]}`,
      de: `Schritt ${m[1]} / ${m[2]}`,
    });
  }
  if ((m = trimmed.match(/^Titik\s+(\d+)\s*\/\s*(\d+)\s*\(([\d.,]+%)\)$/i))) {
    return pick(lang, {
      en: `Point ${m[1]} / ${m[2]} (${m[3]})`,
      ja: `データ点 ${m[1]} / ${m[2]} (${m[3]})`,
      ko: `지점 ${m[1]} / ${m[2]} (${m[3]})`,
      zh: `数据点 ${m[1]} / ${m[2]} (${m[3]})`,
      de: `Punkt ${m[1]} / ${m[2]} (${m[3]})`,
    });
  }
  if ((m = trimmed.match(/^Aktivasi kandidat pada langkah\s+(\d+)$/i))) {
    return pick(lang, {
      en: `Candidate activations at step ${m[1]}`,
      ja: `ステップ ${m[1]} の候補アクティベーション`,
      ko: `단계 ${m[1]}의 후보 활성화`,
      zh: `第 ${m[1]} 步候选激活系数`,
      de: `Kandidaten-Aktivierungen bei Schritt ${m[1]}`,
    });
  }
  if ((m = trimmed.match(/^Kontribusi daya pada titik\s+(\d+)$/i))) {
    return pick(lang, {
      en: `Power contribution at point ${m[1]}`,
      ja: `データ点 ${m[1]} の電力寄与`,
      ko: `지점 ${m[1]}의 전력 기여도`,
      zh: `第 ${m[1]} 个数据点的功率贡献`,
      de: `Leistungsanteil an Punkt ${m[1]}`,
    });
  }
  if ((m = trimmed.match(/^Sampel\s+(\d+)\s+dari\s+(\d+)\s*·\s*Waktu\s+(.+)$/i))) {
    return pick(lang, {
      en: `Sample ${m[1]} of ${m[2]} · Time ${m[3]}`,
      ja: `サンプル ${m[1]} / ${m[2]} · 時刻 ${m[3]}`,
      ko: `샘플 ${m[1]} / ${m[2]} · 시각 ${m[3]}`,
      zh: `样本 ${m[1]} / ${m[2]} · 时间 ${m[3]}`,
      de: `Stichprobe ${m[1]} von ${m[2]} · Zeit ${m[3]}`,
    });
  }
  if (
    (m = trimmed.match(
      /^Daya meter:\s*([\d.,]+)\s*W,\s*daya teralokasi model:\s*([\d.,]+)\s*W,\s*residual:\s*([\d.,]+)\s*W\.\s*Energi interval:\s*([\d.,]+)\s*kWh,\s*akumulasi rentang:\s*([\d.,]+)\s*kWh\s*\(([\d.,]+%)\)\.$/i,
    ))
  ) {
    const [, pM, pMod, pRes, eInt, eCum, pct] = m;
    return pick(lang, {
      en: `Meter power: ${pM} W, model allocated: ${pMod} W, residual: ${pRes} W. Interval energy: ${eInt} kWh, range cumulative: ${eCum} kWh (${pct}).`,
      ja: `メーター電力: ${pM} W、モデル割当: ${pMod} W、残差: ${pRes} W。区間電力量: ${eInt} kWh、累積: ${eCum} kWh (${pct})。`,
      ko: `계량기 전력: ${pM} W, 모델 할당: ${pMod} W, 잔차: ${pRes} W. 구간 에너지: ${eInt} kWh, 누적 합계: ${eCum} kWh (${pct}).`,
      zh: `电表功率：${pM} W，模型分配：${pMod} W，残差：${pRes} W。时段电量：${eInt} kWh，区间累计：${eCum} kWh（${pct}）。`,
      de: `Zählerleistung: ${pM} W, Modellzuweisung: ${pMod} W, Residuum: ${pRes} W. Intervallenergie: ${eInt} kWh, kumulativ: ${eCum} kWh (${pct}).`,
    });
  }
  if (
    (m = trimmed.match(
      /^Data\s+(.+?):\s*P\s*=\s*([\d.,]+)\s*W,\s*S\s*=\s*([\d.,]+)\s*VA\.\s*(.+)$/i,
    ))
  ) {
    const [, lbl, p, s, tail] = m;
    const tailTr = trWord(tail, lang);
    return pick(lang, {
      en: `Data ${lbl}: P = ${p} W, S = ${s} VA. ${tailTr}`,
      ja: `データ ${lbl}: P = ${p} W, S = ${s} VA。${tailTr}`,
      ko: `데이터 ${lbl}: P = ${p} W, S = ${s} VA. ${tailTr}`,
      zh: `数据 ${lbl}：P = ${p} W，S = ${s} VA。${tailTr}`,
      de: `Daten ${lbl}: P = ${p} W, S = ${s} VA. ${tailTr}`,
    });
  }
  if ((m = trimmed.match(/^Interval\s+(.+?)\s+berasal dari rentang yang sedang ditampilkan\./i))) {
    const lbl = m[1];
    return pick(lang, {
      en: `Interval ${lbl} comes from the currently displayed range. This summary does not perform appliance disaggregation.`,
      ja: `区間 ${lbl} は現在表示中の期間データです。この集計では機器別の分解を行いません。`,
      ko: `구간 ${lbl}은(는) 현재 표시된 범위의 데이터입니다. 이 요약에서는 기기 분해를 수행하지 않습니다.`,
      zh: `时段 ${lbl} 来自当前显示的区间。此汇总不执行设备负荷分解。`,
      de: `Intervall ${lbl} stammt aus dem angezeigten Bereich. Diese Übersicht führt keine Gerätezerlegung durch.`,
    });
  }
  if ((m = trimmed.match(/^Jumlahkan interval\s+(\d+)\s+dari\s+(\d+)$/i))) {
    return pick(lang, {
      en: `Sum interval ${m[1]} of ${m[2]}`,
      ja: `区間 ${m[1]} / ${m[2]} を加算`,
      ko: `구간 ${m[1]} / ${m[2]} 합산`,
      zh: `累加第 ${m[1]} / ${m[2]} 个时段`,
      de: `Intervall ${m[1]} von ${m[2]} addieren`,
    });
  }
  if ((m = trimmed.match(/^Tambahkan\s+(.+?):\s*([\d.,]+)\s*\+\s*([\d.,]+)\s*=\s*([\d.,]+)\s*kWh\.$/i))) {
    return pick(lang, {
      en: `Add ${m[1]}: ${m[2]} + ${m[3]} = ${m[4]} kWh.`,
      ja: `${m[1]} を加算: ${m[2]} + ${m[3]} = ${m[4]} kWh。`,
      ko: `${m[1]} 추가: ${m[2]} + ${m[3]} = ${m[4]} kWh.`,
      zh: `加上 ${m[1]}：${m[2]} + ${m[3]} = ${m[4]} kWh。`,
      de: `Addiere ${m[1]}: ${m[2]} + ${m[3]} = ${m[4]} kWh.`,
    });
  }
  if (
    (m = trimmed.match(
      /^Pemutaran mengikuti kandidat terbaik dari solver yang sama\.\s*(\d+)\s+mode terpilih;/i,
    ))
  ) {
    const n = m[1];
    return pick(lang, {
      en: `Playback follows the best candidate from the same solver. ${n} mode(s) selected; each appliance may use at most one mode. H stays fixed during optimization.`,
      ja: `再生は同一ソルバーの最良候補を追跡します。${n} モードを選択（各機器は最大1モード）。最適化中、行列 H は固定されます。`,
      ko: `재생은 동일 솔버의 최적 후보를 따릅니다. ${n}개 모드가 선택되었으며 각 기기는 최대 하나의 모드만 사용합니다. 최적화 중 H는 고정됩니다.`,
      zh: `回放跟踪同一求解器的最佳候选。共选中 ${n} 个模式；每台设备最多使用一种模式。优化过程中字典矩阵 H 保持固定。`,
      de: `Die Wiedergabe folgt dem besten Solver-Kandidaten. ${n} Modus/Modi gewählt; jedes Gerät nutzt höchstens einen Modus. H bleibt während der Optimierung fix.`,
    });
  }
  if (
    (m = trimmed.match(
      /^Skala P\s*=\s*([\d.,]+),\s*skala D\s*=\s*([\d.,]+)\.\s*Koefisien tiap mode pada kandidat ini dimulai dari 1\.$/i,
    ))
  ) {
    return pick(lang, {
      en: `Scale P = ${m[1]}, scale D = ${m[2]}. Each mode's activation coefficient starts at 1.`,
      ja: `スケール P = ${m[1]}、スケール D = ${m[2]}。各モードの係数は 1 から開始します。`,
      ko: `스케일 P = ${m[1]}, 스케일 D = ${m[2]}. 각 모드의 활성화 계수는 1에서 시작합니다.`,
      zh: `缩放因子 P = ${m[1]}，D = ${m[2]}。该候选中各模式系数均从 1 开始初始化。`,
      de: `Skala P = ${m[1]}, Skala D = ${m[2]}. Die Koeffizienten jedes Modus starten bei 1.`,
    });
  }
  if (
    (m = trimmed.match(
      /^Koefisien\s+([\d.,]+)\s*→\s*([\d.,]+)\.\s*Batas mode\s+([\d.,]+)\s+sampai\s+([\d.,]+)\.\s*Residual kuadrat ternormalisasi:\s*([\d.,]+)\.$/i,
    ))
  ) {
    return pick(lang, {
      en: `Coefficient ${m[1]} → ${m[2]}. Mode bounds ${m[3]} to ${m[4]}. Normalized squared residual: ${m[5]}.`,
      ja: `係数 ${m[1]} → ${m[2]}。モード範囲 ${m[3]}〜${m[4]}。正規化二乗残差: ${m[5]}。`,
      ko: `계수 ${m[1]} → ${m[2]}. 모드 범위 ${m[3]}~${m[4]}. 정규화 제곱 잔차: ${m[5]}.`,
      zh: `系数 ${m[1]} → ${m[2]}。模式约束范围 ${m[3]} 至 ${m[4]}。归一化平方残差：${m[5]}。`,
      de: `Koeffizient ${m[1]} → ${m[2]}. Modusgrenzen ${m[3]} bis ${m[4]}. Normiertes Residuum²: ${m[5]}.`,
    });
  }
  if (
    (m = trimmed.match(
      /^Model sebelum rekonsiliasi:\s*([\d.,]+)\s*W\.\s*Keluaran solver:\s*(.+?)\.\s*Daya tidak dipaksa naik/i,
    ))
  ) {
    const qTr = trWord(m[2], lang);
    return pick(lang, {
      en: `Model before reconciliation: ${m[1]} W. Solver output: ${qTr}. Power is never scaled up artificially; unmatched loads stay as residual.`,
      ja: `調整前モデル値: ${m[1]} W。ソルバー判定: ${qTr}。実測に合わせるための強制増幅は行わず、未一致負荷は残差として保持します。`,
      ko: `조정 전 모델값: ${m[1]} W. 솔버 판정: ${qTr}. 센서 합계에 맞추기 위해 전력을 강제로 늘리지 않으며 불일치 부하는 잔차로 남깁니다.`,
      zh: `校准前模型功率：${m[1]} W。求解器状态：${qTr}。不会强行拉高模型功率以凑齐电表总量，未匹配负荷保留为残差。`,
      de: `Modell vor Abgleich: ${m[1]} W. Solver-Status: ${qTr}. Leistung wird nicht künstlich hochskaliert; nicht passende Last bleibt Residuum.`,
    });
  }
  if (
    (m = trimmed.match(
      /^Energi meter pada\s+(.+?)\s*=\s*([\d.,]+)\s*kWh\.\s*Alokasi tiap perangkat mengikuti proporsi daya/i,
    ))
  ) {
    return pick(lang, {
      en: `Meter energy at ${m[1]} = ${m[2]} kWh. Per-device allocation follows power proportions, with residual tracked separately.`,
      ja: `${m[1]} のメーター電力量 = ${m[2]} kWh。各機器への配分は電力比率に従い、残差は別計上されます。`,
      ko: `${m[1]} 계량기 에너지 = ${m[2]} kWh. 기기별 할당은 전력 비율을 따르며 잔차는 별도로 계산됩니다.`,
      zh: `${m[1]} 电表电量 = ${m[2]} kWh。各设备按功率比例分摊电量，残差单独统计。`,
      de: `Zählerenergie bei ${m[1]} = ${m[2]} kWh. Geräteanteile folgen dem Leistungsverhältnis, Residuum wird getrennt erfasst.`,
    });
  }
  if (
    (m = trimmed.match(
      /^Seluruh\s+([\d.,]+)\s+baris dijumlahkan untuk kartu dan donut riwayat\.\s*Jejak iterasi di atas adalah kandidat terbaik untuk titik\s+(.+?),\s*bukan iterasi buatan\.$/i,
    ))
  ) {
    return pick(lang, {
      en: `All ${m[1]} rows are summed for the summary cards and donut chart. The iteration trace above is the actual best candidate for point ${m[2]}, not synthetic iterations.`,
      ja: `全 ${m[1]} 行がサマリーカードとドーナツグラフに集計されます。上記の反復履歴はデータ点 ${m[2]} に対する実際の最良候補です。`,
      ko: `전체 ${m[1]}개 행이 요약 카드와 도넛 차트에 합산됩니다. 위 반복 추적은 지점 ${m[2]}의 실제 최적 후보입니다.`,
      zh: `全部 ${m[1]} 行数据均汇总至卡片与环形图。上方迭代轨迹是数据点 ${m[2]} 的真实最优候选，而非模拟动画。`,
      de: `Alle ${m[1]} Zeilen werden für Karten und Donut-Diagramm summiert. Der obige Iterationsverlauf ist der echte beste Kandidat für Punkt ${m[2]}.`,
    });
  }

  // 6. Linear Algebra Lab & Ground Truth Evaluator
  if (
    (m = trimmed.match(
      /^cos\s*θ\s*=\s*([\d.,]+)\s*\|\s*sudut\s*=\s*([\d.,]+)°\s*\|\s*hᵢ·hⱼ\s*=\s*([\d.,]+)$/i,
    ))
  ) {
    return pick(lang, {
      en: `cos θ = ${m[1]} | angle = ${m[2]}° | hᵢ·hⱼ = ${m[3]}`,
      ja: `cos θ = ${m[1]} | 角度 = ${m[2]}° | hᵢ·hⱼ = ${m[3]}`,
      ko: `cos θ = ${m[1]} | 각도 = ${m[2]}° | hᵢ·hⱼ = ${m[3]}`,
      zh: `cos θ = ${m[1]} | 夹角 = ${m[2]}° | hᵢ·hⱼ = ${m[3]}`,
      de: `cos θ = ${m[1]} | Winkel = ${m[2]}° | hᵢ·hⱼ = ${m[3]}`,
    });
  }
  if (
    (m = trimmed.match(
      /^Sampel dicatat\s*\(([\d.,]+)\s*W\s*·\s*(\d+)\s*perangkat aktual\)\.?$/i,
    ))
  ) {
    return pick(lang, {
      en: `Sample recorded (${m[1]} W · ${m[2]} actual device(s)).`,
      ja: `サンプルを記録しました (${m[1]} W · 実稼働 ${m[2]} 台)。`,
      ko: `샘플 기록됨 (${m[1]} W · 실제 기기 ${m[2]}대).`,
      zh: `已记录样本（${m[1]} W · ${m[2]} 台实际设备）。`,
      de: `Stichprobe erfasst (${m[1]} W · ${m[2]} aktive Geräte).`,
    });
  }

  // 7. Dynamic appliance combinations ("A (Mode) + B (Mode)" or "A + B · A + B")
  if (trimmed.includes(" + ") || trimmed.includes(" · ") || trimmed.includes("(")) {
    // Handle "combo · combo"
    if (trimmed.includes(" · ") && trimmed.includes(" + ")) {
      const halves = trimmed.split(" · ");
      const translatedHalves = halves.map((h) => matchDynamicTranslation(h.trim(), lang) ?? h.trim());
      if (translatedHalves.some((h, i) => h !== halves[i].trim())) {
        return translatedHalves.join(" · ");
      }
    }
    if (trimmed.includes(" + ")) {
      const parts = trimmed.split(" + ");
      const trParts = parts.map((p) => translateApplianceAtom(p, lang));
      if (trParts.every((p) => p !== undefined)) {
        return trParts.join(" + ");
      }
    }
    const singleAtom = translateApplianceAtom(trimmed, lang);
    if (singleAtom) return singleAtom;
  }

  return undefined;
}

export function lookupStaticTranslation(
  text: string,
  lang: LangCode,
): string | undefined {
  if (lang === "id") return text;
  const trimmed = text.trim();

  // 1. Curated human-verified overrides (instant 0 ms)
  const curated = STATIC_DICTIONARY[trimmed];
  if (curated) return curated[lang];

  // 2. Pre-compiled full-site static CDN bundle (instant 0 ms once chunk is loaded)
  const bundleHit = loadedBundles[lang]?.[trimmed];
  if (bundleHit !== undefined) return bundleHit;

  // 3. Dynamic template patterns (numbers, dates, timestamps, solver traces — instant 0 ms)
  return matchDynamicTranslation(trimmed, lang);
}

export function tStatic(text: string, lang: LangCode): string {
  return lookupStaticTranslation(text, lang) ?? text;
}
