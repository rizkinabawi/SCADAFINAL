import { useState, useEffect, useRef, useCallback } from "react"
import { motion, AnimatePresence } from "framer-motion"
import {
  Power, Thermometer, Zap, Droplets, AlertTriangle, Play, Square,
  RotateCcw, Activity, CheckCircle2, Clock, ChevronDown, X,
  Gauge, FlaskConical, Award, Sparkles, Settings
} from "lucide-react"

// ═══════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════
type StationStatus = "idle" | "running" | "completed" | "error" | "cleaning"
type PlateColor    = "gold" | "chrome" | "black" | "custom"
type Quality       = "Excellent" | "Good" | "Poor" | "Failed"

interface StationState {
  power: boolean; heater: boolean; filter: boolean
  temp: number; targetTemp: number
  voltage: number; current: number
  timeLeft: number; totalTime: number
  timerRunning: boolean; status: StationStatus
  filterDirty: number; cleaningProgress: number
  pH: number; usedTime: number  // seconds actually processed
}

interface Station {
  id: string; jp: string; romaji: string; en: string
  color: string; liquidColor: string; liquidDirty: string
  hasElectric: boolean; hasFilter: boolean; hasDialog: boolean
  defaultTemp: number; defaultTime: number
  defaultVoltage: number; defaultCurrent: number
  safeTemp: [number, number]; safeVoltage: [number, number]
  optimalCurrent: [number, number]
  basePH: number
}

interface PlatingResult {
  thickness: number; qualityScore: number; status: Quality
  details: string[]; voltage: number; current: number; time: number
}

// ═══════════════════════════════════════════════════════════
// STATION CONFIG  (correct order per spec)
// ═══════════════════════════════════════════════════════════
const STATIONS: Station[] = [
  {
    id: "dasshi", jp: "脱脂", romaji: "Dasshi", en: "Degreasing",
    color: "#8b5cf6", liquidColor: "#7c3aed50", liquidDirty: "#78350f60",
    hasElectric: false, hasFilter: true,  hasDialog: false,
    defaultTemp: 70, defaultTime: 300, defaultVoltage: 0, defaultCurrent: 0,
    safeTemp: [60, 80], safeVoltage: [0, 0], optimalCurrent: [0, 0], basePH: 11.5,
  },
  {
    id: "denkai", jp: "電解脱脂", romaji: "Denkai Dasshi", en: "Electro-Degreasing",
    color: "#6366f1", liquidColor: "#4f46e550", liquidDirty: "#1e1b4b60",
    hasElectric: true, hasFilter: true, hasDialog: true,
    defaultTemp: 60, defaultTime: 180, defaultVoltage: 6, defaultCurrent: 2,
    safeTemp: [50, 70], safeVoltage: [4, 8], optimalCurrent: [1, 4], basePH: 12.5,
  },
  {
    id: "sansen", jp: "酸洗", romaji: "Sansen", en: "Acid Pickling",
    color: "#ef4444", liquidColor: "#dc262650", liquidDirty: "#fca5a5",
    hasElectric: false, hasFilter: false, hasDialog: false,
    defaultTemp: 25, defaultTime: 120, defaultVoltage: 0, defaultCurrent: 0,
    safeTemp: [18, 35], safeVoltage: [0, 0], optimalCurrent: [0, 0], basePH: 1.0,
  },
  {
    id: "mekki", jp: "めっき", romaji: "Mekki", en: "Electroplating",
    color: "#10b981", liquidColor: "#05966950", liquidDirty: "#064e3b60",
    hasElectric: true, hasFilter: true, hasDialog: true,
    defaultTemp: 50, defaultTime: 600, defaultVoltage: 12, defaultCurrent: 3,
    safeTemp: [40, 65], safeVoltage: [6, 18], optimalCurrent: [1.5, 5], basePH: 4.5,
  },
  {
    id: "kasseika", jp: "活性化", romaji: "Kasseika", en: "Activation",
    color: "#f59e0b", liquidColor: "#d9770650", liquidDirty: "#92400e60",
    hasElectric: false, hasFilter: false, hasDialog: false,
    defaultTemp: 25, defaultTime: 60, defaultVoltage: 0, defaultCurrent: 0,
    safeTemp: [18, 35], safeVoltage: [0, 0], optimalCurrent: [0, 0], basePH: 4.0,
  },
  {
    id: "irodzuke", jp: "色付け", romaji: "Irodzuke", en: "Coloring",
    color: "#ec4899", liquidColor: "#db277750", liquidDirty: "#831843",
    hasElectric: false, hasFilter: true, hasDialog: false,
    defaultTemp: 45, defaultTime: 240, defaultVoltage: 0, defaultCurrent: 0,
    safeTemp: [35, 55], safeVoltage: [0, 0], optimalCurrent: [0, 0], basePH: 6.0,
  },
  {
    id: "shiage", jp: "仕上げ", romaji: "Shiage", en: "Finishing",
    color: "#0ea5e9", liquidColor: "#0284c750", liquidDirty: "#0c4a6e60",
    hasElectric: false, hasFilter: true, hasDialog: false,
    defaultTemp: 30, defaultTime: 120, defaultVoltage: 0, defaultCurrent: 0,
    safeTemp: [20, 40], safeVoltage: [0, 0], optimalCurrent: [0, 0], basePH: 7.0,
  },
  {
    id: "drying", jp: "乾燥", romaji: "Kanso", en: "Drying",
    color: "#f97316", liquidColor: "transparent", liquidDirty: "transparent",
    hasElectric: false, hasFilter: false, hasDialog: false,
    defaultTemp: 70, defaultTime: 180, defaultVoltage: 0, defaultCurrent: 0,
    safeTemp: [60, 90], safeVoltage: [0, 0], optimalCurrent: [0, 0], basePH: -1,
  },
]

const initStation = (s: Station): StationState => ({
  power: false, heater: false, filter: s.hasFilter,
  temp: 25, targetTemp: s.defaultTemp,
  voltage: s.defaultVoltage, current: s.defaultCurrent,
  timeLeft: s.defaultTime, totalTime: s.defaultTime,
  timerRunning: false, status: "idle",
  filterDirty: 0, cleaningProgress: 0,
  pH: s.basePH, usedTime: 0,
})

// ═══════════════════════════════════════════════════════════
// HELPERS
// ═══════════════════════════════════════════════════════════
function fmtTime(s: number) {
  return `${String(Math.floor(s/60)).padStart(2,"0")}:${String(s%60).padStart(2,"0")}`
}
function isUnsafeTemp(t: number, s: Station) { return t < s.safeTemp[0] || t > s.safeTemp[1] }
function isUnsafeVoltage(v: number, s: Station) {
  return s.hasElectric && (v < s.safeVoltage[0] || v > s.safeVoltage[1])
}

const PLATE_COLORS: Record<PlateColor, { label: string; color: string; gradient: string; shine: string }> = {
  gold:   { label: "Gold / 金",           color: "#f59e0b", gradient: "from-yellow-300 via-amber-400 to-yellow-600", shine: "#fef3c7" },
  chrome: { label: "Chrome / クロム",     color: "#94a3b8", gradient: "from-slate-200 via-slate-400 to-slate-600",   shine: "#f8fafc" },
  black:  { label: "Black Nickel / 黒",  color: "#334155", gradient: "from-slate-700 via-slate-900 to-slate-800",   shine: "#475569" },
  custom: { label: "Custom / カスタム",  color: "#6366f1", gradient: "from-indigo-400 via-purple-500 to-pink-500",  shine: "#e0e7ff" },
}

// ── CORE CALCULATION ENGINE ──────────────────────────────
function calcPlatingResult(states: Record<string, StationState>): PlatingResult {
  const mekki = states["mekki"]
  const denkai = states["denkai"]
  const sansen = states["sansen"]
  const mStation = STATIONS.find(s => s.id === "mekki")!
  const dStation = STATIONS.find(s => s.id === "denkai")!

  // Faraday-simplified thickness: I(A) × t(s) × efficiency_factor / 100 → μm
  const processedTime = Math.max(mekki.totalTime - mekki.timeLeft, mekki.usedTime)
  const efficiency = mekki.current >= 1.5 && mekki.current <= 5 ? 0.95 : 0.6
  const thickness = parseFloat(((mekki.current * processedTime * efficiency) / 100).toFixed(2))

  // Quality score
  let score = 100
  const details: string[] = []

  // Temperature checks (all stations)
  let tempFaults = 0
  STATIONS.forEach(s => {
    const st = states[s.id]
    if (st.power && isUnsafeTemp(st.temp, s)) tempFaults++
  })
  if (tempFaults > 0) { score -= tempFaults * 8; details.push(`⚠ ${tempFaults} station(s) had temperature out of range`) }

  // Denkai voltage
  if (isUnsafeVoltage(denkai.voltage, dStation)) { score -= 12; details.push("⚠ Denkai Dasshi voltage out of safe range") }

  // Mekki voltage
  if (isUnsafeVoltage(mekki.voltage, mStation)) { score -= 15; details.push("⚠ めっき voltage out of safe range") }

  // Mekki current
  if (mekki.current < 1.5) { score -= 20; details.push("⚠ めっき current too low → thin/incomplete coating") }
  else if (mekki.current > 5) { score -= 20; details.push("⚠ めっき current too high → rough/burned surface") }
  else details.push("✓ めっき current within optimal range")

  // Sansen – must have completed for proper adhesion
  if (sansen.status !== "completed" && sansen.status !== "cleaning") {
    score -= 15; details.push("⚠ 酸洗 (Acid Pickling) was not completed — adhesion may fail")
  } else details.push("✓ Surface preparation completed correctly")

  // Filter contamination
  STATIONS.filter(s => s.hasFilter).forEach(s => {
    if (!states[s.id].filter && states[s.id].timerRunning) {
      score -= 5; details.push(`⚠ ${s.jp} filter was OFF — liquid contamination`)
    }
  })

  score = Math.max(0, Math.min(100, score))

  if (score >= 90) details.unshift("★ Excellent plating conditions")
  else if (score >= 70) details.unshift("✓ Good overall result")
  else if (score >= 40) details.unshift("⚠ Some process deviations detected")
  else details.unshift("✗ Critical process errors — poor adhesion likely")

  const status: Quality = score >= 90 ? "Excellent" : score >= 70 ? "Good" : score >= 40 ? "Poor" : "Failed"

  return { thickness, qualityScore: score, status, details, voltage: mekki.voltage, current: mekki.current, time: processedTime }
}

// ═══════════════════════════════════════════════════════════
// ANIMATION SUB-COMPONENTS
// ═══════════════════════════════════════════════════════════
function Bubbles({ active, color }: { active: boolean; color: string }) {
  if (!active) return null
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {Array.from({ length: 7 }, (_, i) => (
        <motion.div key={i} className="absolute rounded-full"
          style={{ width: 3+(i%3)*3, height: 3+(i%3)*3, backgroundColor: color, opacity:.5, left:`${8+i*13}%`, bottom:"6%" }}
          animate={{ y:[0,-(30+i*9)], opacity:[.5,0] }}
          transition={{ duration:1.3+i*.25, repeat:Infinity, delay:i*.2 }} />
      ))}
    </div>
  )
}

function ElectricIons({ active, color }: { active: boolean; color: string }) {
  if (!active) return null
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {Array.from({ length: 5 }, (_, i) => (
        <motion.div key={i}
          className="absolute w-4 h-4 rounded-full flex items-center justify-center text-[7px] font-black text-white"
          style={{ backgroundColor: color, top:`${12+i*18}%`, left:"10%" }}
          animate={{ x:[0,55,0] }}
          transition={{ duration:1.2, repeat:Infinity, delay:i*.2 }}>+</motion.div>
      ))}
    </div>
  )
}

function Steam({ active }: { active: boolean }) {
  if (!active) return null
  return (
    <div className="absolute -top-7 left-0 right-0 flex justify-around pointer-events-none">
      {[0,1,2].map(i => (
        <motion.div key={i} className="w-1.5 h-5 rounded-full bg-white/20"
          animate={{ y:[0,-16], opacity:[0.5,0], scaleX:[1,2] }}
          transition={{ duration:1.3, repeat:Infinity, delay:i*.4 }} />
      ))}
    </div>
  )
}

function WaterCleaning({ active, color, progress }: { active:boolean; color:string; progress:number }) {
  if (!active) return null
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none flex items-center justify-center">
      {[0,1,2].map(i => (
        <motion.div key={i} className="absolute rounded-full border-2"
          style={{ borderColor: color }}
          initial={{ width:8, height:8, opacity:.8 }}
          animate={{ width:70+i*12, height:70+i*12, opacity:0 }}
          transition={{ duration:1.8, repeat:Infinity, delay:i*.6, ease:"easeOut" }} />
      ))}
      <div className="absolute bottom-2 text-[8px] font-bold px-1.5 py-0.5 rounded-full bg-black/40 text-white">
        🧹 {Math.round(progress)}%
      </div>
    </div>
  )
}

function TankItem({ present, color, quality }: { present:boolean; color:string; quality?: number }) {
  const shimmer = quality !== undefined && quality >= 70
  return (
    <AnimatePresence>
      {present && (
        <motion.div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10"
          initial={{ y:-60, opacity:0, scaleX:.5 }}
          animate={{ y:0, opacity:1, scaleX:1 }}
          exit={{ y:40, opacity:0, scale:.4 }}
          transition={{ type:"spring", stiffness:260, damping:18 }}>
          <motion.div className="w-11 h-8 rounded-md shadow-xl relative overflow-hidden"
            style={{ backgroundColor: color+"90", border:`2px solid ${color}` }}
            animate={{ y:[0,-3,0] }}
            transition={{ duration:2, repeat:Infinity }}>
            <div className="absolute top-0 left-0 right-0 h-2 bg-white/20 rounded-t" />
            {shimmer && (
              <motion.div className="absolute inset-0 bg-white/20"
                animate={{ x:["-100%","150%"] }}
                transition={{ duration:1.8, repeat:Infinity, ease:"linear" }} />
            )}
          </motion.div>
          {/* Splash */}
          <motion.div className="absolute -bottom-1 left-1/2 -translate-x-1/2 rounded-full border border-white/30"
            initial={{ width:0, height:0, opacity:.9 }}
            animate={{ width:44, height:12, opacity:0 }}
            transition={{ duration:.55, ease:"easeOut" }} />
        </motion.div>
      )}
    </AnimatePresence>
  )
}

// ═══════════════════════════════════════════════════════════
// COLOR SELECTOR (Phase 1 — setup screen)
// ═══════════════════════════════════════════════════════════
function ColorSelector({ onStart }: { onStart: (c: PlateColor, hex: string) => void }) {
  const [selected, setSelected] = useState<PlateColor>("gold")
  const [customHex, setCustomHex] = useState("#6366f1")

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6">
      <motion.div className="max-w-lg w-full"
        initial={{ opacity:0, y:24 }} animate={{ opacity:1, y:0 }}>
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-green-400/10 border border-green-400/30 mb-4">
            <div className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
            <span className="text-green-400 text-xs font-mono tracking-widest">ELECTROSIM SCADA v2.0</span>
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">めっき生産シミュレーション</h1>
          <p className="text-slate-400 text-sm">Plating Production Simulation — Select your target plating color to begin</p>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5">
          <p className="text-slate-400 text-xs font-mono uppercase tracking-wider">Step 1 — Choose Plating Color / めっき色選択</p>

          <div className="grid grid-cols-2 gap-3">
            {(Object.entries(PLATE_COLORS) as [PlateColor, typeof PLATE_COLORS[PlateColor]][]).map(([id, info]) => (
              <button key={id} onClick={() => setSelected(id)}
                className={`p-4 rounded-xl border-2 text-left transition-all ${selected === id ? "border-white/60 bg-white/5" : "border-slate-700 hover:border-slate-500"}`}>
                <div className={`w-full h-10 rounded-lg bg-gradient-to-r ${info.gradient} mb-3`}>
                  {selected === id && (
                    <motion.div className="w-full h-full rounded-lg bg-white/20"
                      animate={{ opacity:[0,0.4,0] }} transition={{ duration:1.5, repeat:Infinity }} />
                  )}
                </div>
                <span className="text-white font-semibold text-sm">{info.label}</span>
                {selected === id && <div className="w-1.5 h-1.5 rounded-full bg-green-400 mt-1" />}
              </button>
            ))}
          </div>

          {selected === "custom" && (
            <div className="flex items-center gap-3 p-3 bg-slate-800 rounded-xl">
              <label className="text-slate-300 text-sm">Custom color:</label>
              <input type="color" value={customHex} onChange={e => setCustomHex(e.target.value)}
                className="w-12 h-8 rounded cursor-pointer border-0 bg-transparent" />
              <span className="text-slate-400 font-mono text-sm">{customHex}</span>
            </div>
          )}

          <button
            onClick={() => onStart(selected, selected === "custom" ? customHex : PLATE_COLORS[selected].color)}
            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-green-500 to-emerald-600 text-white font-bold text-sm hover:opacity-90 transition-opacity flex items-center justify-center gap-2">
            <Play size={16} /> Start Production Simulation / シミュレーション開始
          </button>
        </div>
      </motion.div>
    </div>
  )
}

// ═══════════════════════════════════════════════════════════
// TOP INDICATOR PANEL — real-time per-station monitoring
// ═══════════════════════════════════════════════════════════
function TopIndicatorPanel({ stations, states }: { stations: Station[]; states: Record<string, StationState> }) {
  const getStatusColor = (id: string) => {
    const s = states[id]; const station = stations.find(x => x.id === id)!
    if (!s.power) return "text-slate-600 border-slate-800"
    if (s.status === "error" || (s.power && isUnsafeTemp(s.temp, station)) || (s.power && isUnsafeVoltage(s.voltage, station)))
      return "text-red-400 border-red-900"
    if (s.status === "cleaning") return "text-cyan-400 border-cyan-900"
    if (s.status === "running") return "text-green-400 border-green-900"
    if (s.status === "completed") return "text-blue-400 border-blue-900"
    return "text-slate-400 border-slate-800"
  }

  const getDot = (id: string) => {
    const s = states[id]; const station = stations.find(x => x.id === id)!
    if (!s.power) return "bg-slate-700"
    if ((s.power && isUnsafeTemp(s.temp, station)) || (s.power && isUnsafeVoltage(s.voltage, station))) return "bg-red-500"
    if (s.status === "cleaning") return "bg-cyan-400"
    if (s.status === "running") return "bg-green-400"
    if (s.status === "completed") return "bg-blue-400"
    return "bg-slate-500"
  }

  return (
    <div className="bg-slate-950 border-b border-slate-800 px-4 py-2 overflow-x-auto scada-scroll">
      <div className="flex gap-2 min-w-max">
        {stations.map(station => {
          const st = states[station.id]
          const col = getStatusColor(station.id)
          return (
            <div key={station.id} className={`flex-shrink-0 border rounded-xl px-3 py-2 min-w-[110px] transition-colors ${col}`}>
              <div className="flex items-center gap-1.5 mb-1.5">
                <div className={`w-1.5 h-1.5 rounded-full ${getDot(station.id)} ${st.status === "running" ? "animate-pulse" : ""}`} />
                <span className="text-[9px] font-bold uppercase tracking-wider opacity-80">{station.jp}</span>
              </div>
              <div className="space-y-0.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[8px] opacity-50">pH</span>
                  <span className="text-[9px] font-mono font-bold">
                    {station.basePH < 0 ? "—" : st.power ? st.pH.toFixed(1) : "—"}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[8px] opacity-50">°C</span>
                  <span className="text-[9px] font-mono font-bold">{st.power ? Math.round(st.temp) : "—"}</span>
                </div>
                {station.hasElectric && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[8px] opacity-50">A</span>
                    <span className="text-[9px] font-mono font-bold">{st.power ? st.current.toFixed(1) : "—"}</span>
                  </div>
                )}
                <div className="text-[8px] font-bold uppercase mt-0.5 opacity-70">
                  {st.status === "cleaning" ? "CLEAN" : st.status.toUpperCase()}
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ═══════════════════════════════════════════════════════════
// CONTROL DIALOG — for Denkai Dasshi & Mekki
// ═══════════════════════════════════════════════════════════
function ControlDialog({ station, state, onUpdate, onClose }:
  { station: Station; state: StationState; onUpdate: (p: Partial<StationState>) => void; onClose: () => void }) {
  const [voltage, setVoltage] = useState(state.voltage)
  const [current, setCurrent] = useState(state.current)
  const [time, setTime] = useState(state.totalTime)

  const apply = () => {
    onUpdate({ voltage, current, totalTime: time, timeLeft: time })
    onClose()
  }

  const Row = ({ label, unit, val, setVal, min, max, step = 0.5, warn }:
    { label: string; unit: string; val: number; setVal: (v: number) => void; min: number; max: number; step?: number; warn?: string }) => (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-slate-300">{label}</span>
        <div className="flex items-center gap-2">
          <input
            type="number" min={min} max={max} step={step} value={val}
            onChange={e => setVal(parseFloat(e.target.value))}
            className="w-20 bg-slate-800 border border-slate-600 rounded-lg px-2 py-1 text-sm font-mono text-green-300 text-right focus:outline-none focus:border-green-500" />
          <span className="text-slate-400 text-sm w-6">{unit}</span>
        </div>
      </div>
      <input type="range" min={min} max={max} step={step} value={val}
        onChange={e => setVal(parseFloat(e.target.value))}
        className="w-full h-1.5 accent-green-400" />
      {warn && (
        <div className="text-[10px] text-yellow-400 flex items-center gap-1">
          <AlertTriangle size={9} />{warn}
        </div>
      )}
    </div>
  )

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" />
      <motion.div
        initial={{ opacity:0, scale:.92, y:16 }} animate={{ opacity:1, scale:1, y:0 }}
        className="relative bg-slate-900 border border-slate-700 rounded-2xl p-6 w-full max-w-md shadow-2xl"
        onClick={e => e.stopPropagation()}>

        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <div className="flex items-center gap-2 mb-0.5">
              <div className="w-2 h-2 rounded-full" style={{ backgroundColor: station.color }} />
              <span className="text-white font-bold">{station.jp}</span>
              <span className="text-slate-400 text-sm">— {station.en}</span>
            </div>
            <p className="text-[10px] text-slate-500 font-mono uppercase tracking-wider">Process Control Dialog</p>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white transition-colors">
            <X size={16} />
          </button>
        </div>

        <div className="space-y-5">
          <Row label="Voltage / 電圧" unit="V" val={voltage} setVal={setVoltage} min={0} max={24}
            warn={voltage < station.safeVoltage[0] || voltage > station.safeVoltage[1]
              ? `Safe range: ${station.safeVoltage[0]}–${station.safeVoltage[1]} V` : undefined} />

          <Row label="Current / 電流" unit="A" val={current} setVal={setCurrent} min={0} max={10} step={0.1}
            warn={current < station.optimalCurrent[0] || current > station.optimalCurrent[1]
              ? `Optimal range: ${station.optimalCurrent[0]}–${station.optimalCurrent[1]} A` : undefined} />

          <Row label="Process Time / 処理時間" unit="s" val={time} setVal={setTime} min={10} max={900} step={10} />
        </div>

        {/* Live calc preview */}
        {station.id === "mekki" && (
          <div className="mt-5 p-3 bg-slate-800 rounded-xl border border-slate-700">
            <p className="text-[9px] text-slate-500 font-mono uppercase tracking-wider mb-2">Estimated Thickness Preview</p>
            <div className="flex items-end gap-1">
              <span className="text-2xl font-black text-green-400">
                {((current * time * 0.95) / 100).toFixed(2)}
              </span>
              <span className="text-slate-400 text-sm mb-1">μm</span>
              <span className="text-slate-500 text-xs mb-1 ml-2">(at 95% efficiency)</span>
            </div>
          </div>
        )}

        <div className="flex gap-3 mt-6">
          <button onClick={onClose} className="flex-1 py-2.5 rounded-xl border border-slate-700 text-slate-400 text-sm font-medium hover:bg-slate-800 transition-colors">
            Cancel
          </button>
          <button onClick={apply} className="flex-1 py-2.5 rounded-xl bg-green-600 hover:bg-green-500 text-white font-bold text-sm transition-colors flex items-center justify-center gap-2">
            <CheckCircle2 size={15} /> Apply / 適用
          </button>
        </div>
      </motion.div>
    </div>
  )
}

// ═══════════════════════════════════════════════════════════
// RESULT PANEL
// ═══════════════════════════════════════════════════════════
function ResultPanel({ result, plateColor, customColor, onReset }:
  { result: PlatingResult; plateColor: PlateColor; customColor: string; onReset: () => void }) {
  const colorInfo = PLATE_COLORS[plateColor]
  const finishColor = plateColor === "custom" ? customColor : colorInfo.color

  const statusConfig: Record<Quality, { label: string; color: string; bg: string; icon: JSX.Element }> = {
    Excellent: { label: "Excellent / 優秀", color: "text-green-400",  bg: "bg-green-900/40 border-green-700", icon: <Sparkles size={18} /> },
    Good:      { label: "Good / 良好",      color: "text-blue-400",   bg: "bg-blue-900/40 border-blue-700",   icon: <CheckCircle2 size={18} /> },
    Poor:      { label: "Poor / 不良",      color: "text-yellow-400", bg: "bg-yellow-900/40 border-yellow-700", icon: <AlertTriangle size={18} /> },
    Failed:    { label: "Failed / 失敗",    color: "text-red-400",    bg: "bg-red-900/40 border-red-700",     icon: <X size={18} /> },
  }
  const cfg = statusConfig[result.status]

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6">
      <motion.div className="max-w-lg w-full space-y-5"
        initial={{ opacity:0, y:20 }} animate={{ opacity:1, y:0 }}>
        <div className="text-center">
          <p className="text-slate-500 text-xs font-mono uppercase tracking-wider mb-2">Plating Result / めっき結果</p>
          <h2 className="text-2xl font-bold text-white">Production Complete</h2>
        </div>

        {/* Visual plated part */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 flex items-center justify-center" style={{ height: 140 }}>
          <motion.div className="relative w-40 h-24 rounded-xl overflow-hidden shadow-2xl"
            initial={{ rotateY: -30 }} animate={{ rotateY: 0 }}
            transition={{ type:"spring", stiffness:120 }}>
            <div className={`absolute inset-0 bg-gradient-to-r ${plateColor !== "custom" ? colorInfo.gradient : ""}`}
              style={plateColor === "custom" ? { background: `linear-gradient(135deg, ${finishColor}, ${finishColor}cc, ${finishColor}66)` } : {}} />

            {/* Surface quality texture */}
            {result.status === "Excellent" && (
              <motion.div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent"
                animate={{ x:["-100%","200%"] }} transition={{ duration:2, repeat:Infinity, ease:"linear" }} />
            )}
            {result.status === "Good" && (
              <div className="absolute inset-0 bg-white/10" />
            )}
            {result.status === "Poor" && (
              <div className="absolute inset-0" style={{ backgroundImage:"repeating-linear-gradient(45deg,transparent,transparent 3px,rgba(0,0,0,0.2) 3px,rgba(0,0,0,0.2) 4px)" }} />
            )}
            {result.status === "Failed" && (
              <div className="absolute inset-0" style={{ backgroundImage:"repeating-linear-gradient(45deg,transparent,transparent 2px,rgba(0,0,0,0.4) 2px,rgba(0,0,0,0.4) 5px)" }} />
            )}
            <div className="absolute bottom-2 right-2">
              <span className={`text-xs font-bold px-2 py-0.5 rounded-full border ${cfg.bg} ${cfg.color}`}>{result.status}</span>
            </div>
          </motion.div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-3">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 text-center">
            <p className="text-[9px] text-slate-500 uppercase tracking-wider mb-1">Thickness</p>
            <p className="text-2xl font-black text-green-400">{result.thickness}</p>
            <p className="text-[10px] text-slate-400">μm</p>
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 text-center">
            <p className="text-[9px] text-slate-500 uppercase tracking-wider mb-1">Quality Score</p>
            <p className={`text-2xl font-black ${result.qualityScore >= 70 ? "text-green-400" : result.qualityScore >= 40 ? "text-yellow-400" : "text-red-400"}`}>{result.qualityScore}</p>
            <p className="text-[10px] text-slate-400">/ 100</p>
          </div>
          <div className={`border rounded-xl p-3 text-center ${cfg.bg}`}>
            <p className="text-[9px] text-slate-400 uppercase tracking-wider mb-1">Status</p>
            <div className={`flex items-center justify-center gap-1 ${cfg.color}`}>{cfg.icon}</div>
            <p className={`text-[10px] font-bold mt-1 ${cfg.color}`}>{result.status}</p>
          </div>
        </div>

        {/* Quality bar */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <div className="flex justify-between text-[10px] text-slate-400 mb-2">
            <span>Quality / 品質</span><span>{result.qualityScore}%</span>
          </div>
          <div className="h-2.5 bg-slate-800 rounded-full overflow-hidden">
            <motion.div className="h-full rounded-full"
              initial={{ width:0 }}
              animate={{ width: `${result.qualityScore}%` }}
              transition={{ duration:1, ease:"easeOut" }}
              style={{ backgroundColor: result.qualityScore >= 70 ? "#10b981" : result.qualityScore >= 40 ? "#f59e0b" : "#ef4444" }} />
          </div>
          <div className="flex justify-between text-[8px] text-slate-700 mt-1">
            <span>Failed</span><span>Poor</span><span>Good</span><span>Excellent</span>
          </div>
        </div>

        {/* Details */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-1.5">
          <p className="text-[9px] font-mono text-slate-500 uppercase tracking-wider mb-2">Process Analysis / 工程分析</p>
          {result.details.map((d, i) => (
            <p key={i} className={`text-xs font-mono ${d.startsWith("✓") || d.startsWith("★") ? "text-green-400" : d.startsWith("⚠") ? "text-yellow-400" : "text-red-400"}`}>{d}</p>
          ))}
        </div>

        <button onClick={onReset} className="w-full py-3 rounded-xl border border-slate-700 text-slate-300 hover:bg-slate-800 text-sm font-medium transition-colors flex items-center justify-center gap-2">
          <RotateCcw size={15} /> New Simulation / 再シミュレーション
        </button>
      </motion.div>
    </div>
  )
}

// ═══════════════════════════════════════════════════════════
// MACHINE STATION CARD
// ═══════════════════════════════════════════════════════════
function MachineStation({ station, state, isActive, itemHere, plateColor, customColor, onUpdate, onOpenDialog }:
  { station:Station; state:StationState; isActive:boolean; itemHere:boolean; plateColor:PlateColor; customColor:string;
    onUpdate:(p:Partial<StationState>)=>void; onOpenDialog:()=>void }) {
  const [open, setOpen] = useState(false)

  const statusDot: Record<StationStatus, string> = {
    idle:"bg-slate-600", running:"bg-green-400 animate-pulse", completed:"bg-blue-400",
    error:"bg-red-500 animate-pulse", cleaning:"bg-cyan-400 animate-pulse"
  }

  const tempWarn = state.power && isUnsafeTemp(state.temp, station)
  const voltWarn = state.power && isUnsafeVoltage(state.voltage, station)

  // Liquid color
  const itemColor = station.id === "irodzuke"
    ? (plateColor === "custom" ? customColor : PLATE_COLORS[plateColor].color)
    : station.color
  const liquidBg = !state.filter && station.hasFilter && state.power
    ? station.liquidDirty
    : state.power ? station.liquidColor : "#1e293b"

  const progress = state.totalTime > 0
    ? ((state.totalTime - state.timeLeft) / state.totalTime) * 100 : 0

  return (
    <div className={`flex-shrink-0 w-44 transition-all duration-300 ${isActive ? "scale-[1.05]" : ""}`}>
      <div className="relative rounded-2xl border-2 overflow-visible cursor-pointer transition-all"
        style={{ borderColor: state.power ? station.color : "#334155", backgroundColor:"#0f172a",
          boxShadow: isActive ? `0 0 28px 6px ${station.color}45` : "none" }}
        onClick={() => setOpen(o => !o)}>

        {/* Dialog button */}
        {station.hasDialog && (
          <button
            className="absolute -top-2.5 -right-2.5 z-20 w-6 h-6 rounded-full bg-indigo-600 flex items-center justify-center shadow-lg hover:bg-indigo-500 transition-colors"
            onClick={e => { e.stopPropagation(); onOpenDialog() }}>
            <Settings size={11} className="text-white" />
          </button>
        )}

        {/* Header */}
        <div className="px-3 pt-2.5 pb-1 flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-white leading-tight">{station.jp}</p>
            <p className="text-[9px] text-slate-500">{station.romaji}</p>
          </div>
          <div className="flex items-center gap-1.5">
            {(tempWarn || voltWarn) && <AlertTriangle size={9} className="text-yellow-400 animate-pulse" />}
            <div className={`w-2.5 h-2.5 rounded-full ${statusDot[state.status]}`} />
            <ChevronDown size={9} className={`text-slate-600 transition-transform ${open?"rotate-180":""}`} />
          </div>
        </div>

        {/* Tank */}
        <div className="mx-2 mb-2 rounded-xl overflow-hidden relative" style={{ height:92 }}>
          {station.id !== "drying" ? (
            <>
              <div className="absolute inset-0 bg-slate-900" />
              <motion.div className="absolute bottom-0 left-0 right-0 rounded-b-xl transition-colors duration-700"
                style={{ backgroundColor: liquidBg }}
                animate={{ height: state.power ? "90%" : "55%" }}
                transition={{ duration:1.2 }} />
              <Bubbles active={state.power && state.timerRunning && state.status !== "cleaning"} color={station.color} />
              <ElectricIons active={station.hasElectric && state.power && state.timerRunning} color={station.color} />
              <Steam active={state.heater && state.temp > 50} />
              <WaterCleaning active={state.status === "cleaning"} color={station.color} progress={state.cleaningProgress} />
            </>
          ) : (
            <div className="absolute inset-0 rounded-xl" style={{ backgroundColor: state.power ? "#431407" : "#1e293b" }}>
              {state.power && [0,1,2].map(i => (
                <motion.div key={i} className="absolute w-full h-px"
                  style={{ backgroundColor:"#f97316", top:`${25+i*28}%`, opacity:.35 }}
                  animate={{ opacity:[.2,.7,.2] }} transition={{ duration:1.5, repeat:Infinity, delay:i*.5 }} />
              ))}
            </div>
          )}
          <TankItem present={itemHere} color={itemColor} quality={undefined} />
        </div>

        {/* Quick stats */}
        <div className="px-2.5 pb-2 flex items-center gap-1 flex-wrap">
          <span className="text-[9px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 flex items-center gap-0.5">
            <Thermometer size={7} />{Math.round(state.temp)}°
          </span>
          {station.hasElectric && (
            <span className="text-[9px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 flex items-center gap-0.5">
              <Zap size={7} />{state.voltage}V {state.current}A
            </span>
          )}
          <span className={`text-[9px] px-1.5 py-0.5 rounded font-mono font-bold ml-auto ${state.status === "cleaning" ? "bg-cyan-900/60 text-cyan-300" : state.timerRunning ? "bg-green-900/60 text-green-300" : "bg-slate-800 text-slate-400"}`}>
            {state.status === "cleaning" ? `🧹 ${Math.round(state.cleaningProgress)}%` : fmtTime(state.timeLeft)}
          </span>
        </div>

        {/* Progress bar */}
        <div className="px-2.5 pb-2.5">
          <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
            <motion.div className="h-full rounded-full"
              style={{ backgroundColor: state.status === "completed" ? "#60a5fa" : station.color }}
              animate={{ width: `${state.status === "cleaning" ? state.cleaningProgress : state.status === "completed" ? 100 : progress}%` }}
              transition={{ duration:.4 }} />
          </div>
        </div>

        {/* Power glow dot */}
        <motion.div className="absolute top-2 right-2 w-1.5 h-1.5 rounded-full"
          style={{ backgroundColor: state.power ? station.color : "#334155" }}
          animate={{ opacity: state.power ? [1,.4,1] : 1 }}
          transition={{ duration:2, repeat: state.power ? Infinity : 0 }} />
      </div>

      {/* Expanded panel */}
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity:0, height:0 }} animate={{ opacity:1, height:"auto" }} exit={{ opacity:0, height:0 }} className="overflow-hidden">
            <div className="mt-2 rounded-2xl border border-slate-700 bg-slate-900 p-3.5 space-y-3 z-50 relative">
              <p className="text-[9px] font-bold text-slate-500 uppercase tracking-[.15em]">Control Panel</p>

              {/* Power + Heater + Filter toggles */}
              {([
                { label:"Power", key:"power", color:"bg-green-500", icon:<Power size={9}/> },
                { label:"Heater", key:"heater", color:"bg-orange-500", icon:<Thermometer size={9}/> },
                ...(station.hasFilter ? [{ label:"Filter", key:"filter", color:"bg-cyan-500", icon:<Droplets size={9}/> }] : []),
              ] as {label:string;key:string;color:string;icon:JSX.Element}[]).map(item => (
                <div key={item.key} className="flex items-center justify-between">
                  <span className="text-[11px] text-slate-300 flex items-center gap-1.5">{item.icon} {item.label}</span>
                  <button onClick={e => { e.stopPropagation(); onUpdate({[item.key]: !(state as any)[item.key]} as any) }}
                    className={`w-10 h-5 rounded-full transition-all relative ${(state as any)[item.key] ? item.color : "bg-slate-700"}`}>
                    <div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all ${(state as any)[item.key] ? "left-5" : "left-0.5"}`} />
                  </button>
                </div>
              ))}

              {/* Temp */}
              <div className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-[10px] text-slate-400">Target Temp</span>
                  <span className={`text-[10px] font-bold ${tempWarn ? "text-red-400" : "text-orange-300"}`}>{state.targetTemp}°C</span>
                </div>
                <input type="range" min="20" max="100" value={state.targetTemp}
                  onClick={e => e.stopPropagation()}
                  onChange={e => onUpdate({ targetTemp: +e.target.value })}
                  className="w-full h-1 accent-orange-400" />
              </div>

              {/* Timer controls */}
              <div className="flex gap-1.5">
                <button disabled={!state.power || state.status === "cleaning"}
                  onClick={e => { e.stopPropagation(); onUpdate({ timerRunning:!state.timerRunning, status:!state.timerRunning?"running":"idle" }) }}
                  className={`flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg text-[10px] font-bold disabled:opacity-40 ${state.timerRunning ? "bg-red-700 text-white" : "bg-green-600 text-white"}`}>
                  {state.timerRunning ? <><Square size={8}/>Stop</> : <><Play size={8}/>Start</>}
                </button>
                <button onClick={e => { e.stopPropagation(); onUpdate({ timeLeft:state.totalTime, timerRunning:false, status:"idle", cleaningProgress:0 }) }}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-700 text-slate-300 hover:bg-slate-600">
                  <RotateCcw size={9} />
                </button>
              </div>

              {tempWarn && <div className="text-[9px] text-red-300 flex gap-1 p-2 bg-red-950/40 rounded-lg border border-red-900"><AlertTriangle size={9}/>温度異常 — out of range</div>}
              {voltWarn && <div className="text-[9px] text-yellow-300 flex gap-1 p-2 bg-yellow-950/40 rounded-lg border border-yellow-900"><AlertTriangle size={9}/>電圧異常 — out of range</div>}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

// ═══════════════════════════════════════════════════════════
// MAIN — ProductionLane
// ═══════════════════════════════════════════════════════════
interface LogEntry { time: string; msg: string; type: "info"|"warn"|"ok" }

export default function ProductionLane() {
  const [phase, setPhase] = useState<"setup"|"simulation"|"result">("setup")
  const [plateColor, setPlateColor] = useState<PlateColor>("gold")
  const [customColor, setCustomColor] = useState("#6366f1")
  const [states, setStates] = useState<Record<string, StationState>>(
    () => Object.fromEntries(STATIONS.map(s => [s.id, initStation(s)]))
  )
  const [itemPos, setItemPos] = useState(-1)
  const [itemLoaded, setItemLoaded] = useState(false)
  const [partName, setPartName] = useState("PART-001")
  const [logs, setLogs] = useState<LogEntry[]>([{ time:"00:00:00", msg:"システム待機 / System standby", type:"info" }])
  const [dialogStation, setDialogStation] = useState<string | null>(null)
  const [result, setResult] = useState<PlatingResult | null>(null)

  const now = () => new Date().toTimeString().slice(0,8)
  const addLog = useCallback((msg:string, type:LogEntry["type"]="info") => {
    setLogs(l => [{ time:now(), msg, type }, ...l].slice(0,60))
  }, [])
  const update = useCallback((id:string, patch:Partial<StationState>) => {
    setStates(prev => ({ ...prev, [id]:{ ...prev[id], ...patch } }))
  }, [])

  // ── Simulation tick ──────────────────────────────────────
  useEffect(() => {
    if (phase !== "simulation") return
    const t = setInterval(() => {
      setStates(prev => {
        const next = { ...prev }
        STATIONS.forEach(s => {
          const st = prev[s.id]
          if (!st.power) return

          // Temperature physics
          let temp = st.temp
          if (st.heater && temp < st.targetTemp) temp = Math.min(st.targetTemp, temp + 0.5)
          else if (!st.heater && temp > 25) temp = Math.max(25, temp - 0.3)

          // pH simulation (fluctuates slightly)
          let pH = s.basePH < 0 ? -1 : s.basePH + (Math.random()-.5) * 0.1

          // Filter dirty
          let filterDirty = st.filterDirty
          if (!st.filter && st.timerRunning) filterDirty = Math.min(100, filterDirty + .3)
          else if (st.filter) filterDirty = Math.max(0, filterDirty - .1)

          let { timeLeft, timerRunning, status, cleaningProgress, usedTime } = st

          if (status === "cleaning") {
            cleaningProgress = Math.min(100, cleaningProgress + (100/8))
            if (cleaningProgress >= 100) {
              cleaningProgress = 0; status = "completed"; filterDirty = 0
              addLog(`🧹 ${s.jp} 自動洗浄完了`, "ok")
            }
          } else if (timerRunning && timeLeft > 0) {
            timeLeft -= 1; usedTime += 1
            if (timeLeft <= 0) {
              timeLeft = 0; timerRunning = false
              if (s.hasFilter) { status = "cleaning"; cleaningProgress = 0; addLog(`🌊 ${s.jp} 洗浄開始`, "info") }
              else { status = "completed"; addLog(`✅ ${s.jp} 完了`, "ok") }
            }
          }

          next[s.id] = { ...st, temp, pH, filterDirty, timeLeft, timerRunning, status, cleaningProgress, usedTime }
        })
        return next
      })
    }, 1000)
    return () => clearInterval(t)
  }, [phase, addLog])

  const handleStart = (color: PlateColor, hex: string) => {
    setPlateColor(color); setCustomColor(hex); setPhase("simulation")
    addLog("⚡ シミュレーション開始 / Simulation started", "ok")
  }

  const handleFinish = () => {
    const r = calcPlatingResult(states)
    setResult(r); setPhase("result")
  }

  const handleReset = () => {
    setPhase("setup")
    setStates(Object.fromEntries(STATIONS.map(s => [s.id, initStation(s)])))
    setItemPos(-1); setItemLoaded(false); setResult(null)
    setLogs([{ time:now(), msg:"システムリセット / System reset", type:"info" }])
  }

  const powerAllOn  = () => { STATIONS.forEach(s => update(s.id, { power:true, heater:true, filter:s.hasFilter, status:"idle" })); addLog("⚡ 全機器 ON","ok") }
  const powerAllOff = () => { STATIONS.forEach(s => update(s.id, { power:false, heater:false, timerRunning:false, status:"idle" })); addLog("🔴 全機器 OFF","warn") }
  const startAll    = () => { STATIONS.forEach(s => { if (states[s.id].power) update(s.id, { timerRunning:true, status:"running" }) }); addLog("▶ 全タイマー開始","info") }

  const loadItem    = () => { setItemLoaded(true); setItemPos(-1); addLog(`📦 ${partName} ロード完了`,"info") }
  const advanceItem = () => setItemPos(prev => {
    const next = prev + 1
    if (next >= STATIONS.length) { addLog(`🏁 ${partName} 全工程完了!`,"ok"); setItemLoaded(false); return -1 }
    addLog(`→ ${partName} : ${STATIONS[next].jp} へ移動`,"info"); return next
  })

  const runCount   = STATIONS.filter(s => states[s.id].status === "running").length
  const cleanCount = STATIONS.filter(s => states[s.id].status === "cleaning").length
  const doneCount  = STATIONS.filter(s => states[s.id].status === "completed").length
  const allDone    = doneCount === STATIONS.length

  const dialogSt = dialogStation ? STATIONS.find(s => s.id === dialogStation) : null

  // ── Render phases ────────────────────────────────────────
  if (phase === "setup") return <ColorSelector onStart={handleStart} />
  if (phase === "result" && result) return <ResultPanel result={result} plateColor={plateColor} customColor={customColor} onReset={handleReset} />

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col">

      {/* ── SCADA Header ── */}
      <div className="bg-slate-900 border-b border-slate-800 px-6 py-3 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <motion.div className="w-2 h-2 rounded-full bg-green-400"
            animate={{ opacity:[1,.3,1] }} transition={{ duration:2, repeat:Infinity }} />
          <span className="font-mono font-bold text-green-400 tracking-widest text-sm">ELECTROSIM SCADA v2.0</span>
          <span className="text-slate-500 text-xs font-mono hidden md:inline">めっき生産ライン</span>
        </div>
        <div className="flex items-center gap-4 text-xs font-mono">
          <span className="text-green-400 flex items-center gap-1"><Activity size={11}/> RUN:{runCount}</span>
          <span className="text-cyan-400">🧹 CLEAN:{cleanCount}</span>
          <span className="text-blue-400 flex items-center gap-1"><CheckCircle2 size={11}/> DONE:{doneCount}</span>
          {/* Plating color badge */}
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-800 border border-slate-700">
            <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: plateColor==="custom"?customColor:PLATE_COLORS[plateColor].color }} />
            <span className="text-slate-300 text-[10px]">{PLATE_COLORS[plateColor].label.split("/")[0].trim()}</span>
          </div>
        </div>
      </div>

      {/* ── Top Indicator Panel ── */}
      <TopIndicatorPanel stations={STATIONS} states={states} />

      <div className="flex-1 flex flex-col gap-4 p-4 min-h-0">

        {/* ── Master Controls ── */}
        <div className="flex flex-wrap items-center gap-2.5 bg-slate-900 border border-slate-800 rounded-2xl px-5 py-3 shrink-0">
          <span className="text-[9px] font-mono text-slate-500 uppercase tracking-[.15em] mr-1">Master</span>
          <button onClick={powerAllOn}  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-green-600 hover:bg-green-500 text-white text-xs font-bold"><Power size={11}/> ALL ON</button>
          <button onClick={powerAllOff} className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-700 hover:bg-red-600 text-white text-xs font-bold"><Power size={11}/> ALL OFF</button>
          <button onClick={startAll}    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold"><Play size={11}/> START ALL</button>
          {allDone && (
            <button onClick={handleFinish} className="flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-600 text-white text-xs font-bold animate-pulse">
              <Award size={11}/> View Result / 結果を見る
            </button>
          )}
          <div className="flex-1"/>
          <div className="flex items-center gap-2 border-l border-slate-700 pl-4">
            <span className="text-[9px] text-slate-500 font-mono">ITEM:</span>
            <input value={partName} onChange={e => setPartName(e.target.value)}
              className="bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono text-green-300 w-24 focus:outline-none focus:border-green-500" />
            <button onClick={loadItem} disabled={itemLoaded}
              className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold disabled:opacity-40">Load</button>
            {itemLoaded && (
              <button onClick={advanceItem}
                className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold">→ Advance</button>
            )}
          </div>
        </div>

        {/* ── Production Lane ── */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 overflow-x-auto scada-scroll shrink-0">
          <p className="text-[9px] font-mono text-slate-500 uppercase tracking-[.15em] mb-4">Production Flow</p>
          <div className="flex items-end gap-1 min-w-max">

            {/* Load bay */}
            <div className="flex-shrink-0 w-28 flex flex-col items-center">
              <div className="w-full rounded-2xl border-2 border-dashed border-slate-700 bg-slate-800/50 h-28 flex items-center justify-center mb-2">
                <AnimatePresence>
                  {itemLoaded && itemPos === -1 ? (
                    <motion.div key="item" initial={{scale:0}} animate={{y:[0,-5,0],scale:1}} transition={{duration:2,repeat:Infinity,scale:{duration:.3}}}
                      className="w-11 h-8 rounded-lg border-2 shadow-lg"
                      style={{ backgroundColor:plateColor==="custom"?customColor:PLATE_COLORS[plateColor].color+"80", borderColor:plateColor==="custom"?customColor:PLATE_COLORS[plateColor].color }} />
                  ) : <span className="text-3xl">📦</span>}
                </AnimatePresence>
              </div>
              <p className="text-[9px] text-slate-500 font-mono">LOAD / 入荷</p>
            </div>

            {STATIONS.map((station, idx) => (
              <div key={station.id} className="flex items-end gap-1">
                <motion.span className="flex-shrink-0 mb-16 text-xl font-bold"
                  style={{ color: itemPos > idx-1 ? station.color : "#334155" }}
                  animate={{ x: itemPos === idx ? [0,4,0] : 0 }}
                  transition={{ duration:.6, repeat: itemPos===idx ? Infinity : 0 }}>→</motion.span>
                <MachineStation
                  station={station} state={states[station.id]}
                  isActive={itemPos === idx} itemHere={itemPos===idx && itemLoaded}
                  plateColor={plateColor} customColor={customColor}
                  onUpdate={p => update(station.id, p)}
                  onOpenDialog={() => setDialogStation(station.id)} />
              </div>
            ))}

            <motion.span className="flex-shrink-0 mb-16 text-xl font-bold text-slate-700">→</motion.span>
            <div className="flex-shrink-0 w-28 flex flex-col items-center">
              <div className="w-full rounded-2xl border-2 border-dashed border-emerald-900 bg-emerald-950/30 h-28 flex items-center justify-center mb-2">
                {allDone ? <CheckCircle2 size={28} className="text-emerald-400"/> : <span className="text-3xl">🏭</span>}
              </div>
              <p className="text-[9px] text-slate-500 font-mono">UNLOAD / 完成品</p>
            </div>
          </div>
        </div>

        {/* ── Status + Log ── */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 min-h-0">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
            <p className="text-[9px] font-mono text-slate-500 uppercase tracking-[.15em] mb-3">System Status</p>
            <div className="space-y-1.5">
              {STATIONS.map(s => {
                const st = states[s.id]
                return (
                  <div key={s.id} className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-slate-800/60">
                    <div className="w-2 h-2 rounded-full" style={{ backgroundColor: st.power ? s.color : "#334155" }} />
                    <span className="text-[11px] font-bold text-slate-300 w-20 shrink-0">{s.jp}</span>
                    <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold shrink-0 ${
                      st.status==="running"   ?"bg-green-900/60 text-green-300":
                      st.status==="cleaning"  ?"bg-cyan-900/60 text-cyan-300":
                      st.status==="completed" ?"bg-blue-900/60 text-blue-300":
                      "bg-slate-700 text-slate-400"}`}>{st.status.toUpperCase()}</span>
                    <span className="text-[10px] text-slate-500 flex-1 text-right font-mono">
                      {Math.round(st.temp)}°C {s.basePH>0?`· pH ${st.pH.toFixed(1)}`:""} · {fmtTime(st.timeLeft)}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col min-h-0">
            <p className="text-[9px] font-mono text-slate-500 uppercase tracking-[.15em] mb-3 flex items-center gap-1.5 shrink-0">
              <Clock size={10}/> Event Log
            </p>
            <div className="flex-1 space-y-1 overflow-y-auto scada-log-scroll max-h-52">
              {logs.map((log, i) => (
                <div key={i} className={`text-[10px] font-mono flex gap-2 px-2 py-1.5 rounded-lg ${
                  log.type==="warn"?"bg-yellow-950/40 text-yellow-300":log.type==="ok"?"bg-green-950/40 text-green-300":"text-slate-400"}`}>
                  <span className="text-slate-600 shrink-0">{log.time}</span>
                  <span>{log.msg}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <p className="text-center text-[9px] text-slate-700 font-mono pb-1">
          💡 Click station to expand · ⚙ gear icon = dialog control · All Done → View Result
        </p>
      </div>

      {/* ── Control Dialog ── */}
      {dialogStation && dialogSt && (
        <ControlDialog
          station={dialogSt} state={states[dialogStation]}
          onUpdate={p => update(dialogStation, p)}
          onClose={() => setDialogStation(null)} />
      )}
    </div>
  )
}
