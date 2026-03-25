import { useState, useEffect, useRef, useCallback } from "react"
import { motion, AnimatePresence } from "framer-motion"
import {
  Power, Thermometer, Zap, Droplets, AlertTriangle,
  Play, Square, RotateCcw, Activity, CheckCircle2, Clock,
  ChevronDown
} from "lucide-react"

// ────────────────────────────────────────────────
// Types
// ────────────────────────────────────────────────
type StationStatus = "idle" | "running" | "cleaning" | "done" | "error"

interface StationState {
  power: boolean
  heater: boolean
  filter: boolean
  temp: number
  targetTemp: number
  voltage: number
  current: number
  timeLeft: number
  totalTime: number
  timerRunning: boolean
  status: StationStatus
  filterDirty: number
  cleaningProgress: number   // 0–100 auto-clean cycle
}

interface Station {
  id: string
  jp: string
  romaji: string
  en: string
  color: string
  liquidColor: string
  liquidDirty: string
  hasElectric: boolean
  hasFilter: boolean
  defaultTemp: number
  defaultTime: number
  defaultVoltage: number
  safeTemp: [number, number]
  safeVoltage: [number, number]
}

// ────────────────────────────────────────────────
// Station config
// ────────────────────────────────────────────────
const STATIONS: Station[] = [
  { id: "dasshi",   jp: "脱脂",    romaji: "Dasshi",        en: "Degreasing",   color: "#8b5cf6", liquidColor: "#7c3aed50", liquidDirty: "#78350f60", hasElectric: false, hasFilter: true,  defaultTemp: 70, defaultTime: 300, defaultVoltage: 0,  safeTemp: [60, 80],  safeVoltage: [0, 0]  },
  { id: "denkai",   jp: "電解脱脂", romaji: "Denkai Dasshi", en: "Electro-Degr", color: "#6366f1", liquidColor: "#4f46e550", liquidDirty: "#1e1b4b70", hasElectric: true,  hasFilter: true,  defaultTemp: 60, defaultTime: 180, defaultVoltage: 6,  safeTemp: [50, 70],  safeVoltage: [4, 8]  },
  { id: "sansen",   jp: "酸洗い",  romaji: "Sansen",        en: "Acid Pick.",   color: "#ef4444", liquidColor: "#dc262650", liquidDirty: "#dc262680", hasElectric: false, hasFilter: false, defaultTemp: 25, defaultTime: 120, defaultVoltage: 0,  safeTemp: [18, 35],  safeVoltage: [0, 0]  },
  { id: "kasseika", jp: "活性化",  romaji: "Kasseika",      en: "Activation",   color: "#f59e0b", liquidColor: "#d9770650", liquidDirty: "#92400e60", hasElectric: false, hasFilter: false, defaultTemp: 25, defaultTime: 60,  defaultVoltage: 0,  safeTemp: [18, 35],  safeVoltage: [0, 0]  },
  { id: "irodzuke", jp: "色付け",  romaji: "Irodzuke",      en: "Plating",      color: "#10b981", liquidColor: "#05966950", liquidDirty: "#064e3b80", hasElectric: true,  hasFilter: true,  defaultTemp: 50, defaultTime: 600, defaultVoltage: 12, safeTemp: [40, 65],  safeVoltage: [6, 18] },
  { id: "shiage",   jp: "仕上げ",  romaji: "Shiage",        en: "Finishing",    color: "#0ea5e9", liquidColor: "#0284c750", liquidDirty: "#0c4a6e60", hasElectric: false, hasFilter: true,  defaultTemp: 30, defaultTime: 120, defaultVoltage: 0,  safeTemp: [20, 40],  safeVoltage: [0, 0]  },
  { id: "drying",   jp: "乾燥",    romaji: "Kanso",         en: "Drying",       color: "#f97316", liquidColor: "transparent", liquidDirty: "transparent", hasElectric: false, hasFilter: false, defaultTemp: 70, defaultTime: 180, defaultVoltage: 0, safeTemp: [60, 90], safeVoltage: [0, 0]  },
]

const initStation = (s: Station): StationState => ({
  power: false, heater: false, filter: s.hasFilter,
  temp: 25, targetTemp: s.defaultTemp,
  voltage: s.defaultVoltage, current: s.defaultVoltage / 5,
  timeLeft: s.defaultTime, totalTime: s.defaultTime,
  timerRunning: false, status: "idle", filterDirty: 0, cleaningProgress: 0,
})

function fmtTime(s: number) {
  const m = Math.floor(s / 60); const sec = s % 60
  return `${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`
}
function isUnsafeTemp(t: number, s: Station) { return t < s.safeTemp[0] || t > s.safeTemp[1] }
function isUnsafeVoltage(v: number, s: Station) { return s.hasElectric && (v < s.safeVoltage[0] || v > s.safeVoltage[1]) }

// ────────────────────────────────────────────────
// Bubble animation inside tank
// ────────────────────────────────────────────────
function Bubbles({ active, color }: { active: boolean; color: string }) {
  if (!active) return null
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {Array.from({ length: 7 }, (_, i) => (
        <motion.div key={i}
          className="absolute rounded-full"
          style={{ width: 4 + (i % 3) * 3, height: 4 + (i % 3) * 3, backgroundColor: color, opacity: 0.55, left: `${8 + i * 13}%`, bottom: "8%" }}
          animate={{ y: [0, -(36 + i * 8)], opacity: [0.55, 0] }}
          transition={{ duration: 1.4 + i * 0.25, repeat: Infinity, delay: i * 0.2, ease: "easeOut" }}
        />
      ))}
    </div>
  )
}

// ────────────────────────────────────────────────
// Electric ion flow
// ────────────────────────────────────────────────
function ElectricIons({ active, color }: { active: boolean; color: string }) {
  if (!active) return null
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {Array.from({ length: 5 }, (_, i) => (
        <motion.div key={i}
          className="absolute w-4 h-4 rounded-full flex items-center justify-center text-[7px] font-black text-white select-none"
          style={{ backgroundColor: color, top: `${15 + i * 17}%`, left: "12%" }}
          animate={{ x: [0, 50, 0] }}
          transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.22, ease: "easeInOut" }}
        >+</motion.div>
      ))}
    </div>
  )
}

// ────────────────────────────────────────────────
// Steam effect
// ────────────────────────────────────────────────
function Steam({ active }: { active: boolean }) {
  if (!active) return null
  return (
    <div className="absolute -top-7 left-0 right-0 flex justify-around pointer-events-none">
      {[0, 1, 2].map(i => (
        <motion.div key={i}
          className="w-1.5 h-5 rounded-full bg-white/25 origin-bottom"
          animate={{ y: [0, -18], opacity: [0.5, 0], scaleX: [1, 1.8] }}
          transition={{ duration: 1.3, repeat: Infinity, delay: i * 0.45 }}
        />
      ))}
    </div>
  )
}

// ────────────────────────────────────────────────
// AUTO WATER CLEANING animation
// ────────────────────────────────────────────────
function WaterCleaning({ active, color, progress }: { active: boolean; color: string; progress: number }) {
  if (!active) return null
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none flex items-center justify-center">
      {/* Ripple rings from center */}
      {[0, 1, 2].map(i => (
        <motion.div key={i}
          className="absolute rounded-full border-2"
          style={{ borderColor: color }}
          initial={{ width: 12, height: 12, opacity: 0.8 }}
          animate={{ width: 72 + i * 10, height: 72 + i * 10, opacity: 0 }}
          transition={{ duration: 1.8, repeat: Infinity, delay: i * 0.6, ease: "easeOut" }}
        />
      ))}
      {/* Swirl dots rotating */}
      {Array.from({ length: 6 }, (_, i) => {
        const angle = (i / 6) * 2 * Math.PI
        const r = 22
        return (
          <motion.div key={"dot" + i}
            className="absolute w-2 h-2 rounded-full"
            style={{ backgroundColor: color, opacity: 0.7 }}
            animate={{
              x: [Math.cos(angle) * r, Math.cos(angle + Math.PI) * r, Math.cos(angle) * r],
              y: [Math.sin(angle) * r, Math.sin(angle + Math.PI) * r, Math.sin(angle) * r],
            }}
            transition={{ duration: 2.5, repeat: Infinity, delay: i * 0.2, ease: "linear" }}
          />
        )
      })}
      {/* Progress text */}
      <div className="absolute bottom-2 left-0 right-0 flex justify-center">
        <span className="text-[8px] font-bold px-1.5 py-0.5 rounded-full bg-black/30 text-white">
          {Math.round(progress)}%
        </span>
      </div>
    </div>
  )
}

// ────────────────────────────────────────────────
// ITEM ENTRY animation (drops into tank)
// ────────────────────────────────────────────────
function TankItem({ present, color }: { present: boolean; color: string }) {
  return (
    <AnimatePresence>
      {present && (
        <motion.div
          className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10"
          initial={{ y: -70, opacity: 0, scaleX: 0.6 }}
          animate={{ y: 0, opacity: 1, scaleX: 1 }}
          exit={{ y: 40, opacity: 0, scale: 0.5 }}
          transition={{ type: "spring", stiffness: 260, damping: 18 }}
        >
          {/* The part/item shape */}
          <motion.div
            className="w-10 h-7 rounded-md shadow-lg relative"
            style={{ backgroundColor: color + "90", border: `2px solid ${color}` }}
            animate={{ y: [0, -3, 0] }}
            transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
          >
            {/* Metal shine */}
            <div className="absolute inset-0 rounded-md overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-2 bg-white/25 rounded-t-md" />
            </div>
            {/* Entry splash ripple */}
            <motion.div
              className="absolute -bottom-2 left-1/2 -translate-x-1/2 rounded-full border border-white/40"
              initial={{ width: 0, height: 0, opacity: 1 }}
              animate={{ width: 40, height: 12, opacity: 0 }}
              transition={{ duration: 0.6, ease: "easeOut" }}
            />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

// ────────────────────────────────────────────────
// Machine Station card (click to expand)
// ────────────────────────────────────────────────
function MachineStation({
  station, state, isActive, itemHere, onUpdate,
}: {
  station: Station; state: StationState; isActive: boolean
  itemHere: boolean; onUpdate: (p: Partial<StationState>) => void
}) {
  const [open, setOpen] = useState(false)

  const statusColors: Record<StationStatus, string> = {
    idle: "bg-slate-500", running: "bg-green-400", cleaning: "bg-cyan-400", done: "bg-blue-400", error: "bg-red-500"
  }
  const tempWarn = state.power && isUnsafeTemp(state.temp, station)
  const voltWarn = state.power && isUnsafeVoltage(state.voltage, station)
  const hasWarn = tempWarn || voltWarn || (!state.filter && station.hasFilter && state.power)

  // Liquid color: dirty (filter off) → clean
  const liquidBg = !state.filter && station.hasFilter && state.power
    ? station.liquidDirty
    : state.status === "cleaning"
    ? station.liquidColor.replace("50", "80")
    : state.power
    ? station.liquidColor
    : "#1e293b"

  const progressPct = state.totalTime > 0
    ? ((state.totalTime - state.timeLeft) / state.totalTime) * 100
    : 0

  return (
    <div className={`flex-shrink-0 w-44 transition-all duration-300 ${isActive ? "scale-[1.04]" : ""}`}>
      {/* Tank card */}
      <div
        className="relative rounded-2xl border-2 overflow-visible cursor-pointer transition-all duration-300"
        style={{
          borderColor: state.power ? station.color : "#334155",
          backgroundColor: "#0f172a",
          boxShadow: isActive ? `0 0 22px 4px ${station.color}50` : "none",
        }}
        onClick={() => setOpen(o => !o)}
      >
        {/* Header */}
        <div className="px-3 pt-2.5 pb-1 flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-white leading-tight">{station.jp}</p>
            <p className="text-[9px] text-slate-500 leading-tight">{station.romaji}</p>
          </div>
          <div className="flex items-center gap-1.5">
            {hasWarn && <AlertTriangle size={10} className="text-yellow-400 animate-pulse" />}
            <div className={`w-2.5 h-2.5 rounded-full ${statusColors[state.status]} ${state.status === "running" || state.status === "cleaning" ? "animate-pulse" : ""}`} />
            <ChevronDown size={10} className={`text-slate-500 transition-transform ${open ? "rotate-180" : ""}`} />
          </div>
        </div>

        {/* Tank body */}
        <div className="mx-2 mb-2 rounded-xl overflow-hidden relative" style={{ height: 90 }}>
          {station.id !== "drying" ? (
            <>
              <div className="absolute inset-0 transition-colors duration-700" style={{ backgroundColor: "#0d1b2a" }} />
              {/* Liquid fill */}
              <motion.div
                className="absolute bottom-0 left-0 right-0 rounded-b-xl transition-colors duration-700"
                style={{ backgroundColor: liquidBg }}
                animate={{ height: state.power ? "88%" : "55%" }}
                transition={{ duration: 1.2, ease: "easeInOut" }}
              />
              <Bubbles active={state.power && state.timerRunning && state.status !== "cleaning"} color={station.color} />
              <ElectricIons active={station.hasElectric && state.power && state.timerRunning} color={station.color} />
              <Steam active={state.heater && state.temp > 50} />
              {/* Water cleaning overlay */}
              <WaterCleaning active={state.status === "cleaning"} color={station.color} progress={state.cleaningProgress} />
            </>
          ) : (
            /* Drying oven */
            <div className="absolute inset-0 rounded-xl flex items-center justify-center" style={{ backgroundColor: state.power ? "#431407" : "#1e293b" }}>
              {state.power && [0, 1, 2].map(i => (
                <motion.div key={i}
                  className="absolute w-full h-0.5"
                  style={{ backgroundColor: "#f97316", opacity: 0.3, top: `${22 + i * 28}%` }}
                  animate={{ opacity: [0.2, 0.7, 0.2] }}
                  transition={{ duration: 1.6, repeat: Infinity, delay: i * 0.5 }}
                />
              ))}
            </div>
          )}

          {/* Item in tank */}
          <TankItem present={itemHere} color={station.color} />
        </div>

        {/* Stats row */}
        <div className="px-2.5 pb-2 flex items-center gap-1.5 flex-wrap">
          <span className="text-[9px] px-1.5 py-0.5 rounded-md bg-slate-800 text-slate-400 flex items-center gap-0.5">
            <Thermometer size={7} />{Math.round(state.temp)}°
          </span>
          {station.hasElectric && (
            <span className="text-[9px] px-1.5 py-0.5 rounded-md bg-slate-800 text-slate-400 flex items-center gap-0.5">
              <Zap size={7} />{state.voltage}V
            </span>
          )}
          <span className={`text-[9px] px-1.5 py-0.5 rounded-md font-mono font-bold ml-auto ${state.timerRunning || state.status === "cleaning" ? "bg-green-900/60 text-green-300" : "bg-slate-800 text-slate-400"}`}>
            {state.status === "cleaning" ? `🧹 ${Math.round(state.cleaningProgress)}%` : fmtTime(state.timeLeft)}
          </span>
        </div>

        {/* Progress bar */}
        <div className="px-2.5 pb-2.5">
          <div className="h-1 bg-slate-800 rounded-full overflow-hidden">
            <motion.div className="h-full rounded-full" style={{ backgroundColor: station.color }}
              animate={{ width: `${state.status === "cleaning" ? state.cleaningProgress : progressPct}%` }}
              transition={{ duration: 0.4 }}
            />
          </div>
        </div>

        {/* Glow power dot */}
        <motion.div className="absolute top-2 right-2 w-1.5 h-1.5 rounded-full"
          style={{ backgroundColor: state.power ? station.color : "#334155" }}
          animate={{ opacity: state.power ? [1, 0.4, 1] : 1 }}
          transition={{ duration: 2, repeat: state.power ? Infinity : 0 }}
        />
      </div>

      {/* Expanded control panel */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="mt-2 rounded-2xl border border-slate-700 bg-slate-900 p-3.5 space-y-3 relative z-50">
              <p className="text-[9px] font-bold text-slate-500 uppercase tracking-[0.15em]">Control Panel</p>

              {/* Toggles */}
              {[
                { label: "Power", icon: <Power size={9} />, key: "power", color: "bg-green-500" },
                { label: "Heater", icon: <Thermometer size={9} />, key: "heater", color: "bg-orange-500" },
                ...(station.hasFilter ? [{ label: "Filter", icon: <Droplets size={9} />, key: "filter", color: "bg-cyan-500" }] : []),
              ].map(item => (
                <div key={item.key} className="flex items-center justify-between">
                  <span className="text-[11px] text-slate-300 flex items-center gap-1.5">{item.icon} {item.label}</span>
                  <button
                    onClick={e => { e.stopPropagation(); onUpdate({ [item.key]: !state[item.key as keyof StationState] } as Partial<StationState>) }}
                    className={`w-10 h-5 rounded-full transition-all relative ${(state[item.key as keyof StationState] as boolean) ? item.color : "bg-slate-700"}`}
                  >
                    <div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all ${(state[item.key as keyof StationState] as boolean) ? "left-5" : "left-0.5"}`} />
                  </button>
                </div>
              ))}

              {/* Temperature */}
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

              {/* Voltage */}
              {station.hasElectric && (
                <div className="space-y-1">
                  <div className="flex justify-between">
                    <span className="text-[10px] text-slate-400">Voltage</span>
                    <span className={`text-[10px] font-bold ${voltWarn ? "text-red-400" : "text-yellow-300"}`}>{state.voltage} V</span>
                  </div>
                  <input type="range" min="0" max="24" step="0.5" value={state.voltage}
                    onClick={e => e.stopPropagation()}
                    onChange={e => onUpdate({ voltage: +e.target.value, current: +e.target.value / 5 })}
                    className="w-full h-1 accent-yellow-400" />
                </div>
              )}

              {/* Process time */}
              <div className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-[10px] text-slate-400">Time</span>
                  <span className="text-[10px] font-bold text-blue-300">{state.totalTime}s</span>
                </div>
                <input type="range" min="10" max="900" step="10" value={state.totalTime}
                  onClick={e => e.stopPropagation()}
                  onChange={e => { const t = +e.target.value; onUpdate({ totalTime: t, timeLeft: t }) }}
                  className="w-full h-1 accent-blue-400" />
              </div>

              {/* Timer actions */}
              <div className="flex gap-1.5 pt-1">
                <button
                  disabled={!state.power || state.status === "cleaning"}
                  onClick={e => { e.stopPropagation(); onUpdate({ timerRunning: !state.timerRunning, status: !state.timerRunning ? "running" : "idle" }) }}
                  className={`flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg text-[10px] font-bold disabled:opacity-40 ${state.timerRunning ? "bg-red-600 text-white" : "bg-green-600 text-white"}`}
                >
                  {state.timerRunning ? <><Square size={8} /> Stop</> : <><Play size={8} /> Start</>}
                </button>
                <button
                  onClick={e => { e.stopPropagation(); onUpdate({ timeLeft: state.totalTime, timerRunning: false, status: "idle", cleaningProgress: 0 }) }}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-700 text-slate-300 hover:bg-slate-600"
                >
                  <RotateCcw size={9} />
                </button>
              </div>

              {/* Warnings */}
              {tempWarn && (
                <div className="flex gap-1.5 p-2 bg-red-950/50 rounded-xl border border-red-800">
                  <AlertTriangle size={9} className="text-red-400 mt-0.5 shrink-0" />
                  <span className="text-[9px] text-red-300">温度異常 — Temperature out of range</span>
                </div>
              )}
              {voltWarn && (
                <div className="flex gap-1.5 p-2 bg-yellow-950/50 rounded-xl border border-yellow-800">
                  <AlertTriangle size={9} className="text-yellow-400 mt-0.5 shrink-0" />
                  <span className="text-[9px] text-yellow-300">電圧異常 — Voltage out of range</span>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

// ────────────────────────────────────────────────
// Log
// ────────────────────────────────────────────────
interface LogEntry { time: string; msg: string; type: "info" | "warn" | "ok" }

// ────────────────────────────────────────────────
// Main
// ────────────────────────────────────────────────
export default function ProductionLane() {
  const [states, setStates] = useState<Record<string, StationState>>(
    () => Object.fromEntries(STATIONS.map(s => [s.id, initStation(s)]))
  )
  const [itemPos, setItemPos] = useState(-1)  // index in STATIONS, -1 = load bay
  const [itemLoaded, setItemLoaded] = useState(false)
  const [partName, setPartName] = useState("PART-001")
  const [logs, setLogs] = useState<LogEntry[]>([
    { time: "00:00:00", msg: "システム待機中 / System standby", type: "info" }
  ])
  const laneRef = useRef<HTMLDivElement>(null)

  const now = () => {
    const d = new Date()
    return [d.getHours(), d.getMinutes(), d.getSeconds()].map(x => String(x).padStart(2, "0")).join(":")
  }

  const addLog = useCallback((msg: string, type: LogEntry["type"] = "info") => {
    setLogs(l => [{ time: now(), msg, type }, ...l].slice(0, 50))
  }, [])

  const update = useCallback((id: string, patch: Partial<StationState>) => {
    setStates(prev => ({ ...prev, [id]: { ...prev[id], ...patch } }))
  }, [])

  // ── Simulation tick ──────────────────────────
  useEffect(() => {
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

          // Filter dirty
          let filterDirty = st.filterDirty
          if (!st.filter && st.timerRunning) filterDirty = Math.min(100, filterDirty + 0.3)
          else if (st.filter) filterDirty = Math.max(0, filterDirty - 0.15)

          // Timer countdown
          let { timeLeft, timerRunning, status, cleaningProgress } = st

          if (status === "cleaning") {
            // Auto water clean cycle: runs for 8 seconds
            cleaningProgress = Math.min(100, cleaningProgress + (100 / 8))
            if (cleaningProgress >= 100) {
              cleaningProgress = 0
              status = "done"
              filterDirty = 0
              addLog(`🧹 ${s.jp} 自動洗浄完了 / Auto-cleaning done`, "ok")
            }
          } else if (timerRunning && timeLeft > 0) {
            timeLeft -= 1
            if (timeLeft <= 0) {
              timeLeft = 0
              timerRunning = false
              // If station has filter → trigger auto cleaning
              if (s.hasFilter) {
                status = "cleaning"
                cleaningProgress = 0
                addLog(`🌊 ${s.jp} 自動洗浄開始 / Auto-cleaning started`, "info")
              } else {
                status = "done"
                addLog(`✅ ${s.jp} 完了 / Completed`, "ok")
              }
            }
          }

          next[s.id] = { ...st, temp, filterDirty, timeLeft, timerRunning, status, cleaningProgress }
        })
        return next
      })
    }, 1000)
    return () => clearInterval(t)
  }, [addLog])

  const loadItem = () => {
    setItemLoaded(true); setItemPos(-1)
    addLog(`📦 ${partName} ロード完了 / Item loaded`, "info")
  }

  const advanceItem = () => {
    setItemPos(prev => {
      const next = prev + 1
      if (next >= STATIONS.length) {
        addLog(`🏁 ${partName} 全工程完了 / All complete!`, "ok")
        setItemLoaded(false); return -1
      }
      addLog(`→ ${partName} : ${STATIONS[next].jp} へ移動`, "info")
      return next
    })
  }

  const powerAllOn = () => {
    STATIONS.forEach(s => update(s.id, { power: true, heater: true, filter: s.hasFilter, status: "idle" }))
    addLog("⚡ 全機器 電源ON / All stations ON", "ok")
  }
  const powerAllOff = () => {
    STATIONS.forEach(s => update(s.id, { power: false, heater: false, timerRunning: false, status: "idle" }))
    addLog("🔴 全機器 停止 / All stations OFF", "warn")
  }
  const startAllTimers = () => {
    STATIONS.forEach(s => { if (states[s.id].power) update(s.id, { timerRunning: true, status: "running" }) })
    addLog("▶ 全タイマー開始 / All timers started", "info")
  }

  const runningCount = STATIONS.filter(s => states[s.id].status === "running").length
  const cleaningCount = STATIONS.filter(s => states[s.id].status === "cleaning").length
  const doneCount = STATIONS.filter(s => states[s.id].status === "done").length

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col">

      {/* SCADA header */}
      <div className="bg-slate-900 border-b border-slate-800 px-6 py-3 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <motion.div className="w-2 h-2 rounded-full bg-green-400"
            animate={{ opacity: [1, 0.3, 1] }} transition={{ duration: 2, repeat: Infinity }} />
          <span className="font-mono font-bold text-green-400 tracking-widest text-sm">ELECTROSIM SCADA v2.0</span>
          <span className="text-slate-500 text-xs font-mono hidden md:inline">めっき生産ライン / Plating Production Lane</span>
        </div>
        <div className="flex items-center gap-5 text-xs font-mono">
          <span className="text-green-400 flex items-center gap-1"><Activity size={11} /> RUN: {runningCount}</span>
          <span className="text-cyan-400 flex items-center gap-1">🧹 CLEAN: {cleaningCount}</span>
          <span className="text-blue-400 flex items-center gap-1"><CheckCircle2 size={11} /> DONE: {doneCount}</span>
        </div>
      </div>

      <div className="flex-1 flex flex-col gap-4 p-4 min-h-0">

        {/* Master controls */}
        <div className="flex flex-wrap items-center gap-2.5 bg-slate-900 border border-slate-800 rounded-2xl px-5 py-3 shrink-0">
          <span className="text-[10px] font-mono text-slate-500 uppercase tracking-[0.15em] mr-1">Master</span>
          <button onClick={powerAllOn}  className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-green-600 hover:bg-green-500 text-white text-xs font-bold transition-colors"><Power size={12} /> ALL ON</button>
          <button onClick={powerAllOff} className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-red-700 hover:bg-red-600 text-white text-xs font-bold transition-colors"><Power size={12} /> ALL OFF</button>
          <button onClick={startAllTimers} className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition-colors"><Play size={12} /> START ALL</button>
          <div className="flex-1" />
          <div className="flex items-center gap-2 border-l border-slate-700 pl-4">
            <span className="text-[10px] text-slate-400 font-mono">ITEM:</span>
            <input value={partName} onChange={e => setPartName(e.target.value)}
              className="bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono text-green-300 w-28 focus:outline-none focus:border-green-500 transition-colors" />
            <button onClick={loadItem} disabled={itemLoaded}
              className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold disabled:opacity-40 transition-colors">Load</button>
            {itemLoaded && (
              <button onClick={advanceItem}
                className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors">
                → Advance
              </button>
            )}
          </div>
        </div>

        {/* Production lane — custom scrollbar */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 overflow-x-auto scada-scroll shrink-0" ref={laneRef}>
          <p className="text-[9px] font-mono text-slate-500 uppercase tracking-[0.15em] mb-4">Production Flow</p>
          <div className="flex items-end gap-1 min-w-max">

            {/* Load bay */}
            <div className="flex-shrink-0 w-28 flex flex-col items-center">
              <div className="w-full rounded-2xl border-2 border-dashed border-slate-700 bg-slate-800/50 h-28 flex items-center justify-center mb-2">
                <AnimatePresence>
                  {itemLoaded && itemPos === -1 ? (
                    <motion.div key="item"
                      initial={{ scale: 0, opacity: 0 }}
                      animate={{ y: [0, -5, 0], scale: 1, opacity: 1 }}
                      transition={{ duration: 2, repeat: Infinity, repeatType: "mirror", scale: { duration: 0.3 } }}
                      className="w-10 h-8 rounded-lg bg-slate-400 shadow-lg border border-slate-300"
                    />
                  ) : (
                    <span className="text-slate-600 text-3xl">📦</span>
                  )}
                </AnimatePresence>
              </div>
              <p className="text-[10px] text-slate-500 font-mono">LOAD</p>
              <p className="text-[9px] text-slate-600">入荷</p>
            </div>

            {/* Stations */}
            {STATIONS.map((station, idx) => (
              <div key={station.id} className="flex items-end gap-1">
                {/* Arrow */}
                <motion.span
                  className="flex-shrink-0 mb-16 text-xl font-bold"
                  style={{ color: itemPos > idx - 1 ? station.color : "#334155" }}
                  animate={{ x: itemPos === idx ? [0, 4, 0] : 0 }}
                  transition={{ duration: 0.6, repeat: itemPos === idx ? Infinity : 0 }}
                >→</motion.span>

                <MachineStation
                  station={station}
                  state={states[station.id]}
                  isActive={itemPos === idx}
                  itemHere={itemPos === idx && itemLoaded}
                  onUpdate={p => update(station.id, p)}
                />
              </div>
            ))}

            {/* Unload bay */}
            <motion.span className="flex-shrink-0 mb-16 text-xl font-bold text-slate-700">→</motion.span>
            <div className="flex-shrink-0 w-28 flex flex-col items-center">
              <div className="w-full rounded-2xl border-2 border-dashed border-emerald-900 bg-emerald-950/30 h-28 flex items-center justify-center mb-2">
                {doneCount === STATIONS.length
                  ? <CheckCircle2 size={28} className="text-emerald-400" />
                  : <span className="text-slate-600 text-3xl">🏭</span>}
              </div>
              <p className="text-[10px] text-slate-500 font-mono">UNLOAD</p>
              <p className="text-[9px] text-slate-600">完成品</p>
            </div>
          </div>
        </div>

        {/* Bottom: Status + Log side by side */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 min-h-0">

          {/* Status table */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
            <p className="text-[9px] font-mono text-slate-500 uppercase tracking-[0.15em] mb-3">System Status</p>
            <div className="space-y-1.5">
              {STATIONS.map(s => {
                const st = states[s.id]
                const tw = st.power && isUnsafeTemp(st.temp, s)
                const vw = st.power && isUnsafeVoltage(st.voltage, s)
                return (
                  <div key={s.id} className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-slate-800/60">
                    <div className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: st.power ? s.color : "#334155" }} />
                    <span className="text-[11px] font-bold text-slate-300 w-16 shrink-0">{s.jp}</span>
                    <span className={`text-[9px] px-1.5 py-0.5 rounded-md font-bold shrink-0 ${
                      st.status === "running"  ? "bg-green-900/60 text-green-300" :
                      st.status === "cleaning" ? "bg-cyan-900/60 text-cyan-300" :
                      st.status === "done"     ? "bg-blue-900/60 text-blue-300" :
                      "bg-slate-700 text-slate-400"
                    }`}>{st.status.toUpperCase()}</span>
                    <span className="text-[10px] text-slate-500 flex-1 text-right font-mono">
                      {Math.round(st.temp)}°C
                      {st.status === "cleaning" ? ` · 🧹 ${Math.round(st.cleaningProgress)}%` : ` · ${fmtTime(st.timeLeft)}`}
                    </span>
                    {(tw || vw) && <AlertTriangle size={10} className="text-yellow-400 animate-pulse shrink-0" />}
                  </div>
                )
              })}
            </div>
          </div>

          {/* Event log */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col min-h-0">
            <p className="text-[9px] font-mono text-slate-500 uppercase tracking-[0.15em] mb-3 flex items-center gap-1.5 shrink-0">
              <Clock size={10} /> Event Log
            </p>
            <div className="flex-1 space-y-1 overflow-y-auto scada-log-scroll">
              {logs.map((log, i) => (
                <div key={i} className={`text-[10px] font-mono flex gap-2 px-2 py-1.5 rounded-lg ${
                  log.type === "warn" ? "bg-yellow-950/40 text-yellow-300" :
                  log.type === "ok"   ? "bg-green-950/40 text-green-300" :
                  "text-slate-400"
                }`}>
                  <span className="text-slate-600 shrink-0">{log.time}</span>
                  <span>{log.msg}</span>
                </div>
              ))}
            </div>
          </div>

        </div>

        <p className="text-center text-[9px] text-slate-700 font-mono pb-1 shrink-0">
          💡 Click any station to expand its control panel · After each process, auto-cleaning triggers automatically
        </p>
      </div>
    </div>
  )
}
