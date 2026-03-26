import { useState, useRef, useEffect, useCallback } from "react"
import { motion, AnimatePresence } from "framer-motion"
import {
  Ruler, Target, ZoomIn, ZoomOut, Crosshair, Play, RotateCcw,
  Copy, CheckCircle2, AlertTriangle, X, Info, Settings2,
  Layers, Gauge, MousePointer, FlaskConical, ChevronRight,
  ArrowUp, ArrowDown, ArrowLeft, ArrowRight, Scan
} from "lucide-react"
import { useLocation } from "wouter"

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
// BLUR PREVIEW COMPONENT
// ════════════════════════════════════
function MeasurementPreview({
  blurPx, plateColor, selectedPoint, platingType, posX, posY
}: {
  blurPx: number
  plateColor: string
  selectedPoint: MeasurementPoint | null
  platingType: typeof PLATING_TYPES[0]
  posX: number
  posY: number
}) {
  const isFocused = blurPx < 1

  return (
    <div className="relative w-full h-full flex items-center justify-center bg-slate-950 overflow-hidden rounded-xl">
      {/* Grid background */}
      <div className="absolute inset-0 opacity-10"
        style={{ backgroundImage: "linear-gradient(#334155 1px,transparent 1px),linear-gradient(90deg,#334155 1px,transparent 1px)", backgroundSize: "20px 20px" }} />

      {/* Stage platform */}
      <motion.div className="absolute bottom-6 left-1/2 -translate-x-1/2 w-48 h-4 rounded-lg bg-slate-700 border border-slate-600"
        style={{ transform: `translateX(calc(-50% + ${(posX - 50) * 0.6}px))` }} />

      {/* The part being measured */}
      <motion.div
        className="absolute"
        style={{ filter: `blur(${blurPx}px)`, bottom: "28px", left: `calc(50% + ${(posX - 50) * 0.6}px)`, transform: "translateX(-50%)" }}
        animate={{ y: [0, -3, 0] }}
        transition={{ duration: 2, repeat: Infinity }}
      >
        {/* Part shape */}
        <div className="relative w-28 h-20 rounded-lg shadow-2xl overflow-hidden"
          style={{ backgroundColor: plateColor + "cc", border: `2px solid ${plateColor}` }}>
          {/* Shimmer effect */}
          {isFocused && (
            <motion.div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent"
              animate={{ x: ["-100%", "200%"] }}
              transition={{ duration: 2, repeat: Infinity, ease: "linear" }} />
          )}
          {/* Measurement point indicator on part */}
          {selectedPoint && isFocused && (
            <motion.div
              className="absolute w-4 h-4 rounded-full border-2 border-yellow-400 bg-yellow-400/30"
              style={{ left: `${selectedPoint.x - 8}%`, top: `${selectedPoint.y - 10}%` }}
              animate={{ scale: [1, 1.3, 1], opacity: [1, 0.6, 1] }}
              transition={{ duration: 1, repeat: Infinity }}
            />
          )}
          {/* Metal texture */}
          <div className="absolute inset-0 opacity-20"
            style={{ backgroundImage: "repeating-linear-gradient(45deg,transparent,transparent 4px,rgba(255,255,255,0.2) 4px,rgba(255,255,255,0.2) 5px)" }} />
        </div>
        {/* Reflection */}
        <div className="w-28 h-4 rounded-b-lg opacity-30 mt-0.5"
          style={{ background: `linear-gradient(to bottom, ${plateColor}50, transparent)` }} />
      </motion.div>

      {/* XRF Sensor head */}
      <motion.div
        className="absolute"
        style={{ bottom: `${Math.max(48, 48 + (posY - 50) * 0.4)}px`, left: `calc(50% + ${(posX - 50) * 0.6}px)`, transform: "translateX(-50%)" }}
      >
        {/* Sensor beam */}
        <motion.div
          className="absolute left-1/2 -translate-x-1/2 w-0.5 rounded-full origin-top"
          style={{
            background: `linear-gradient(to bottom, ${isFocused ? "#22c55e" : "#ef4444"}, transparent)`,
            height: `${Math.max(10, 120 - posY)}px`,
            top: "100%",
            opacity: isFocused ? 1 : 0.4,
            boxShadow: isFocused ? `0 0 8px #22c55e` : `0 0 4px #ef4444`
          }}
          animate={{ opacity: [0.6, 1, 0.6] }}
          transition={{ duration: 0.8, repeat: Infinity }}
        />
        {/* Sensor body */}
        <div className={`relative w-14 h-8 rounded-lg border-2 flex items-center justify-center ${isFocused ? "border-green-400 bg-green-900/40" : "border-red-600 bg-red-950/40"}`}>
          <Scan size={14} className={isFocused ? "text-green-400" : "text-red-400"} />
          <motion.div
            className={`absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full ${isFocused ? "bg-green-400" : "bg-red-500"}`}
            animate={{ opacity: [1, 0.3, 1] }}
            transition={{ duration: 0.5, repeat: Infinity }}
          />
        </div>
        <p className={`text-[8px] font-bold text-center mt-0.5 font-mono ${isFocused ? "text-green-400" : "text-red-400"}`}>
          {isFocused ? "FOCUSED" : "BLUR"}
        </p>
      </motion.div>

      {/* Focus quality overlay */}
      {!isFocused && (
        <div className="absolute inset-0 pointer-events-none"
          style={{ background: `radial-gradient(ellipse at center, transparent 30%, rgba(0,0,0,${Math.min(0.6, blurPx * 0.05)}) 100%)` }} />
      )}

      {/* Focus indicator top bar */}
      <div className="absolute top-3 left-3 right-3 flex items-center gap-2">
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
  const [posX, setPosX] = useState(50)         // 0-100% horizontal position
  const [posY, setPosY] = useState(50)         // 0-100% vertical position
  const [selectedPointId, setSelectedPointId] = useState<string | null>(null)
  const [measurementMode, setMeasurementMode] = useState<"xrf" | "beta" | "eddy">("xrf")
  const [gain, setGain] = useState(50)
  const [filterLevel, setFilterLevel] = useState(3)
  const [integrationTime, setIntegrationTime] = useState(5) // seconds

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
    setPosX(50); setPosY(50)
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
              {/* D-pad */}
              <div className="grid grid-cols-3 gap-1 w-24 mx-auto mb-3">
                <div /><button onClick={() => nudge("y", -1)} className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 flex items-center justify-center"><ArrowUp size={12} /></button><div />
                <button onClick={() => nudge("x", -1)} className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 flex items-center justify-center"><ArrowLeft size={12} /></button>
                <div className="p-2 rounded-lg bg-slate-700 flex items-center justify-center"><Crosshair size={12} className="text-violet-400" /></div>
                <button onClick={() => nudge("x", 1)} className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 flex items-center justify-center"><ArrowRight size={12} /></button>
                <div /><button onClick={() => nudge("y", 1)} className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 flex items-center justify-center"><ArrowDown size={12} /></button><div />
              </div>
              <div className="flex justify-between text-[9px] text-slate-500 font-mono">
                <span>X: {posX.toFixed(0)}</span><span>Y: {posY.toFixed(0)}</span>
              </div>
              <button onClick={() => { setPosX(50); setPosY(50) }} className="w-full mt-2 py-1 rounded-lg bg-slate-800 text-slate-400 text-[10px] hover:bg-slate-700">
                Reset Posisi
              </button>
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
            <div className="flex-1 rounded-2xl border-2 overflow-hidden min-h-0"
              style={{ borderColor: isFocused ? "#22c55e" : "#475569", boxShadow: isFocused ? "0 0 24px 4px #22c55e30" : "none" }}>
              <MeasurementPreview
                blurPx={blurPx}
                plateColor={platedData?.plateColor ?? selectedPlating.color}
                selectedPoint={selectedPoint}
                platingType={selectedPlating}
                posX={posX}
                posY={posY}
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
