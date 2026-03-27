import { useState, useRef, useEffect, useCallback } from "react"
import { motion, AnimatePresence } from "framer-motion"
import {
  Ruler, Target, ZoomIn, ZoomOut, Crosshair, Play, RotateCcw,
  Copy, CheckCircle2, AlertTriangle, X, Info, Settings2,
  Layers, Gauge, MousePointer, FlaskConical, ChevronRight,
  ArrowUp, ArrowDown, ArrowLeft, ArrowRight, Scan, Plus, Minus
} from "lucide-react"
import { useLocation } from "wouter"

// ════════════════════════════════════
// PART SHAPE TYPES + RENDERER
// ════════════════════════════════════
type PartKind = "bolt" | "nut" | "washer" | "plate" | "ring"

function derivePartKind(partType: string): PartKind {
  const pt = (partType ?? "").toLowerCase()
  if (pt.includes("bolt") || pt.includes("screw") || pt.includes("core")) return "bolt"
  if (pt.includes("nut") || pt.includes("hex")) return "nut"
  if (pt.includes("washer")) return "washer"
  if (pt.includes("ring")) return "ring"
  return "plate"
}

function PartSVG3D({ kind, color, isFocused, selectedPoint }: {
  kind: PartKind; color: string; isFocused: boolean; selectedPoint: { x: number; y: number } | null
}) {
  const hi = color + "ff"
  const mid = color + "cc"
  const lo = color + "77"
  const shadow = "#00000055"

  // Core Bolt shape
  if (kind === "bolt") {
    return (
      <svg width={72} height={130} viewBox="0 0 72 130">
        {/* Hex head */}
        <polygon points="36,4 62,18 62,44 36,58 10,44 10,18"
          fill={mid} stroke={hi} strokeWidth={1.5} />
        <polygon points="36,10 56,22 56,40 36,52 16,40 16,22"
          fill={hi} stroke="none" opacity={0.25} />
        {/* Head highlight line */}
        <line x1={16} y1={31} x2={56} y2={31} stroke={hi} strokeWidth={0.8} opacity={0.3} />
        {/* Shank */}
        <rect x={28} y={58} width={16} height={48} rx={3}
          fill={mid} stroke={hi} strokeWidth={1} />
        <rect x={30} y={58} width={5} height={48} rx={2}
          fill={hi} opacity={0.25} />
        {/* Thread lines */}
        {[66,72,78,84,90,96,102].map(y => (
          <line key={y} x1={28} y1={y} x2={44} y2={y}
            stroke={lo} strokeWidth={2} strokeLinecap="round" />
        ))}
        {/* Tip */}
        <polygon points="28,106 44,106 40,120 32,120"
          fill={lo} stroke={hi} strokeWidth={0.8} />
        {/* Shadow under head */}
        <ellipse cx={36} cy={60} rx={12} ry={2} fill={shadow} />
        {/* Measurement point */}
        {selectedPoint && isFocused && (
          <motion.circle cx={36} cy={80} r={5} fill="#facc15" opacity={0.9}
            animate={{ scale: [1, 1.4, 1], opacity: [0.9, 0.5, 0.9] }}
            transition={{ duration: 0.8, repeat: Infinity }} />
        )}
        {/* Focus shimmer */}
        {isFocused && (
          <motion.rect x={10} y={4} width={52} height={120} rx={4}
            fill="white" opacity={0}
            animate={{ opacity: [0, 0.07, 0] }}
            transition={{ duration: 2, repeat: Infinity }} />
        )}
      </svg>
    )
  }

  // Hex Nut
  if (kind === "nut") {
    return (
      <svg width={90} height={90} viewBox="0 0 90 90">
        <polygon points="45,5 77,22 77,57 45,74 13,57 13,22"
          fill={mid} stroke={hi} strokeWidth={1.5} />
        <polygon points="45,12 70,26 70,51 45,65 20,51 20,26"
          fill={hi} stroke="none" opacity={0.18} />
        <circle cx={45} cy={39} r={14} fill="#0f172a" stroke={lo} strokeWidth={2} />
        {/* Facet shading */}
        {Array.from({length:6}, (_,i) => {
          const a1 = (i/6)*Math.PI*2 - Math.PI/6
          const a2 = ((i+1)/6)*Math.PI*2 - Math.PI/6
          const R = 32
          return <line key={i}
            x1={45+R*Math.cos(a1)} y1={39+R*Math.sin(a1)}
            x2={45+R*Math.cos(a2)} y2={39+R*Math.sin(a2)}
            stroke={i%2===0 ? hi : lo} strokeWidth={0.8} opacity={0.3} />
        })}
        {selectedPoint && isFocused && (
          <motion.circle cx={45} cy={39} r={5} fill="#facc15" opacity={0.9}
            animate={{ scale:[1,1.4,1] }} transition={{ duration:0.8, repeat:Infinity }} />
        )}
        {isFocused && (
          <motion.ellipse cx={45} cy={30} rx={22} ry={8} fill="white"
            animate={{ opacity:[0, 0.08, 0] }} transition={{ duration:2, repeat:Infinity }} />
        )}
      </svg>
    )
  }

  // Washer
  if (kind === "washer") {
    return (
      <svg width={90} height={30} viewBox="0 0 90 30">
        {/* Outer ring top */}
        <ellipse cx={45} cy={10} rx={38} ry={10} fill={mid} stroke={hi} strokeWidth={1.2} />
        <ellipse cx={45} cy={10} rx={38} ry={10} fill={hi} opacity={0.15} />
        {/* Outer side */}
        <rect x={7} y={10} width={76} height={10} fill={lo} />
        {/* Inner hole (top) */}
        <ellipse cx={45} cy={10} rx={16} ry={4} fill="#0f172a" stroke={lo} strokeWidth={1} />
        {/* Bottom ring */}
        <ellipse cx={45} cy={20} rx={38} ry={10} fill={lo} stroke={lo} strokeWidth={0.8} />
        <ellipse cx={45} cy={20} rx={16} ry={4} fill="#0f172a" />
        {isFocused && (
          <motion.ellipse cx={45} cy={10} rx={38} ry={10} fill="white"
            animate={{ opacity:[0, 0.08, 0] }} transition={{ duration:2, repeat:Infinity }} />
        )}
        {selectedPoint && isFocused && (
          <motion.circle cx={45} cy={10} r={4} fill="#facc15" opacity={0.9}
            animate={{ scale:[1,1.4,1] }} transition={{ duration:0.8, repeat:Infinity }} />
        )}
      </svg>
    )
  }

  // Ring (O-ring)
  if (kind === "ring") {
    return (
      <svg width={90} height={90} viewBox="0 0 90 90">
        <defs>
          <radialGradient id="rg-ring" cx="35%" cy="30%">
            <stop offset="0%" stopColor={hi} />
            <stop offset="60%" stopColor={mid} />
            <stop offset="100%" stopColor={lo} />
          </radialGradient>
        </defs>
        {/* Ring body */}
        <path d={`M 45 7 A 38 38 0 1 0 45.01 7 Z M 45 27 A 18 18 0 1 1 45.01 27 Z`}
          fillRule="evenodd" fill="url(#rg-ring)" stroke={hi} strokeWidth={0.8} />
        <circle cx={45} cy={45} r={18} fill="#0f172a" />
        {/* Cross section lines */}
        {Array.from({length:8}, (_,i) => {
          const a = (i/8)*Math.PI*2
          return <line key={i}
            x1={45+18*Math.cos(a)} y1={45+18*Math.sin(a)}
            x2={45+38*Math.cos(a)} y2={45+38*Math.sin(a)}
            stroke={lo} strokeWidth={0.5} opacity={0.2} />
        })}
        {selectedPoint && isFocused && (
          <motion.circle cx={45} cy={20} r={4} fill="#facc15" opacity={0.9}
            animate={{ scale:[1,1.4,1] }} transition={{ duration:0.8, repeat:Infinity }} />
        )}
        {isFocused && (
          <motion.path d={`M 45 7 A 38 38 0 1 0 45.01 7 Z M 45 27 A 18 18 0 1 1 45.01 27 Z`}
            fillRule="evenodd" fill="white"
            animate={{ opacity:[0, 0.07, 0] }} transition={{ duration:2, repeat:Infinity }} />
        )}
      </svg>
    )
  }

  // Plate / bracket (default)
  const pw = 110, ph = 70
  const px = (120-pw)/2, py = (90-ph)/2
  return (
    <svg width={120} height={90} viewBox="0 0 120 90">
      <defs>
        <linearGradient id="plg-plate" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={hi} />
          <stop offset="45%" stopColor={mid} />
          <stop offset="100%" stopColor={lo} />
        </linearGradient>
      </defs>
      {/* Surface grain */}
      {Array.from({length:10}, (_,i) => (
        <line key={i} x1={px} y1={py+i*(ph/10)} x2={px+pw} y2={py+i*(ph/10)}
          stroke={hi} strokeWidth={0.4} opacity={0.08} />
      ))}
      <rect x={px} y={py} width={pw} height={ph} rx={8} fill="url(#plg-plate)" stroke={hi} strokeWidth={1} />
      {/* Corner holes */}
      {[[px+12,py+12],[px+pw-12,py+12],[px+12,py+ph-12],[px+pw-12,py+ph-12]].map(([hx,hy],i) => (
        <circle key={i} cx={hx} cy={hy} r={6} fill="#0f172a" stroke={lo} strokeWidth={1} />
      ))}
      {selectedPoint && isFocused && (
        <motion.circle cx={60} cy={45} r={5} fill="#facc15" opacity={0.9}
          animate={{ scale:[1,1.4,1] }} transition={{ duration:0.8, repeat:Infinity }} />
      )}
      {isFocused && (
        <motion.rect x={px} y={py} width={pw} height={ph} rx={8} fill="white"
          animate={{ opacity:[0, 0.07, 0] }} transition={{ duration:2, repeat:Infinity }} />
      )}
    </svg>
  )
}

// ════════════════════════════════════
// TYPES
// ════════════════════════════════════
interface PlatedData {
  partType: string
  material: string
  thickness: number
  qualityScore: number
  status: string
  voltage: number
  current: number
  time: number
  plateColor: string
}

interface MeasurementPoint {
  id: string
  label: string
  x: number // % from left
  y: number // % from top
  specMin: number // μm
  specMax: number // μm
  zone: string   // measurement zone label
}

interface MeasResult {
  point: string
  measured: number
  specMin: number
  specMax: number
  pass: boolean
  deviation: number
}

// ════════════════════════════════════
// CONSTANTS
// ════════════════════════════════════
const PLATING_TYPES = [
  { id: "nickel", label: "Nickel / ニッケル (Ni)", color: "#94a3b8", passMin: 5, passMax: 25, optimalDist: 25, unit: "μm" },
  { id: "gold",   label: "Gold / 金 (Au)",         color: "#f59e0b", passMin: 0.5, passMax: 3, optimalDist: 18, unit: "μm" },
  { id: "zinc",   label: "Zinc / 亜鉛 (Zn)",       color: "#7dd3fc", passMin: 5, passMax: 20, optimalDist: 22, unit: "μm" },
  { id: "copper", label: "Copper / 銅 (Cu)",       color: "#d97706", passMin: 10, passMax: 40, optimalDist: 30, unit: "μm" },
  { id: "chrome", label: "Chrome / クロム (Cr)",   color: "#64748b", passMin: 0.2, passMax: 1, optimalDist: 15, unit: "μm" },
]

const MEASUREMENT_POINTS: MeasurementPoint[] = [
  { id: "P1", label: "P1 – Permukaan Atas",   x: 50, y: 12, specMin: 5, specMax: 20, zone: "Top Face" },
  { id: "P2", label: "P2 – Sisi Kanan",       x: 80, y: 35, specMin: 4, specMax: 18, zone: "Right Side" },
  { id: "P3", label: "P3 – Bagian Tengah",    x: 50, y: 50, specMin: 6, specMax: 22, zone: "Center Body" },
  { id: "P4", label: "P4 – Sisi Kiri",        x: 20, y: 35, specMin: 4, specMax: 18, zone: "Left Side" },
  { id: "P5", label: "P5 – Tepi Bawah",       x: 35, y: 72, specMin: 3, specMax: 15, zone: "Bottom Edge" },
  { id: "P6", label: "P6 – Tepi Kanan Bawah", x: 65, y: 72, specMin: 3, specMax: 15, zone: "Bottom Right" },
]

// ════════════════════════════════════
// MEASUREMENT PREVIEW COMPONENT
// (centered layout, posX/posY work, zoom)
// ════════════════════════════════════
function MeasurementPreview({
  blurPx, plateColor, selectedPoint, posX, posY, zoomLevel, partKind, distance, optimalDist
}: {
  blurPx: number
  plateColor: string
  selectedPoint: MeasurementPoint | null
  posX: number
  posY: number
  zoomLevel: number
  partKind: PartKind
  distance: number
  optimalDist: number
}) {
  const isFocused = blurPx < 1
  // Convert posX/posY (10–90 range, center=50) to pixel offsets from center
  const offX = (posX - 50) * 2.2   // ±88px
  const offY = (posY - 50) * -1.5  // ±60px, inverted (higher posY = moves up)
  // Beam length depends on distance: closer = shorter beam
  const beamH = Math.max(18, Math.min(120, (distance / optimalDist) * 55))
  const beamColor = isFocused ? "#22c55e" : blurPx < 4 ? "#f59e0b" : "#ef4444"

  return (
    <div className="relative w-full h-full flex items-center justify-center bg-slate-950 overflow-hidden rounded-xl">
      {/* Grid background */}
      <div className="absolute inset-0 opacity-10"
        style={{ backgroundImage: "linear-gradient(#334155 1px,transparent 1px),linear-gradient(90deg,#334155 1px,transparent 1px)", backgroundSize: "20px 20px" }} />

      {/* Focus haze overlay */}
      {!isFocused && (
        <div className="absolute inset-0 pointer-events-none"
          style={{ background: `radial-gradient(ellipse at center, transparent 25%, rgba(0,0,0,${Math.min(0.65, blurPx * 0.055)}) 100%)` }} />
      )}

      {/* ── Zoomable layer ── */}
      <motion.div
        className="absolute inset-0 flex items-center justify-center"
        animate={{ scale: zoomLevel }}
        transition={{ type: "spring", stiffness: 260, damping: 22 }}
      >
        {/* Stage platform — slides with part (X only) */}
        <motion.div
          className="absolute w-56 h-3 rounded-xl bg-slate-700 border border-slate-600"
          animate={{ x: offX, y: offY }}
          transition={{ type: "spring", stiffness: 180, damping: 22 }}
          style={{ marginTop: "90px" }}
        />

        {/* Part — moves with posX and posY, centered by default */}
        <motion.div
          className="absolute flex items-center justify-center"
          animate={{ x: offX, y: offY, filter: `blur(${blurPx}px)` }}
          transition={{ type: "spring", stiffness: 180, damping: 22 }}
        >
          <PartSVG3D
            kind={partKind}
            color={plateColor}
            isFocused={isFocused}
            selectedPoint={selectedPoint}
          />
        </motion.div>

        {/* XRF sensor head — FIXED at center-top, never moves */}
        <div className="absolute flex flex-col items-center" style={{ top: "12%" }}>
          {/* Sensor body */}
          <div className={`relative w-14 h-8 rounded-lg border-2 flex items-center justify-center ${isFocused ? "border-green-400 bg-green-900/40" : blurPx < 4 ? "border-yellow-500 bg-yellow-900/30" : "border-red-600 bg-red-950/40"}`}>
            <Scan size={14} className={isFocused ? "text-green-400" : blurPx < 4 ? "text-yellow-400" : "text-red-400"} />
            <motion.div
              className={`absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full ${isFocused ? "bg-green-400" : blurPx < 4 ? "bg-yellow-400" : "bg-red-500"}`}
              animate={{ opacity: [1, 0.3, 1] }}
              transition={{ duration: 0.5, repeat: Infinity }}
            />
          </div>
          {/* Fixed beam pointing downward */}
          <motion.div
            className="w-0.5 rounded-full"
            style={{
              height: `${beamH}px`,
              background: `linear-gradient(to bottom, ${beamColor}, transparent)`,
              boxShadow: isFocused ? `0 0 8px ${beamColor}` : "none"
            }}
            animate={{ opacity: [0.5, 1, 0.5] }}
            transition={{ duration: 0.9, repeat: Infinity }}
          />
          <p className={`text-[8px] font-bold text-center font-mono -mt-1 ${isFocused ? "text-green-400" : blurPx < 4 ? "text-yellow-400" : "text-red-400"}`}>
            {isFocused ? "IN FOCUS" : "BLUR"}
          </p>
        </div>
      </motion.div>

      {/* Focus indicator bar — fixed, outside zoom layer */}
      <div className="absolute top-3 left-3 right-3 flex items-center gap-2 z-10">
        <div className="flex-1 h-1.5 bg-slate-800 rounded-full overflow-hidden">
          <motion.div
            className="h-full rounded-full"
            style={{ width: `${Math.max(0, 100 - blurPx * 12)}%`, backgroundColor: isFocused ? "#22c55e" : blurPx < 5 ? "#f59e0b" : "#ef4444" }}
            transition={{ duration: 0.2 }}
          />
        </div>
        <span className={`text-[9px] font-mono font-bold ${isFocused ? "text-green-400" : blurPx < 5 ? "text-yellow-400" : "text-red-400"}`}>
          {isFocused ? "FOKUS ✓" : `BLUR ${blurPx.toFixed(1)}px`}
        </span>
      </div>

      {/* Zoom badge */}
      <div className="absolute bottom-2 right-3 z-10">
        <span className="text-[9px] font-mono text-slate-600">{zoomLevel.toFixed(1)}×</span>
      </div>

      {/* Fixed crosshair — marks the sensor's fixed measurement target */}
      <div className="absolute inset-0 pointer-events-none flex items-center justify-center z-10">
        <div className="relative flex items-center justify-center">
          {/* Horizontal line */}
          <div className="absolute w-8 h-px" style={{ background: isFocused ? "#22c55e60" : "#94a3b840" }} />
          {/* Vertical line */}
          <div className="absolute h-8 w-px" style={{ background: isFocused ? "#22c55e60" : "#94a3b840" }} />
          {/* Center dot */}
          <motion.div
            className="w-2 h-2 rounded-full"
            style={{ backgroundColor: isFocused ? "#22c55e" : "#94a3b8" }}
            animate={{ scale: isFocused ? [1, 1.5, 1] : 1, opacity: isFocused ? [1, 0.6, 1] : 0.4 }}
            transition={{ duration: 1.2, repeat: Infinity }}
          />
        </div>
      </div>
    </div>
  )
}

// ════════════════════════════════════
// MAIN COMPONENT
// ════════════════════════════════════
export default function ThicknessMeasurement() {
  const [, navigate] = useLocation()

  // Step: "paste" | "setup" | "measure" | "result"
  const [step, setStep] = useState<"paste" | "setup" | "measure" | "result">("paste")

  // Pasted data from plating
  const [pasteRaw, setPasteRaw] = useState("")
  const [platedData, setPlatedData] = useState<PlatedData | null>(null)
  const [parseError, setParseError] = useState("")

  // Setup
  const [platingId, setPlatingId] = useState("nickel")
  const selectedPlating = PLATING_TYPES.find(p => p.id === platingId)!

  // Measurement controls
  const [distance, setDistance] = useState(50) // 0-100mm
  const [posX, setPosX] = useState(50)         // 10–90 horizontal (center=50)
  const [posY, setPosY] = useState(50)         // 10–90 vertical   (center=50)
  const [zoomLevel, setZoomLevel] = useState(1.0) // 0.7 | 1.0 | 1.5 | 2.0 | 3.0
  const [selectedPointId, setSelectedPointId] = useState<string | null>(null)
  const [measurementMode, setMeasurementMode] = useState<"xrf" | "beta" | "eddy">("xrf")
  const [gain, setGain] = useState(50)
  const [filterLevel, setFilterLevel] = useState(3)
  const [integrationTime, setIntegrationTime] = useState(5) // seconds

  // Part shape derived from imported data
  const partKind: PartKind = derivePartKind(platedData?.partType ?? platingId)

  // Measurement state
  const [measuring, setMeasuring] = useState(false)
  const [measureProgress, setMeasureProgress] = useState(0)
  const [results, setResults] = useState<MeasResult[] | null>(null)
  const [measureLog, setMeasureLog] = useState<string[]>(["系統待機中 — System standby"])
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const [copied, setCopied] = useState(false)

  // Computed
  const optimalDist = selectedPlating.optimalDist
  const blurPx = Math.max(0, Math.abs(distance - optimalDist) * 0.45)
  const isFocused = blurPx < 1
  const selectedPoint = MEASUREMENT_POINTS.find(p => p.id === selectedPointId) ?? null

  // Position fine-tune with arrow buttons
  const nudge = (axis: "x" | "y", dir: 1 | -1) => {
    if (axis === "x") setPosX(v => Math.max(10, Math.min(90, v + dir * 2)))
    else setPosY(v => Math.max(10, Math.min(90, v + dir * 2)))
  }

  const addLog = (msg: string) => setMeasureLog(l => [msg, ...l].slice(0, 30))

  // Auto-load from sessionStorage when navigated from ResultPanel
  useEffect(() => {
    try {
      const stored = sessionStorage.getItem("plating_result")
      if (stored) {
        const data = JSON.parse(stored) as Record<string, unknown>
        sessionStorage.removeItem("plating_result")
        if (data.partType || data.material) {
          applyPlatedData(data)
          addLog("✓ Data otomatis dimuat dari halaman hasil produksi")
        }
      }
    } catch { /* ignore */ }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Parse pasted data — supports full report text OR raw JSON
  const parsePaste = () => {
    setParseError("")
    try {
      // Extract JSON block from text (handles case where user pastes entire report)
      let rawStr = pasteRaw.trim()
      const jsonBlock = rawStr.match(/\{[\s\S]*\}/)
      if (jsonBlock) rawStr = jsonBlock[0]

      const data = JSON.parse(rawStr)
      if (!data.partType && !data.material) {
        throw new Error("Format tidak dikenali")
      }
      applyPlatedData(data)
    } catch {
      setParseError("Format data tidak valid. Salin seluruh teks hasil (termasuk bagian JSON di bawah), atau salin hanya blok JSON-nya saja.")
    }
  }

  const applyPlatedData = (data: Record<string, unknown>) => {
    setPlatedData({
      partType: String(data.partType ?? "Unknown Part"),
      material: String(data.material ?? platingId),
      thickness: Number(data.thickness ?? data.actualThickness ?? 10),
      qualityScore: Number(data.qualityScore ?? 80),
      status: String(data.status ?? "Good"),
      voltage: Number(data.voltage ?? 12),
      current: Number(data.current ?? 3),
      time: Number(data.time ?? 600),
      plateColor: String(data.plateColor ?? "#64748b"),
    })
    // Auto-select plating type from material
    const matched = PLATING_TYPES.find(p => p.id === String(data.material ?? "").toLowerCase())
    if (matched) setPlatingId(matched.id)
    setStep("setup")
    addLog("✓ Data berhasil diimpor dari hasil plating")
  }

  const skipPaste = () => {
    setPlatedData({
      partType: "Manual Entry", material: platingId,
      thickness: selectedPlating.passMin + (selectedPlating.passMax - selectedPlating.passMin) * 0.5,
      qualityScore: 80, status: "Good",
      voltage: 12, current: 3, time: 600, plateColor: selectedPlating.color
    })
    setStep("setup")
    addLog("ℹ Input data manual — tanpa data plating")
  }

  const startMeasurement = () => {
    if (!isFocused) {
      addLog("⚠ Tidak bisa mengukur — fokus belum tercapai")
      return
    }
    if (!selectedPointId) {
      addLog("⚠ Pilih titik pengukuran terlebih dahulu")
      return
    }
    setMeasuring(true)
    setMeasureProgress(0)
    addLog(`▶ Memulai pengukuran ${measurementMode.toUpperCase()} di ${selectedPointId}...`)
    addLog(`⚙ Filter: ${filterLevel} | Gain: ${gain} | Waktu: ${integrationTime}s`)

    let prog = 0
    timerRef.current = setInterval(() => {
      prog += 100 / (integrationTime * 10)
      setMeasureProgress(Math.min(100, prog))

      if (prog >= 100) {
        clearInterval(timerRef.current!)
        setMeasuring(false)

        // Generate results based on plating data
        const baseThickness = platedData?.thickness ?? selectedPlating.passMin + 2
        const spread = (selectedPlating.passMax - selectedPlating.passMin) * 0.25

        const pts = MEASUREMENT_POINTS.map(mp => {
          const measured = parseFloat(Math.max(0.01, baseThickness + (Math.random() - 0.5) * spread).toFixed(3))
          const specMin = mp.specMin * (selectedPlating.passMin / 5)
          const specMax = mp.specMax * (selectedPlating.passMax / 20)
          const pass = measured >= specMin && measured <= specMax
          return { point: mp.id, measured, specMin: parseFloat(specMin.toFixed(2)), specMax: parseFloat(specMax.toFixed(2)), pass, deviation: parseFloat((measured - (specMin + specMax) / 2).toFixed(3)) }
        })

        setResults(pts)
        setStep("result")
        addLog("✅ Pengukuran selesai — data tersedia")
        addLog(`📊 ${pts.filter(p => p.pass).length}/${pts.length} titik dalam spesifikasi`)
      }
    }, 100)
  }

  const copyResults = () => {
    if (!results) return
    const avg = results.reduce((s, r) => s + r.measured, 0) / results.length
    const passCount = results.filter(r => r.pass).length
    const text = [
      "=== DATA PENGUKURAN KETEBALAN ===",
      `Tanggal  : ${new Date().toLocaleString("id-ID")}`,
      `Part     : ${platedData?.partType ?? "—"}`,
      `Material : ${selectedPlating.label}`,
      `Metode   : ${measurementMode.toUpperCase()}`,
      `Gain     : ${gain}  | Filter: ${filterLevel} | Waktu: ${integrationTime}s`,
      "",
      "--- HASIL PER TITIK ---",
      ...results.map(r => `${r.point}: ${r.measured.toFixed(3)} μm  [Spec: ${r.specMin}–${r.specMax}]  ${r.pass ? "PASS ✓" : "FAIL ✗"}`),
      "",
      `Rata-rata   : ${avg.toFixed(3)} μm`,
      `Titik PASS  : ${passCount}/${results.length}`,
      `Status Akhir: ${passCount === results.length ? "LULUS" : passCount >= results.length * 0.8 ? "PERHATIAN" : "GAGAL"}`,
      "",
      "--- DATA SUMBER PLATING ---",
      `Tebal target: ${platedData?.thickness ?? "—"} μm`,
      `Tegangan    : ${platedData?.voltage ?? "—"} V`,
      `Arus        : ${platedData?.current ?? "—"} A`,
      `Waktu proses: ${platedData?.time ?? "—"} s`,
      `Skor kualitas: ${platedData?.qualityScore ?? "—"}/100`,
    ].join("\n")

    navigator.clipboard.writeText(text).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }).catch(() => {
      const el = document.createElement("textarea")
      el.value = text; document.body.appendChild(el); el.select(); document.execCommand("copy"); document.body.removeChild(el)
      setCopied(true); setTimeout(() => setCopied(false), 2000)
    })
  }

  const reset = () => {
    setStep("paste"); setPasteRaw(""); setPlatedData(null); setParseError("")
    setResults(null); setMeasureLog(["系統待機中 — System standby"]); setMeasuring(false)
    setMeasureProgress(0); setSelectedPointId(null); setDistance(50)
    setPosX(50); setPosY(50); setZoomLevel(1.0)
    if (timerRef.current) clearInterval(timerRef.current)
  }

  // ════════════════════════════════════
  // STEP 1: PASTE DATA
  // ════════════════════════════════════
  if (step === "paste") {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
        <motion.div className="max-w-lg w-full space-y-5" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <div className="text-center">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-violet-400/10 border border-violet-400/30 mb-4">
              <Ruler size={12} className="text-violet-400" />
              <span className="text-violet-400 text-xs font-mono tracking-widest">THICKNESS MEASUREMENT SIM</span>
            </div>
            <h1 className="text-2xl font-bold text-white mb-1">Mesin Pengukur Ketebalan</h1>
            <p className="text-slate-400 text-sm">Simulasi Pengukuran XRF / Beta / Eddy Current</p>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-6 h-6 rounded-full bg-violet-600 flex items-center justify-center text-white text-xs font-bold">1</div>
              <p className="text-slate-300 font-semibold text-sm">Impor Data Hasil Plating</p>
            </div>
            <p className="text-slate-500 text-xs">
              Salin data JSON dari halaman Hasil Produksi (klik tombol "Copy Data"), lalu tempel di sini.
              Data ini akan digunakan sebagai referensi pengukuran.
            </p>
            <textarea
              value={pasteRaw}
              onChange={e => setPasteRaw(e.target.value)}
              placeholder={'Tempel data JSON di sini...\nContoh:\n{"partType":"Hex Nut","material":"nickel","thickness":12.5,...}'}
              rows={6}
              className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2.5 text-xs font-mono text-green-300 focus:outline-none focus:border-violet-500 resize-none"
            />
            {parseError && (
              <div className="flex items-center gap-2 p-2.5 bg-red-950/40 border border-red-900 rounded-xl">
                <AlertTriangle size={12} className="text-red-400 shrink-0" />
                <p className="text-red-400 text-xs">{parseError}</p>
              </div>
            )}
            <div className="flex gap-2">
              <button onClick={parsePaste} disabled={!pasteRaw.trim()}
                className="flex-1 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-bold text-sm disabled:opacity-40 flex items-center justify-center gap-2">
                <ChevronRight size={15} /> Impor & Lanjut
              </button>
              <button onClick={skipPaste}
                className="px-4 py-2.5 rounded-xl border border-slate-700 text-slate-400 hover:bg-slate-800 text-sm">
                Skip
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    )
  }

  // ════════════════════════════════════
  // STEP 2: SETUP
  // ════════════════════════════════════
  if (step === "setup") {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
        <motion.div className="max-w-lg w-full space-y-5" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <div className="text-center">
            <h2 className="text-2xl font-bold text-white mb-1">Pengaturan Pengukuran</h2>
            <p className="text-slate-400 text-sm">Tentukan jenis plating dan metode pengukuran</p>
          </div>

          {/* Data imported info */}
          {platedData && platedData.partType !== "Manual Entry" && (
            <div className="bg-slate-900 border border-green-900/50 rounded-xl p-3 flex items-start gap-3">
              <CheckCircle2 size={14} className="text-green-400 mt-0.5 shrink-0" />
              <div>
                <p className="text-green-400 text-xs font-bold">Data Plating Terimpor</p>
                <p className="text-slate-400 text-[10px] mt-0.5">{platedData.partType} · Tebal: {platedData.thickness} μm · QC: {platedData.qualityScore}/100</p>
              </div>
            </div>
          )}

          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-6 h-6 rounded-full bg-violet-600 flex items-center justify-center text-white text-xs font-bold">2</div>
              <p className="text-slate-300 font-semibold text-sm">Pilih Jenis Plating</p>
            </div>
            <div className="grid grid-cols-1 gap-2">
              {PLATING_TYPES.map(pt => (
                <button key={pt.id} onClick={() => setPlatingId(pt.id)}
                  className={`flex items-center gap-3 p-3 rounded-xl border-2 text-left transition-all ${platingId === pt.id ? "border-violet-500 bg-violet-500/10" : "border-slate-700 hover:border-slate-500"}`}>
                  <div className="w-4 h-4 rounded-full shrink-0" style={{ backgroundColor: pt.color }} />
                  <div className="flex-1">
                    <p className="text-slate-200 text-sm font-medium">{pt.label}</p>
                    <p className="text-slate-500 text-[10px]">Spek: {pt.passMin}–{pt.passMax} μm · Jarak optimal: {pt.optimalDist}mm</p>
                  </div>
                  {platingId === pt.id && <CheckCircle2 size={14} className="text-violet-400" />}
                </button>
              ))}
            </div>

            <div className="border-t border-slate-800 pt-4">
              <p className="text-[9px] font-mono text-slate-500 uppercase tracking-wider mb-3">Metode Pengukuran</p>
              <div className="grid grid-cols-3 gap-2">
                {(["xrf", "beta", "eddy"] as const).map(m => (
                  <button key={m} onClick={() => setMeasurementMode(m)}
                    className={`py-2 rounded-xl border text-xs font-bold uppercase transition-all ${measurementMode === m ? "border-violet-500 bg-violet-500/20 text-violet-300" : "border-slate-700 text-slate-500 hover:border-slate-500"}`}>
                    {m === "xrf" ? "XRF" : m === "beta" ? "β-ray" : "Eddy"}
                  </button>
                ))}
              </div>
              <p className="text-[10px] text-slate-600 mt-2">
                {measurementMode === "xrf" ? "X-Ray Fluorescence — cocok untuk Ni, Au, Cu" :
                  measurementMode === "beta" ? "Beta-ray — cocok untuk Zn, Sn, lapisan tebal" :
                  "Eddy Current — non-destruktif untuk lapisan non-konduktif"}
              </p>
            </div>

            <button onClick={() => setStep("measure")}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-violet-600 to-purple-700 text-white font-bold text-sm hover:opacity-90 flex items-center justify-center gap-2">
              <Crosshair size={15} /> Mulai Pengukuran
            </button>
          </div>
        </motion.div>
      </div>
    )
  }

  // ════════════════════════════════════
  // STEP 3: MEASUREMENT STATION
  // ════════════════════════════════════
  if (step === "measure") {
    const distanceToOptimal = Math.abs(distance - optimalDist)
    const focusPct = Math.max(0, 100 - distanceToOptimal * 5)

    return (
      <div className="min-h-screen bg-slate-950 text-white flex flex-col">
        {/* Header */}
        <div className="bg-slate-900 border-b border-slate-800 px-4 py-2.5 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <motion.div className="w-2 h-2 rounded-full bg-violet-400"
              animate={{ opacity: [1, .3, 1] }} transition={{ duration: 2, repeat: Infinity }} />
            <span className="font-mono font-bold text-violet-400 tracking-widest text-sm">
              THICKNESS GAUGE — {measurementMode.toUpperCase()}
            </span>
          </div>
          <div className="flex items-center gap-2 text-xs font-mono">
            <span className={`px-2 py-0.5 rounded font-bold ${isFocused ? "bg-green-900/60 text-green-400" : "bg-red-900/60 text-red-400"}`}>
              {isFocused ? "IN FOCUS" : "OUT OF FOCUS"}
            </span>
            <span className="text-slate-500">|</span>
            <span className="text-slate-400">{selectedPlating.label}</span>
          </div>
        </div>

        <div className="flex-1 flex min-h-0 overflow-hidden">
          {/* LEFT: Control Panels */}
          <div className="w-64 shrink-0 flex flex-col gap-3 p-3 overflow-y-auto bg-slate-950 border-r border-slate-800">

            {/* Position Control */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-3">
              <p className="text-[9px] font-mono text-slate-500 uppercase tracking-wider mb-3 flex items-center gap-1">
                <MousePointer size={9} /> Posisi Spesimen
              </p>
              {/* D-pad — ArrowUp decreases Y (moves visually UP), ArrowDown increases Y */}
              <div className="grid grid-cols-3 gap-1.5 w-28 mx-auto mb-3">
                <div />
                <button onClick={() => nudge("y", 1)}
                  className="p-2.5 rounded-lg bg-slate-800 hover:bg-violet-700 active:bg-violet-600 flex items-center justify-center transition-colors">
                  <ArrowUp size={13} className="text-slate-200" />
                </button>
                <div />
                <button onClick={() => nudge("x", -1)}
                  className="p-2.5 rounded-lg bg-slate-800 hover:bg-violet-700 active:bg-violet-600 flex items-center justify-center transition-colors">
                  <ArrowLeft size={13} className="text-slate-200" />
                </button>
                <button onClick={() => { setPosX(50); setPosY(50) }}
                  className="p-2.5 rounded-lg bg-slate-700 flex items-center justify-center">
                  <Crosshair size={12} className="text-violet-400" />
                </button>
                <button onClick={() => nudge("x", 1)}
                  className="p-2.5 rounded-lg bg-slate-800 hover:bg-violet-700 active:bg-violet-600 flex items-center justify-center transition-colors">
                  <ArrowRight size={13} className="text-slate-200" />
                </button>
                <div />
                <button onClick={() => nudge("y", -1)}
                  className="p-2.5 rounded-lg bg-slate-800 hover:bg-violet-700 active:bg-violet-600 flex items-center justify-center transition-colors">
                  <ArrowDown size={13} className="text-slate-200" />
                </button>
                <div />
              </div>
              <div className="flex justify-between text-[9px] text-slate-500 font-mono">
                <span>X: {posX.toFixed(0)}</span>
                <span className="text-violet-400 text-[8px]">↑↓←→ aktif</span>
                <span>Y: {posY.toFixed(0)}</span>
              </div>
            </div>

            {/* Zoom Control */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-3">
              <p className="text-[9px] font-mono text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1">
                <ZoomIn size={9} /> Zoom Kamera
              </p>
              <div className="flex items-center gap-1.5">
                <button onClick={() => setZoomLevel(z => Math.max(0.7, parseFloat((z - 0.25).toFixed(2))))}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 transition-colors">
                  <Minus size={11} className="text-slate-300" />
                </button>
                <div className="flex-1 flex gap-1">
                  {[0.7, 1.0, 1.5, 2.0, 3.0].map(z => (
                    <button key={z} onClick={() => setZoomLevel(z)}
                      className={`flex-1 py-1 rounded text-[8px] font-mono font-bold transition-all ${zoomLevel === z ? "bg-violet-600 text-white" : "bg-slate-800 text-slate-500 hover:bg-slate-700"}`}>
                      {z === 0.7 ? "0.7" : z === 1 ? "1×" : `${z}×`}
                    </button>
                  ))}
                </div>
                <button onClick={() => setZoomLevel(z => Math.min(3.0, parseFloat((z + 0.25).toFixed(2))))}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 transition-colors">
                  <Plus size={11} className="text-slate-300" />
                </button>
              </div>
            </div>

            {/* Distance / Focus Control */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-3">
              <p className="text-[9px] font-mono text-slate-500 uppercase tracking-wider mb-3 flex items-center gap-1">
                <Gauge size={9} /> Jarak Pengukuran
              </p>
              <div className="text-center mb-3">
                <span className={`text-3xl font-black ${isFocused ? "text-green-400" : blurPx < 4 ? "text-yellow-400" : "text-red-400"}`}>
                  {distance.toFixed(1)}
                </span>
                <span className="text-slate-400 text-sm ml-1">mm</span>
              </div>
              <div className="flex items-center gap-2 mb-1">
                <ZoomOut size={10} className="text-slate-500 shrink-0" />
                <input type="range" min={5} max={80} step={0.5} value={distance}
                  onChange={e => setDistance(parseFloat(e.target.value))}
                  className="flex-1 h-2 accent-violet-500" />
                <ZoomIn size={10} className="text-slate-500 shrink-0" />
              </div>
              <div className="flex justify-between text-[9px] text-slate-500 mt-1 font-mono">
                <span>5mm</span>
                <span className="text-violet-400">Optimal: {optimalDist}mm</span>
                <span>80mm</span>
              </div>

              {/* Focus quality bar */}
              <div className="mt-3">
                <div className="flex justify-between text-[9px] mb-1">
                  <span className="text-slate-500">Kualitas Fokus</span>
                  <span className={`font-bold ${isFocused ? "text-green-400" : "text-yellow-400"}`}>{focusPct.toFixed(0)}%</span>
                </div>
                <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                  <motion.div className="h-full rounded-full"
                    style={{ width: `${focusPct}%`, backgroundColor: isFocused ? "#22c55e" : focusPct > 60 ? "#f59e0b" : "#ef4444" }}
                    transition={{ duration: 0.2 }} />
                </div>
                {!isFocused && (
                  <p className="text-[9px] text-yellow-400 mt-1 flex items-center gap-1">
                    <AlertTriangle size={8} />
                    {distance < optimalDist ? "Terlalu dekat — jauhkan sensor" : "Terlalu jauh — dekatkan sensor"}
                  </p>
                )}
                {isFocused && (
                  <p className="text-[9px] text-green-400 mt-1 flex items-center gap-1">
                    <CheckCircle2 size={8} /> Fokus sempurna — siap ukur!
                  </p>
                )}
              </div>
            </div>

            {/* Measurement Parameters */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 space-y-3">
              <p className="text-[9px] font-mono text-slate-500 uppercase tracking-wider flex items-center gap-1">
                <Settings2 size={9} /> Parameter Alat
              </p>
              <div>
                <div className="flex justify-between text-[9px] mb-1">
                  <span className="text-slate-400">Gain</span>
                  <span className="text-violet-400 font-mono">{gain}</span>
                </div>
                <input type="range" min={10} max={100} value={gain} onChange={e => setGain(+e.target.value)}
                  className="w-full h-1.5 accent-violet-500" />
              </div>
              <div>
                <div className="flex justify-between text-[9px] mb-1">
                  <span className="text-slate-400">Filter Level</span>
                  <span className="text-violet-400 font-mono">{filterLevel}</span>
                </div>
                <input type="range" min={1} max={9} value={filterLevel} onChange={e => setFilterLevel(+e.target.value)}
                  className="w-full h-1.5 accent-violet-500" />
              </div>
              <div>
                <div className="flex justify-between text-[9px] mb-1">
                  <span className="text-slate-400">Waktu Integrasi</span>
                  <span className="text-violet-400 font-mono">{integrationTime}s</span>
                </div>
                <input type="range" min={1} max={15} value={integrationTime} onChange={e => setIntegrationTime(+e.target.value)}
                  className="w-full h-1.5 accent-violet-500" />
              </div>
            </div>

            {/* Measurement Point Selector */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-3">
              <p className="text-[9px] font-mono text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1">
                <Target size={9} /> Titik Pengukuran
              </p>
              <div className="space-y-1.5">
                {MEASUREMENT_POINTS.map(mp => (
                  <button key={mp.id} onClick={() => setSelectedPointId(mp.id === selectedPointId ? null : mp.id)}
                    className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-left transition-all ${selectedPointId === mp.id ? "bg-violet-600/30 border border-violet-600" : "bg-slate-800 border border-transparent hover:border-slate-600"}`}>
                    <span className="text-[9px] font-bold text-violet-400 w-5 shrink-0">{mp.id}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-[9px] text-slate-300 truncate">{mp.zone}</p>
                      <p className="text-[8px] text-slate-500">{mp.specMin}–{mp.specMax}μm</p>
                    </div>
                    {selectedPointId === mp.id && <CheckCircle2 size={10} className="text-violet-400 shrink-0" />}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* CENTER: Measurement Chamber */}
          <div className="flex-1 flex flex-col p-3 gap-3 min-w-0">
            {/* Preview window */}
            <div className="flex-1 rounded-2xl border-2 overflow-hidden min-h-0 relative"
              style={{ borderColor: isFocused ? "#22c55e" : "#475569", boxShadow: isFocused ? "0 0 24px 4px #22c55e30" : "none" }}>
              <MeasurementPreview
                blurPx={blurPx}
                plateColor={platedData?.plateColor ?? selectedPlating.color}
                selectedPoint={selectedPoint}
                posX={posX}
                posY={posY}
                zoomLevel={zoomLevel}
                partKind={partKind}
                distance={distance}
                optimalDist={optimalDist}
              />
            </div>

            {/* Measurement progress */}
            {measuring && (
              <div className="bg-slate-900 border border-violet-900 rounded-xl px-4 py-3">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-[10px] font-mono text-violet-400 uppercase">Mengukur {measurementMode.toUpperCase()}...</p>
                  <span className="text-[10px] font-mono text-violet-300">{measureProgress.toFixed(0)}%</span>
                </div>
                <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                  <motion.div className="h-full rounded-full bg-gradient-to-r from-violet-600 to-purple-500"
                    style={{ width: `${measureProgress}%` }} transition={{ duration: 0.1 }} />
                </div>
              </div>
            )}

            {/* Measure button */}
            <button onClick={startMeasurement}
              disabled={measuring || !isFocused || !selectedPointId}
              className={`py-3 rounded-xl text-white font-bold text-sm flex items-center justify-center gap-2 transition-all ${
                !isFocused ? "bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700" :
                !selectedPointId ? "bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700" :
                measuring ? "bg-violet-800 cursor-not-allowed" :
                "bg-gradient-to-r from-violet-600 to-purple-700 hover:opacity-90"
              }`}>
              {measuring ? (
                <><motion.div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full"
                  animate={{ rotate: 360 }} transition={{ duration: 0.8, repeat: Infinity, ease: "linear" }} />
                  Mengukur...</>
              ) : !isFocused ? (
                <><AlertTriangle size={15} /> Fokuskan sensor terlebih dahulu</>
              ) : !selectedPointId ? (
                <><Target size={15} /> Pilih titik pengukuran</>
              ) : (
                <><Play size={15} /> Mulai Pengukuran ({integrationTime}s)</>
              )}
            </button>
          </div>

          {/* RIGHT: Log + Info */}
          <div className="w-56 shrink-0 flex flex-col gap-3 p-3 overflow-y-auto bg-slate-950 border-l border-slate-800">
            {/* Spec reference */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-3">
              <p className="text-[9px] font-mono text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1">
                <Info size={9} /> Spesifikasi
              </p>
              <div className="space-y-1.5">
                {[
                  { label: "Jenis", val: selectedPlating.id.toUpperCase() },
                  { label: "Metode", val: measurementMode.toUpperCase() },
                  { label: "Spek Min", val: `${selectedPlating.passMin} μm` },
                  { label: "Spek Max", val: `${selectedPlating.passMax} μm` },
                  { label: "Jarak", val: `${optimalDist}mm ±2` },
                  { label: "Gain", val: `${gain}` },
                  { label: "Filter", val: `${filterLevel}` },
                ].map(r => (
                  <div key={r.label} className="flex justify-between text-[9px]">
                    <span className="text-slate-500">{r.label}</span>
                    <span className="text-slate-200 font-mono font-bold">{r.val}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Data from plating */}
            {platedData && (
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-3">
                <p className="text-[9px] font-mono text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1">
                  <Layers size={9} /> Data Plating
                </p>
                <div className="space-y-1">
                  {[
                    { label: "Part", val: platedData.partType.split("/")[0].trim() },
                    { label: "Tebal", val: `${platedData.thickness} μm` },
                    { label: "Skor", val: `${platedData.qualityScore}/100` },
                    { label: "Status", val: platedData.status },
                  ].map(r => (
                    <div key={r.label} className="flex justify-between text-[9px]">
                      <span className="text-slate-500">{r.label}</span>
                      <span className="text-slate-200 font-mono">{r.val}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* System log */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 flex-1 flex flex-col min-h-0">
              <p className="text-[9px] font-mono text-slate-500 uppercase tracking-wider mb-2 shrink-0">Log Sistem</p>
              <div className="flex-1 overflow-y-auto space-y-1 min-h-0">
                {measureLog.map((m, i) => (
                  <p key={i} className={`text-[9px] font-mono ${m.startsWith("✅") ? "text-green-400" : m.startsWith("⚠") ? "text-yellow-400" : m.startsWith("▶") || m.startsWith("⚙") ? "text-violet-400" : "text-slate-500"}`}>{m}</p>
                ))}
              </div>
            </div>

            <button onClick={reset}
              className="w-full py-2 rounded-xl border border-slate-700 text-slate-400 text-xs hover:bg-slate-800 flex items-center justify-center gap-1">
              <RotateCcw size={11} /> Reset
            </button>
          </div>
        </div>
      </div>
    )
  }

  // ════════════════════════════════════
  // STEP 4: RESULTS
  // ════════════════════════════════════
  const avg = results ? results.reduce((s, r) => s + r.measured, 0) / results.length : 0
  const passCount = results ? results.filter(r => r.pass).length : 0
  const overallPass = results ? passCount === results.length : false
  const overallCaution = results ? passCount >= results.length * 0.8 : false

  const finalStatus = overallPass ? "LULUS" : overallCaution ? "PERHATIAN" : "GAGAL"
  const finalColor = overallPass ? "text-green-400" : overallCaution ? "text-yellow-400" : "text-red-400"
  const finalBg = overallPass ? "bg-green-900/30 border-green-700" : overallCaution ? "bg-yellow-900/30 border-yellow-700" : "bg-red-900/30 border-red-700"

  return (
    <div className="min-h-screen bg-slate-950 p-4 flex items-start justify-center">
      <motion.div className="max-w-2xl w-full space-y-4 py-6" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <div className="text-center">
          <p className="text-slate-500 text-xs font-mono uppercase tracking-wider mb-1">Hasil Pengukuran Ketebalan</p>
          <h2 className="text-2xl font-bold text-white">Laporan Pengukuran</h2>
        </div>

        {/* Overall result */}
        <div className={`border rounded-2xl p-5 ${finalBg}`}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-sm">Status Keseluruhan</p>
              <p className={`text-4xl font-black mt-1 ${finalColor}`}>{finalStatus}</p>
            </div>
            <div className="text-right">
              <p className="text-slate-400 text-sm">Titik Pass</p>
              <p className={`text-4xl font-black mt-1 ${finalColor}`}>{passCount}/{results?.length}</p>
            </div>
            <div className="text-right">
              <p className="text-slate-400 text-sm">Rata-rata</p>
              <p className="text-4xl font-black text-white mt-1">{avg.toFixed(3)}</p>
              <p className="text-slate-500 text-xs">μm</p>
            </div>
          </div>
        </div>

        {/* Results table */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-800">
            <p className="text-[10px] font-mono text-slate-500 uppercase tracking-wider">Hasil Per Titik Pengukuran</p>
          </div>
          <div className="divide-y divide-slate-800">
            {results?.map(r => (
              <div key={r.point} className={`flex items-center gap-3 px-4 py-3 ${r.pass ? "" : "bg-red-950/20"}`}>
                <span className="text-sm font-bold text-violet-400 w-8 shrink-0">{r.point}</span>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-white font-mono font-bold">{r.measured.toFixed(3)} μm</span>
                    <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${r.pass ? "bg-green-900/60 text-green-400" : "bg-red-900/60 text-red-400"}`}>
                      {r.pass ? "PASS" : "FAIL"}
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-500">Spek: {r.specMin}–{r.specMax} μm · Deviasi: {r.deviation > 0 ? "+" : ""}{r.deviation.toFixed(3)} μm</p>
                </div>
                <div className="w-20 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                  <div className="h-full rounded-full"
                    style={{
                      width: `${Math.min(100, (r.measured / r.specMax) * 100)}%`,
                      backgroundColor: r.pass ? "#22c55e" : "#ef4444"
                    }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Reference data from plating */}
        {platedData && (
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
            <p className="text-[10px] font-mono text-slate-500 uppercase tracking-wider mb-3">Data Referensi Plating</p>
            <div className="grid grid-cols-2 gap-2">
              {[
                { label: "Part", val: platedData.partType },
                { label: "Material", val: selectedPlating.label.split("/")[0].trim() },
                { label: "Tebal Target (Plating)", val: `${platedData.thickness} μm` },
                { label: "Tebal Terukur (Rata-rata)", val: `${avg.toFixed(3)} μm` },
                { label: "Skor Kualitas Plating", val: `${platedData.qualityScore}/100` },
                { label: "Status Plating", val: platedData.status },
                { label: "Tegangan Plating", val: `${platedData.voltage} V` },
                { label: "Arus Plating", val: `${platedData.current} A` },
              ].map(r => (
                <div key={r.label} className="flex justify-between text-[10px] px-2 py-1.5 bg-slate-800/60 rounded-lg">
                  <span className="text-slate-400">{r.label}</span>
                  <span className="text-slate-200 font-mono font-bold">{r.val}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Action buttons */}
        <div className="flex gap-3">
          <button onClick={copyResults}
            className={`flex-1 py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all ${copied ? "bg-green-600 text-white" : "bg-violet-600 hover:bg-violet-500 text-white"}`}>
            {copied ? <><CheckCircle2 size={15} /> Tersalin!</> : <><Copy size={15} /> Copy Data Pengukuran</>}
          </button>
          <button onClick={reset}
            className="px-5 py-3 rounded-xl border border-slate-700 text-slate-400 hover:bg-slate-800 text-sm flex items-center gap-2">
            <RotateCcw size={14} /> Ukur Ulang
          </button>
          <button onClick={() => navigate("/produksi")}
            className="px-5 py-3 rounded-xl border border-slate-700 text-slate-400 hover:bg-slate-800 text-sm">
            ← Produksi
          </button>
        </div>
      </motion.div>
    </div>
  )
}
