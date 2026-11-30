"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import {
  RotateCcw,
  Layers,
  Eye,
  EyeOff,
  Play,
  Pause,
  Grid3x3,
  Box,
} from "lucide-react";
import { useTheme } from "@/lib/theme";

export interface HardwarePartMeta {
  id: string;
  label: string;
  category: string;
  spec: string;
  description: string;
  explodeVec: [number, number, number];
  accent: string;
}

const PARTS_CATALOG: Record<string, HardwarePartMeta> = {
  keypad: {
    id: "keypad",
    label: "Keypad Matriks 4×3",
    category: "Antarmuka Lokal",
    spec: "Baris: GPIO 13, 12, 14, 27 · Kolom: 26, 25, 33",
    description:
      "Tombol navigasi menu lokal untuk berpindah tampilan daya, status perangkat, dan pengaturan pada LCD.",
    explodeVec: [0, -0.008, 0.205],
    accent: "#6366f1",
  },
  screws: {
    id: "screws",
    label: "4 Baut Sudut Enclosure",
    category: "Mekanis",
    spec: "M4 Stainless × 4 sudut",
    description:
      "Pengunci tutup polikarbonat transparan terhadap insert kuningan pada bodi enclosure IP65.",
    explodeVec: [0, 0, 0.182],
    accent: "#71717a",
  },
  lid: {
    id: "lid",
    label: "Tutup Polikarbonat Transparan",
    category: "Enclosure IP65",
    spec: "Polikarbonat bening 158×90 mm",
    description:
      "Pelindung debu dan sentuhan langsung sekaligus memungkinkan pembacaan LCD 20×4 dan LED status dari luar.",
    explodeVec: [0, 0, 0.145],
    accent: "#0ea5e9",
  },
  lcd: {
    id: "lcd",
    label: "LCD 20×4 I²C",
    category: "Tampilan Lokal",
    spec: "Alamat 0x27 · SDA GPIO 21 · SCL GPIO 22 · 5V",
    description:
      "Menampilkan tegangan (V), arus (A), daya aktif (W), frekuensi (Hz), energi (kWh), dan faktor daya secara langsung.",
    explodeVec: [0, 0.016, 0.092],
    accent: "#16a34a",
  },
  ldr: {
    id: "ldr",
    label: "Sensor Cahaya LDR (LM393)",
    category: "Sensor Lingkungan",
    spec: "GPIO 34 (ADC) · 3,3V",
    description:
      "Mendeteksi intensitas cahaya kamar untuk pengaturan backlight otomatis dan pencatatan kondisi ruang.",
    explodeVec: [0, 0.042, 0.086],
    accent: "#eab308",
  },
  esp32: {
    id: "esp32",
    label: "ESP32 DevKit v1 + Expansion Base Plate",
    category: "Mikrokontroler & Catu DC",
    spec: "Dual-Core 240 MHz · Jack 12V → 5V / 3,3V",
    description:
      "Core 0 menangani WiFi/HTTPS ke API; Core 1 membaca PZEM-004T, memperbarui LCD, dan memindai keypad.",
    explodeVec: [0.036, 0.008, 0.042],
    accent: "#7040c9",
  },
  pzem: {
    id: "pzem",
    label: "Sensor Energi PZEM-004T v3.0",
    category: "Pengukuran AC 220V",
    spec: "80–260V AC · 100A · UART2 GPIO 16/17",
    description:
      "Mengukur P, V, I, PF, frekuensi, dan energi kumulatif dengan isolasi optokopler pada jalur TTL 5V.",
    explodeVec: [-0.036, 0.015, 0.048],
    accent: "#0d9488",
  },
  ct: {
    id: "ct",
    label: "Split-Core CT 100A",
    category: "Transformator Arus",
    spec: "100A / 100mA · Jepit 1 Kabel Fasa (L)",
    description:
      "Menjepit satu konduktor fasa saja (bukan fasa+netral bersamaan) agar fluks magnet tidak saling meniadakan.",
    explodeVec: [0.048, -0.018, 0.052],
    accent: "#3b82f6",
  },
  tb1504: {
    id: "tb1504",
    label: "Terminal Barrier 4-Pole TB-1504",
    category: "Distribusi AC Langsung",
    spec: "15A / 600V · L_IN, N_IN, L_OUT, N_OUT",
    description:
      "Titik distribusi AC 220V revisi v2 (langsung tanpa modul relay) antara steker input, sensor PZEM, dan stopkontak output.",
    explodeVec: [-0.01, -0.026, 0.054],
    accent: "#f59e0b",
  },
  wiring: {
    id: "wiring",
    label: "Kabel Internal AC & Bus DC",
    category: "Pengkabelan",
    spec: "Fasa (Merah) · Netral (Biru) · Jumper Sinyal",
    description:
      "Penataan jalur kabel tegangan tinggi 220V yang dipisahkan dari bus sinyal DC 5V/3,3V.",
    explodeVec: [0, 0, 0.015],
    accent: "#ef4444",
  },
  steker: {
    id: "steker",
    label: "Steker Broco Putih (Input PLN)",
    category: "Konektor Eksternal AC",
    spec: "220V AC Input · Kabel 2×1,5 mm²",
    description:
      "Masukan sumber listrik utama kamar kos menuju terminal TB-1504 melalui cable gland bawah.",
    explodeVec: [-0.036, -0.034, 0],
    accent: "#64748b",
  },
  adapter: {
    id: "adapter",
    label: "Adaptor Eksternal 12V DC",
    category: "Catu Daya Mikrokontroler",
    spec: "12V DC 2A · DC Barrel Jack 5,5×2,1 mm",
    description:
      "Menyuplai Expansion Base Plate ESP32 secara terpisah agar catu logika tetap stabil dan terisolasi dari jalur beban.",
    explodeVec: [0, -0.04, 0],
    accent: "#475569",
  },
  outbow: {
    id: "outbow",
    label: "Stopkontak Outbow Broco (Output Beban)",
    category: "Konektor Eksternal AC",
    spec: "220V AC Output → Beban Kamar Kos",
    description:
      "Keluaran AC 220V yang telah melewati CT 100A menuju terminal stopkontak peralatan kamar kos.",
    explodeVec: [0.036, -0.034, 0],
    accent: "#b45309",
  },
  enclosure: {
    id: "enclosure",
    label: "Enclosure Bawah IP65 + Gland",
    category: "Mekanis & Proteksi",
    spec: "ABS 158×90×60 mm · 3 Cable Gland",
    description:
      "Rumah pelindung utama tempat dudukan PCB, terminal barrier, gasket kedap, dan 3 gland kabel bawah.",
    explodeVec: [0, 0, -0.045],
    accent: "#0f766e",
  },
};

const QUICK_PARTS = [
  "esp32",
  "pzem",
  "ct",
  "tb1504",
  "lcd",
  "keypad",
  "lid",
  "steker",
  "adapter",
  "outbow",
] as const;

function classifyPartId(obj: THREE.Object3D): string {
  // Check object and its ancestor chain for exact semantic match
  let cur: THREE.Object3D | null = obj;
  while (cur) {
    const n = cur.name || "";
    if (n.startsWith("Layer5") || n.startsWith("Keypad") || n.startsWith("KeyCap") || n.startsWith("KeyLegend")) {
      return "keypad";
    }
    if (n.startsWith("Screw")) return "screws";
    if (n.startsWith("Clear") || n.startsWith("Lid_")) return "lid";
    if (n.startsWith("LCD")) return "lcd";
    if (n.startsWith("LDR")) return "ldr";
    if (n.startsWith("ESP") || n.startsWith("BP_") || n.startsWith("DC_")) return "esp32";
    if (n.startsWith("PZEM")) return "pzem";
    if (n.startsWith("CT")) return "ct";
    if (n.startsWith("TB1504")) return "tb1504";
    if (n.startsWith("AC_") || n.startsWith("Jumper") || n.startsWith("Wire")) return "wiring";
    if (n.startsWith("Steker")) return "steker";
    if (n.startsWith("Adapter")) return "adapter";
    if (n.startsWith("Broco")) return "outbow";
    if (n.startsWith("Cable_")) return "wiring";
    if (
      n.startsWith("Enclosure") ||
      n.startsWith("CornerPost") ||
      n.startsWith("BrassInsert") ||
      n.startsWith("Gasket") ||
      n.startsWith("Gland")
    ) {
      return "enclosure";
    }
    cur = cur.parent;
  }
  return "enclosure";
}

type CameraPreset = "iso" | "front" | "side" | "back" | "inside";

const CAMERA_PRESETS: Record<
  CameraPreset,
  {
    label: string;
    pos: [number, number, number];
    target: [number, number, number];
    explodedPos: [number, number, number];
    explodedTarget: [number, number, number];
  }
> = {
  iso: {
    label: "Isometrik",
    pos: [0.50, 0.16, 0.66],
    target: [0, 0.015, 0.04],
    explodedPos: [0.64, 0.18, 0.72],
    explodedTarget: [0, 0.01, 0.09],
  },
  front: {
    label: "Depan",
    pos: [0.0, 0.02, 0.78],
    target: [0, 0.015, 0.04],
    explodedPos: [0.0, 0.02, 0.92],
    explodedTarget: [0, 0.01, 0.08],
  },
  inside: {
    label: "Dalam",
    pos: [0.22, 0.10, 0.50],
    target: [0, 0.055, 0.04],
    explodedPos: [0.34, 0.12, 0.62],
    explodedTarget: [0, 0.045, 0.08],
  },
  side: {
    label: "Samping",
    pos: [0.76, 0.08, 0.14],
    target: [0, 0.015, 0.05],
    explodedPos: [0.90, 0.09, 0.18],
    explodedTarget: [0, 0.015, 0.095],
  },
  back: {
    label: "Belakang",
    pos: [-0.38, 0.12, -0.66],
    target: [0, 0.015, 0.03],
    explodedPos: [-0.50, 0.14, -0.78],
    explodedTarget: [0, 0.015, 0.06],
  },
};

interface ExplodableNode {
  obj: THREE.Object3D;
  partId: string;
  basePos: THREE.Vector3;
  explodeDelta: THREE.Vector3;
}

export default function HardwareViewer3D() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const { resolved } = useTheme();

  const [loading, setLoading] = useState(true);
  const [loadProgress, setLoadProgress] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [explodePct, setExplodePct] = useState(0);
  const [lidVisible, setLidVisible] = useState(true);
  const [autoRotate, setAutoRotate] = useState(false);
  const [wireframe, setWireframe] = useState(false);
  const [selectedPart, setSelectedPart] = useState<string>("esp32");
  const [hoveredPart, setHoveredPart] = useState<string | null>(null);
  const [activePreset, setActivePreset] = useState<CameraPreset>("iso");

  // Imperative refs shared with Three.js animation loop
  const targetExplodeRef = useRef(0);
  const currentExplodeRef = useRef(0);
  const lidVisibleRef = useRef(true);
  const autoRotateRef = useRef(false);
  const wireframeRef = useRef(false);
  const selectedPartRef = useRef<string>("esp32");
  const hoveredPartRef = useRef<string | null>(null);
  const themeRef = useRef(resolved);

  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const camAnimRef = useRef<{
    active: boolean;
    fromPos: THREE.Vector3;
    toPos: THREE.Vector3;
    fromTarget: THREE.Vector3;
    toTarget: THREE.Vector3;
    t: number;
  } | null>(null);

  useEffect(() => {
    targetExplodeRef.current = explodePct / 100;
  }, [explodePct]);

  useEffect(() => {
    lidVisibleRef.current = lidVisible;
  }, [lidVisible]);

  useEffect(() => {
    autoRotateRef.current = autoRotate;
  }, [autoRotate]);

  useEffect(() => {
    wireframeRef.current = wireframe;
  }, [wireframe]);

  useEffect(() => {
    selectedPartRef.current = selectedPart;
  }, [selectedPart]);

  useEffect(() => {
    themeRef.current = resolved;
    if (sceneRef.current) {
      sceneRef.current.background = new THREE.Color(
        resolved === "dark" ? "#111216" : "#f2f1ed",
      );
    }
  }, [resolved]);

  const animateCamera = useCallback(
    (preset: CameraPreset, forceExplodeRatio?: number) => {
      setActivePreset(preset);
      if (!cameraRef.current || !controlsRef.current) return;
      const cfg = CAMERA_PRESETS[preset];
      const ratio =
        forceExplodeRatio !== undefined
          ? forceExplodeRatio
          : targetExplodeRef.current;
      const toPos = new THREE.Vector3(...cfg.pos).lerp(
        new THREE.Vector3(...cfg.explodedPos),
        ratio,
      );
      const toTarget = new THREE.Vector3(...cfg.target).lerp(
        new THREE.Vector3(...cfg.explodedTarget),
        ratio,
      );
      camAnimRef.current = {
        active: true,
        fromPos: cameraRef.current.position.clone(),
        toPos,
        fromTarget: controlsRef.current.target.clone(),
        toTarget,
        t: 0,
      };
      if (preset === "inside") {
        setLidVisible(false);
      }
    },
    [],
  );

  const handleExplodePreset = useCallback(
    (pct: number) => {
      setExplodePct(pct);
      animateCamera(activePreset, pct / 100);
    },
    [activePreset, animateCamera],
  );

  const handleReset = useCallback(() => {
    setExplodePct(0);
    setLidVisible(true);
    setWireframe(false);
    setAutoRotate(false);
    animateCamera("iso", 0);
  }, [animateCamera]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let disposed = false;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: "high-performance",
      });
    } catch {
      queueMicrotask(() => {
        if (!disposed) {
          setErrorMsg("WebGL tidak tersedia di peramban ini. Gunakan tab Render Studio 3D di bawah.");
          setLoading(false);
        }
      });
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(
      themeRef.current === "dark" ? "#111216" : "#f2f1ed",
    );
    sceneRef.current = scene;

    // Studio IBL reflections via RoomEnvironment (no external HDRI needed)
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const camera = new THREE.PerspectiveCamera(
      36,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.01,
      20,
    );
    camera.position.set(...CAMERA_PRESETS.iso.pos);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.minDistance = 0.16;
    controls.maxDistance = 2.2;
    controls.target.set(...CAMERA_PRESETS.iso.target);
    controls.update();
    controlsRef.current = controls;

    // Studio lighting rig
    const hemi = new THREE.HemisphereLight(0xffffff, 0x8d959e, 0.85);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfffaf2, 1.55);
    keyLight.position.set(1.4, 2.2, 1.8);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.bias = -0.0004;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xdce8ff, 0.65);
    fillLight.position.set(-1.6, 0.8, 1.2);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xffffff, 0.55);
    rimLight.position.set(0.0, 1.2, -1.8);
    scene.add(rimLight);

    // Subtle architectural ground grid
    const grid = new THREE.GridHelper(1.2, 24, 0x8a8f98, 0xc7cacf);
    grid.position.set(0, -0.16, 0.04);
    const gridMats = Array.isArray(grid.material) ? grid.material : [grid.material];
    gridMats.forEach((m) => {
      m.transparent = true;
      m.opacity = 0.24;
    });
    scene.add(grid);

    const explodableNodes: ExplodableNode[] = [];
    const meshPartMap = new Map<THREE.Mesh, string>();
    const originalMaterials = new Map<
      THREE.MeshStandardMaterial,
      { emissive: THREE.Color; emissiveIntensity: number }
    >();
    const lidObjects: THREE.Object3D[] = [];
    const interactiveMeshes: THREE.Mesh[] = [];

    const loader = new GLTFLoader();
    loader.load(
      "/hardware/wattara_enclosure_v2.glb",
      (gltf) => {
        if (disposed) return;
        const root = gltf.scene;
        scene.add(root);

        // Identify movable sub-assemblies cleanly without double-translating children
        const movedRoots = new Set<THREE.Object3D>();
        const registerNode = (obj: THREE.Object3D, partId: string) => {
          // Skip if an ancestor is already registered as an explodable root
          let p = obj.parent;
          while (p) {
            if (movedRoots.has(p)) return;
            p = p.parent;
          }
          movedRoots.add(obj);
          const meta = PARTS_CATALOG[partId] ?? PARTS_CATALOG.enclosure;
          explodableNodes.push({
            obj,
            partId,
            basePos: obj.position.clone(),
            explodeDelta: new THREE.Vector3(...meta.explodeVec),
          });
        };

        // Top-level layer groups are direct children of root; register Steker_Broco_Putih as a whole group,
        // Layer5_Front_Keypad_3x4 as a whole group, and individual leaf meshes inside Layers 1–4.
        root.traverse((obj) => {
          if (obj === root) return;
          if (obj.name === "Layer5_Front_Keypad_3x4") {
            registerNode(obj, "keypad");
          } else if (obj.name === "Steker_Broco_Putih") {
            registerNode(obj, "steker");
          }
        });

        root.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            const partId = classifyPartId(obj);
            meshPartMap.set(obj, partId);
            interactiveMeshes.push(obj);

            if (partId === "lid" || partId === "screws") {
              lidObjects.push(obj);
            }

            // Clone material so highlight/wireframe works cleanly per mesh
            if (obj.material) {
              const mats = Array.isArray(obj.material)
                ? obj.material.map((m) => m.clone())
                : [obj.material.clone()];
              mats.forEach((m) => {
                if (m instanceof THREE.MeshStandardMaterial) {
                  if (partId === "lid") {
                    m.transparent = true;
                    m.opacity = Math.min(m.opacity ?? 0.34, 0.34);
                    m.roughness = 0.08;
                    m.depthWrite = false;
                  }
                  originalMaterials.set(m, {
                    emissive: m.emissive ? m.emissive.clone() : new THREE.Color(0x000000),
                    emissiveIntensity: m.emissiveIntensity ?? 0,
                  });
                }
              });
              obj.material = Array.isArray(obj.material) ? mats : mats[0];
            }

            obj.castShadow = partId !== "lid";
            obj.receiveShadow = true;
            registerNode(obj, partId);
          }
        });

        setLoading(false);
      },
      (xhr) => {
        if (xhr.total > 0) {
          setLoadProgress(Math.round((xhr.loaded / xhr.total) * 100));
        }
      },
      (err) => {
        console.error("GLB load error:", err);
        if (!disposed) {
          setErrorMsg("Gagal memuat model 3D GLB. Pastikan berkas /hardware/wattara_enclosure_v2.glb tersedia.");
          setLoading(false);
        }
      },
    );

    // Raycasting for hover & click inspection
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };

    const pickPartAt = (clientX: number, clientY: number): string | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const visibleMeshes = interactiveMeshes.filter((m) => m.visible);
      const hits = raycaster.intersectObjects(visibleMeshes, false);
      if (hits.length === 0) return null;
      // Prefer internal component if user hovers through transparent lid when lid is visible
      const nonLid = hits.find((h) => meshPartMap.get(h.object as THREE.Mesh) !== "lid");
      const chosen = (currentExplodeRef.current < 0.15 && nonLid) ? nonLid : hits[0];
      return meshPartMap.get(chosen.object as THREE.Mesh) ?? null;
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };
    const onPointerMove = (e: PointerEvent) => {
      const pid = pickPartAt(e.clientX, e.clientY);
      hoveredPartRef.current = pid;
      setHoveredPart(pid);
      renderer.domElement.style.cursor = pid ? "pointer" : "grab";
    };
    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (dist < 6) {
        const pid = pickPartAt(e.clientX, e.clientY);
        if (pid) setSelectedPart(pid);
      }
    };

    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointermove", onPointerMove);
    renderer.domElement.addEventListener("pointerup", onPointerUp);

    // ResizeObserver for crisp responsive canvas
    const ro = new ResizeObserver(() => {
      if (disposed || !container) return;
      const w = container.clientWidth;
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(container);

    // Main 60 FPS loop
    let rafId = 0;
    let lastWire = false;
    let lastLid = true;
    let lastHighlightKey = "";

    const animate = () => {
      rafId = requestAnimationFrame(animate);

      // Smooth damped explode interpolation
      const diff = targetExplodeRef.current - currentExplodeRef.current;
      if (Math.abs(diff) > 0.0005) {
        currentExplodeRef.current += diff * 0.11;
        // Smoothstep easing curve for realistic mechanical glide
        const t = currentExplodeRef.current;
        const eased = t * t * (3 - 2 * t);
        for (const item of explodableNodes) {
          item.obj.position
            .copy(item.basePos)
            .addScaledVector(item.explodeDelta, eased);
        }
      }

      // Lid visibility toggle
      if (lastLid !== lidVisibleRef.current) {
        lastLid = lidVisibleRef.current;
        for (const l of lidObjects) {
          l.visible = lastLid;
        }
      }

      // Wireframe toggle
      if (lastWire !== wireframeRef.current) {
        lastWire = wireframeRef.current;
        for (const m of interactiveMeshes) {
          const mats = Array.isArray(m.material) ? m.material : [m.material];
          mats.forEach((mat) => {
            if ("wireframe" in mat) {
              (mat as THREE.MeshStandardMaterial).wireframe = lastWire;
            }
          });
        }
      }

      // Subtle emissive highlight on hovered / selected subsystem
      const activeKey = `${selectedPartRef.current}|${hoveredPartRef.current ?? ""}`;
      if (activeKey !== lastHighlightKey) {
        lastHighlightKey = activeKey;
        for (const m of interactiveMeshes) {
          const pid = meshPartMap.get(m);
          const isHov = pid === hoveredPartRef.current;
          const isSel = pid === selectedPartRef.current;
          const mats = Array.isArray(m.material) ? m.material : [m.material];
          mats.forEach((mat) => {
            if (mat instanceof THREE.MeshStandardMaterial) {
              const orig = originalMaterials.get(mat);
              if (!orig) return;
              if (isHov) {
                mat.emissive.set("#38bdf8");
                mat.emissiveIntensity = 0.26;
              } else if (isSel) {
                mat.emissive.set("#7c3aed");
                mat.emissiveIntensity = 0.22;
              } else {
                mat.emissive.copy(orig.emissive);
                mat.emissiveIntensity = orig.emissiveIntensity;
              }
            }
          });
        }
      }

      // Camera preset tween
      if (camAnimRef.current?.active) {
        const anim = camAnimRef.current;
        anim.t = Math.min(1, anim.t + 0.065);
        const e = 1 - Math.pow(1 - anim.t, 3);
        camera.position.lerpVectors(anim.fromPos, anim.toPos, e);
        controls.target.lerpVectors(anim.fromTarget, anim.toTarget, e);
        if (anim.t >= 1) anim.active = false;
      }

      controls.autoRotate = autoRotateRef.current;
      controls.autoRotateSpeed = 1.6;
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro.disconnect();
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      controls.dispose();
      envTex.dispose();
      pmrem.dispose();
      scene.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          o.geometry?.dispose();
          const ms = Array.isArray(o.material) ? o.material : [o.material];
          ms.forEach((m) => m?.dispose());
        }
      });
      renderer.dispose();
    };
  }, []);

  const inspectedMeta =
    PARTS_CATALOG[hoveredPart ?? selectedPart] ?? PARTS_CATALOG.esp32;

  return (
    <section className="hw-viewer-shell" aria-label="Inspeksi Model 3D Interaktif">
      <div className="hw-viewer-stage">
        <div ref={containerRef} className="hw-canvas-wrap" />

        {loading && (
          <div className="hw-overlay-status">
            <Box size={20} className="animate-pulse" />
            <span>Memuat model 3D Wattara v2… {loadProgress}%</span>
          </div>
        )}

        {errorMsg && (
          <div className="hw-overlay-status hw-overlay-error">
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Top-left camera presets */}
        <div className="hw-floating-bar hw-top-left" role="toolbar" aria-label="Sudut kamera">
          {(Object.keys(CAMERA_PRESETS) as CameraPreset[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => animateCamera(key)}
              className={`hw-chip ${activePreset === key ? "is-active" : ""}`}
            >
              {CAMERA_PRESETS[key].label}
            </button>
          ))}
        </div>

        {/* Top-right view tools */}
        <div className="hw-floating-bar hw-top-right" role="toolbar" aria-label="Alat tampilan">
          <button
            type="button"
            className={`hw-chip ${!lidVisible ? "is-active" : ""}`}
            onClick={() => setLidVisible((v) => !v)}
            title={lidVisible ? "Sembunyikan tutup bening" : "Tampilkan tutup bening"}
          >
            {lidVisible ? <EyeOff size={14} /> : <Eye size={14} />}
            <span>{lidVisible ? "Buka tutup" : "Pasang tutup"}</span>
          </button>
          <button
            type="button"
            className={`hw-chip ${autoRotate ? "is-active" : ""}`}
            onClick={() => setAutoRotate((v) => !v)}
            title="Putar otomatis"
          >
            {autoRotate ? <Pause size={14} /> : <Play size={14} />}
            <span>Putar 3D</span>
          </button>
          <button
            type="button"
            className={`hw-chip ${wireframe ? "is-active" : ""}`}
            onClick={() => setWireframe((v) => !v)}
            title="Mode wireframe"
          >
            <Grid3x3 size={14} />
          </button>
          <button
            type="button"
            className="hw-chip"
            onClick={handleReset}
            title="Reset tampilan"
          >
            <RotateCcw size={14} />
          </button>
        </div>

        {/* Bottom Explode View Controller */}
        <div className="hw-explode-dock">
          <div className="hw-explode-head">
            <span className="hw-explode-title">
              <Layers size={15} />
              Explode View
            </span>
            <span className="mono hw-explode-val">{explodePct}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            step={1}
            value={explodePct}
            aria-label="Persentase explode view 3D"
            onChange={(e) => setExplodePct(Number(e.target.value))}
            className="hw-explode-slider"
          />
          <div className="hw-explode-presets">
            <button
              type="button"
              className={`hw-chip ${explodePct === 0 ? "is-active" : ""}`}
              onClick={() => handleExplodePreset(0)}
            >
              Rakit (0%)
            </button>
            <button
              type="button"
              className={`hw-chip ${explodePct === 50 ? "is-active" : ""}`}
              onClick={() => handleExplodePreset(50)}
            >
              Semi (50%)
            </button>
            <button
              type="button"
              className={`hw-chip ${explodePct === 100 ? "is-active" : ""}`}
              onClick={() => handleExplodePreset(100)}
            >
              Explode (100%)
            </button>
          </div>
        </div>
      </div>

      {/* Side Inspector Panel */}
      <aside className="hw-inspector-panel" aria-label="Detail komponen terpilih">
        <div className="hw-inspector-header">
          <p className="eyebrow" style={{ marginBottom: 6 }}>
            Inspektor Komponen
          </p>
          <p className="muted">
            Seret untuk memutar 360°, gulir untuk zoom, klik komponen pada model 3D atau pilih dari daftar.
          </p>
        </div>

        <div className="hw-part-focus">
          <span className="hw-part-cat">{inspectedMeta.category}</span>
          <h3>{inspectedMeta.label}</h3>
          <p className="mono hw-part-spec">{inspectedMeta.spec}</p>
          <p className="hw-part-desc">{inspectedMeta.description}</p>
        </div>

        <div className="hw-part-list">
          <p className="hw-list-label">Daftar Komponen Utama</p>
          <div className="hw-part-chips">
            {QUICK_PARTS.map((pid) => {
              const p = PARTS_CATALOG[pid];
              const isAct = selectedPart === pid;
              return (
                <button
                  key={pid}
                  type="button"
                  onClick={() => {
                    setSelectedPart(pid);
                    if (
                      explodePct < 35 &&
                      ["esp32", "pzem", "ct", "tb1504", "lcd"].includes(pid)
                    ) {
                      handleExplodePreset(70);
                    }
                  }}
                  className={`hw-part-btn ${isAct ? "is-selected" : ""}`}
                >
                  <span
                    className="hw-dot"
                    style={{ background: p.accent }}
                    aria-hidden="true"
                  />
                  <span>{p.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </aside>
    </section>
  );
}
