import { useState, useEffect, useRef, useCallback } from "react"
import { motion, AnimatePresence } from "framer-motion"
import {
  Power, Thermometer, Timer, Zap, Droplets, AlertTriangle,
  Play, Square, RotateCcw, Activity, CheckCircle2, XCircle, Clock
} from "lucide-react"

// ────────────────────────────────────────────
// Types
// ────────────────────────────────────────────
type StationStatus = "idle" | "running" | "done" | "error"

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
  filterDirty: number  // 0-100
}

interface Station {
  id: string
  jp: string
  romaji: string
  en: string
  color: string
  liquidColor: string
  hasElectric: boolean
  hasFilter: boolean
  defaultTemp: number
  defaultTime: number
  defaultVoltage: number
  safeTemp: [number, number]
  safeVoltage: [number, number]
  icon: string
}

// ────────────────────────────────────────────
// Config
// ────────────────────────────────────────────
const STATIONS: Station[] = [
  { id: "dasshi",    jp: "脱脂",     romaji: "Dasshi",       en: "Degreasing",             color: "#8b5cf6", liquidColor: "#7c3aed40", hasElectric: false, hasFilter: true,  defaultTemp: 70, defaultTime: 300, defaultVoltage: 0,  safeTemp: [60, 80],  safeVoltage: [0, 0]   },
  { id: "denkai",    jp: "電解脱脂", romaji: "Denkai Dasshi", en: "Electrolytic Degreasing", color: "#6366f1", liquidColor: "#4f46e540", hasElectric: true,  hasFilter: true,  defaultTemp: 60, defaultTime: 180, defaultVoltage: 6,  safeTemp: [50, 70],  safeVoltage: [4, 8]   },
  { id: "sansen",    jp: "酸洗い",   romaji: "Sansen",        en: "Acid Pickling",          color: "#ef4444", liquidColor: "#dc262640", hasElectric: false, hasFilter: false, defaultTemp: 25, defaultTime: 120, defaultVoltage: 0,  safeTemp: [18, 35],  safeVoltage: [0, 0]   },
  { id: "kasseika",  jp: "活性化",   romaji: "Kasseika",      en: "Activation",             color: "#f59e0b", liquidColor: "#d9770640", hasElectric: false, hasFilter: false, defaultTemp: 25, defaultTime: 60,  defaultVoltage: 0,  safeTemp: [18, 35],  safeVoltage: [0, 0]   },
  { id: "irodzuke",  jp: "色付け",   romaji: "Irodzuke",      en: "Plating",                color: "#10b981", liquidColor: "#05966940", hasElectric: true,  hasFilter: true,  defaultTemp: 50, defaultTime: 600, defaultVoltage: 12, safeTemp: [40, 65],  safeVoltage: [6, 18]  },
  { id: "shiage",    jp: "仕上げ",   romaji: "Shiage",        en: "Finishing",              color: "#0ea5e9", liquidColor: "#0284c740", hasElectric: false, hasFilter: true,  defaultTemp: 30, defaultTime: 120, defaultVoltage: 0,  safeTemp: [20, 40],  safeVoltage: [0, 0]   },
  { id: "drying",    jp: "乾燥",     romaji: "Kanso",         en: "Drying",                 color: "#f97316", liquidColor: "transparent", hasElectric: false, hasFilter: false, defaultTemp: 70, defaultTime: 180, defaultVoltage: 0, safeTemp: [60, 90], safeVoltage: [0, 0]  },
]

const initStation = (s: Station): StationState => ({
  power: false,
  heater: false,
  filter: s.hasFilter,
  temp: 25,
  targetTemp: s.defaultTemp,
  voltage: s.defaultVoltage,
  current: s.defaultVoltage / 5,
  timeLeft: s.defaultTime,
  totalTime: s.defaultTime,
  timerRunning: false,
  status: "idle",
  filterDirty: 0,
})

// ────────────────────────────────────────────
// Helpers
// ────────────────────────────────────────────
function fmtTime(s: number) {
  const m = Math.floor(s / 60)
  const sec = s % 60
  return `${m.toString().padStart(2, "0")}:${sec.toString().padStart(2, "00")}`
}

function isUnsafeTemp(t: number, station: Station) {
  return t < station.safeTemp[0] || t > station.safeTemp[1]
}

function isUnsafeVoltage(v: number, station: Station) {
  if (!station.hasElectric) return false
  return v < station.safeVoltage[0] || v > station.safeVoltage[1]
}

// ────────────────────────────────────────────
// BubbleCanvas: shows bubble animation inside tank
// ────────────────────────────────────────────
function BubbleCanvas({ active, color }: { active: boolean; color: string }) {
  if (!active) return null
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {Array.from({ length: 6 }, (_, i) => (
        <motion.div
          key={i}
          className="absolute rounded-full opacity-60"
          style={{ width: 4 + i * 2, height: 4 + i * 2, backgroundColor: color, left: `${10 + i * 15}%`, bottom: "10%" }}
          animate={{ y: [0, -(40 + i * 10)], opacity: [0.6, 0] }}
          transition={{ duration: 1.5 + i * 0.3, repeat: Infinity, delay: i * 0.25 }}
        />
      ))}
    </div>
  )
}

// ────────────────────────────────────────────
// ElectricBolt: ion movement animation
// ────────────────────────────────────────────
function ElectricFlow({ active, color }: { active: boolean; color: string }) {
  if (!active) return null
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {Array.from({ length: 4 }, (_, i) => (
        <motion.div
          key={i}
          className="absolute rounded-full text-[7px] flex items-center justify-center font-bold text-white"
          style={{ width: 16, height: 16, backgroundColor: color, left: "20%", top: `${20 + i * 18}%` }}
          animate={{ x: [0, 40, 0] }}
          transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.3 }}
        >
          +
        </motion.div>
      ))}
    </div>
  )
}

// ────────────────────────────────────────────
// SteamEffect
// ────────────────────────────────────────────
function SteamEffect({ active }: { active: boolean }) {
  if (!active) return null
  return (
    <div className="absolute -top-6 left-0 right-0 flex justify-around pointer-events-none overflow-visible">
      {[0, 1, 2].map(i => (
        <motion.div
          key={i}
          className="w-1.5 rounded-full bg-white/30"
          style={{ height: 16 }}
          animate={{ y: [0, -16], opacity: [0.5, 0], scaleX: [1, 2] }}
          transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.4 }}
        />
      ))}
    </div>
  )
}

// ────────────────────────────────────────────
// MachineStation component
// ────────────────────────────────────────────
function MachineStation({
  station,
  state,
  isActive,
  onUpdate,
  itemHere,
}: {
  station: Station
  state: StationState
  isActive: boolean
  itemHere: boolean
  onUpdate: (patch: Partial<StationState>) => void
}) {
  const [expanded, setExpanded] = useState(false)

  const statusColor: Record<StationStatus, string> = {
    idle: "bg-slate-500",
    running: "bg-green-500 shadow-[0_0_8px_2px_#22c55e]",
    done: "bg-blue-500",
    error: "bg-red-500 shadow-[0_0_8px_2px_#ef4444]",
  }

  const statusLabel: Record<StationStatus, string> = {
    idle: "IDLE", running: "RUN", done: "DONE", error: "ERR"
  }

  const tempWarning = isUnsafeTemp(state.temp, station)
  const voltWarning = isUnsafeVoltage(state.voltage, station)
  const hasWarning = (tempWarning || voltWarning || (!state.filter && station.hasFilter && state.power))

  return (
    <div className={`flex-shrink-0 w-44 transition-all duration-300 ${isActive ? "scale-105" : ""}`}>
      {/* Tank body */}
      <div
        className={`relative rounded-xl border-2 overflow-visible transition-all duration-300 cursor-pointer ${
          isActive ? "shadow-[0_0_20px_4px_" + station.color + "60]" : ""
        }`}
        style={{ borderColor: state.power ? station.color : "#334155", backgroundColor: "#0f172a" }}
        onClick={() => setExpanded(e => !e)}
      >
        {/* Station header */}
        <div className="px-3 pt-2 pb-1 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-white leading-tight">{station.jp}</p>
            <p className="text-[9px] text-slate-500 leading-tight">{station.romaji}</p>
          </div>
          <div className="flex items-center gap-1">
            {hasWarning && <AlertTriangle size={10} className="text-yellow-400 animate-pulse" />}
            <div className={`w-2.5 h-2.5 rounded-full ${statusColor[state.status]}`} />
          </div>
        </div>

        {/* Tank liquid */}
        <div className="mx-2 mb-2 rounded-lg overflow-hidden relative" style={{ height: 80 }}>
          {station.id !== "drying" ? (
            <div className="absolute inset-0" style={{
              background: !state.filter && station.hasFilter
                ? "rgba(120,80,20,0.5)"
                : state.power
                  ? station.liquidColor.replace("40", "60")
                  : "#1e293b"
            }}>
              {/* Liquid level animation */}
              <motion.div
                className="absolute bottom-0 left-0 right-0"
                style={{ backgroundColor: state.power ? station.liquidColor : "#1e293b30" }}
                animate={{ height: state.power ? "90%" : "60%" }}
                transition={{ duration: 1 }}
              />
              <BubbleCanvas active={state.power && state.timerRunning} color={station.color} />
              <ElectricFlow active={station.hasElectric && state.power && state.timerRunning} color={station.color} />
              <SteamEffect active={state.heater && state.temp > 50} />
            </div>
          ) : (
            /* Drying oven */
            <div className="absolute inset-0 rounded-lg flex items-center justify-center" style={{ backgroundColor: state.power ? "#7c2d1240" : "#1e293b" }}>
              {state.power && (
                <>
                  {[0, 1, 2].map(i => (
                    <motion.div key={i}
                      className="absolute w-full h-0.5 opacity-30"
                      style={{ backgroundColor: "#f97316", top: `${25 + i * 25}%` }}
                      animate={{ opacity: [0.2, 0.6, 0.2] }}
                      transition={{ duration: 1.5, repeat: Infinity, delay: i * 0.4 }}
                    />
                  ))}
                </>
              )}
            </div>
          )}

          {/* Item being processed */}
          {itemHere && (
            <motion.div
              className="absolute bottom-2 left-1/2 -translate-x-1/2 w-10 h-8 rounded shadow-lg"
              style={{ backgroundColor: state.power ? "#94a3b880" : "#475569" }}
              animate={{ y: state.timerRunning ? [0, -2, 0] : 0 }}
              transition={{ duration: 1.5, repeat: Infinity }}
            />
          )}
        </div>

        {/* Quick stats */}
        <div className="px-2 pb-2 flex gap-1 flex-wrap">
          <span className="text-[9px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 flex items-center gap-0.5">
            <Thermometer size={8} />{Math.round(state.temp)}°
          </span>
          {station.hasElectric && (
            <span className="text-[9px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 flex items-center gap-0.5">
              <Zap size={8} />{state.voltage}V
            </span>
          )}
          <span className={`text-[9px] px-1.5 py-0.5 rounded font-mono font-bold ${state.timerRunning ? "bg-green-900 text-green-300" : "bg-slate-800 text-slate-400"}`}>
            {fmtTime(state.timeLeft)}
          </span>
        </div>

        {/* Status bar */}
        <div className="px-2 pb-2">
          <div className="w-full h-1 rounded-full bg-slate-800">
            <motion.div
              className="h-full rounded-full"
              style={{ backgroundColor: station.color }}
              animate={{ width: `${((state.totalTime - state.timeLeft) / state.totalTime) * 100}%` }}
            />
          </div>
        </div>

        {/* Power indicator */}
        <div className="absolute top-1.5 right-8">
          <motion.div
            className="w-1.5 h-1.5 rounded-full"
            style={{ backgroundColor: state.power ? station.color : "#334155" }}
            animate={{ opacity: state.power ? [1, 0.5, 1] : 1 }}
            transition={{ duration: 2, repeat: state.power ? Infinity : 0 }}
          />
        </div>
      </div>

      {/* Expanded control panel */}
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ opacity: 0, y: -8, height: 0 }}
            animate={{ opacity: 1, y: 0, height: "auto" }}
            exit={{ opacity: 0, y: -8, height: 0 }}
            className="mt-2 rounded-xl border border-slate-700 bg-slate-900 p-3 space-y-3 overflow-hidden z-50 relative"
          >
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Control Panel</p>

            {/* Power */}
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-slate-300 flex items-center gap-1"><Power size={10} /> Power</span>
              <button
                onClick={(e) => { e.stopPropagation(); onUpdate({ power: !state.power, status: !state.power ? "idle" : "idle" }) }}
                className={`w-10 h-5 rounded-full transition-all relative ${state.power ? "bg-green-500" : "bg-slate-600"}`}
              >
                <div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all ${state.power ? "left-5" : "left-0.5"}`} />
              </button>
            </div>

            {/* Heater */}
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-slate-300 flex items-center gap-1"><Thermometer size={10} /> Heater</span>
              <button
                onClick={(e) => { e.stopPropagation(); onUpdate({ heater: !state.heater }) }}
                className={`w-10 h-5 rounded-full transition-all relative ${state.heater ? "bg-orange-500" : "bg-slate-600"}`}
              >
                <div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all ${state.heater ? "left-5" : "left-0.5"}`} />
              </button>
            </div>

            {/* Filter */}
            {station.hasFilter && (
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-slate-300 flex items-center gap-1"><Droplets size={10} /> Filter</span>
                <button
                  onClick={(e) => { e.stopPropagation(); onUpdate({ filter: !state.filter }) }}
                  className={`w-10 h-5 rounded-full transition-all relative ${state.filter ? "bg-cyan-500" : "bg-slate-600"}`}
                >
                  <div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all ${state.filter ? "left-5" : "left-0.5"}`} />
                </button>
              </div>
            )}

            {/* Temperature target */}
            <div className="space-y-1">
              <div className="flex justify-between">
                <span className="text-[10px] text-slate-400">Target Temp</span>
                <span className={`text-[10px] font-bold ${tempWarning ? "text-red-400" : "text-orange-300"}`}>{state.targetTemp}°C</span>
              </div>
              <input type="range" min="20" max="100" value={state.targetTemp}
                onClick={e => e.stopPropagation()}
                onChange={(e) => onUpdate({ targetTemp: parseInt(e.target.value) })}
                className="w-full h-1 accent-orange-400" />
            </div>

            {/* Voltage / Current */}
            {station.hasElectric && (
              <div className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-[10px] text-slate-400">Voltage</span>
                  <span className={`text-[10px] font-bold ${voltWarning ? "text-red-400" : "text-yellow-300"}`}>{state.voltage} V</span>
                </div>
                <input type="range" min="0" max="24" step="0.5" value={state.voltage}
                  onClick={e => e.stopPropagation()}
                  onChange={(e) => onUpdate({ voltage: parseFloat(e.target.value), current: parseFloat(e.target.value) / 5 })}
                  className="w-full h-1 accent-yellow-400" />
              </div>
            )}

            {/* Process time */}
            <div className="space-y-1">
              <div className="flex justify-between">
                <span className="text-[10px] text-slate-400">Process Time</span>
                <span className="text-[10px] font-bold text-blue-300">{state.totalTime}s</span>
              </div>
              <input type="range" min="10" max="900" step="10" value={state.totalTime}
                onClick={e => e.stopPropagation()}
                onChange={(e) => { const t = parseInt(e.target.value); onUpdate({ totalTime: t, timeLeft: t }) }}
                className="w-full h-1 accent-blue-400" />
            </div>

            {/* Timer controls */}
            <div className="flex gap-1.5 pt-1">
              <button
                onClick={(e) => { e.stopPropagation(); onUpdate({ timerRunning: !state.timerRunning, status: !state.timerRunning ? "running" : "idle" }) }}
                disabled={!state.power}
                className={`flex-1 flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg text-[10px] font-bold transition-all disabled:opacity-40 ${state.timerRunning ? "bg-red-600 text-white" : "bg-green-600 text-white"}`}
              >
                {state.timerRunning ? <><Square size={9} /> Stop</> : <><Play size={9} /> Start</>}
              </button>
              <button
                onClick={(e) => { e.stopPropagation(); onUpdate({ timeLeft: state.totalTime, timerRunning: false, status: "idle" }) }}
                className="px-2 py-1.5 rounded-lg bg-slate-700 text-slate-300 text-[10px] font-bold hover:bg-slate-600"
              >
                <RotateCcw size={9} />
              </button>
            </div>

            {/* Warnings */}
            {tempWarning && (
              <div className="flex items-center gap-1 p-1.5 bg-red-900/40 rounded-lg border border-red-700">
                <AlertTriangle size={9} className="text-red-400 shrink-0" />
                <span className="text-[9px] text-red-300">温度異常 / Temperature out of range!</span>
              </div>
            )}
            {voltWarning && (
              <div className="flex items-center gap-1 p-1.5 bg-yellow-900/40 rounded-lg border border-yellow-700">
                <AlertTriangle size={9} className="text-yellow-400 shrink-0" />
                <span className="text-[9px] text-yellow-300">電圧異常 / Voltage out of range!</span>
              </div>
            )}
            {!state.filter && station.hasFilter && state.power && (
              <div className="flex items-center gap-1 p-1.5 bg-orange-900/40 rounded-lg border border-orange-700">
                <AlertTriangle size={9} className="text-orange-400 shrink-0" />
                <span className="text-[9px] text-orange-300">フィルターOFF / Liquid contamination!</span>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

// ────────────────────────────────────────────
// Log entry
// ────────────────────────────────────────────
interface LogEntry { time: string; msg: string; type: "info" | "warn" | "error" | "ok" }

// ────────────────────────────────────────────
// Main ProductionLane page
// ────────────────────────────────────────────
export default function ProductionLane() {
  const [stationStates, setStationStates] = useState<Record<string, StationState>>(
    () => Object.fromEntries(STATIONS.map(s => [s.id, initStation(s)]))
  )
  const [itemPosition, setItemPosition] = useState<number>(-1) // index in STATIONS, -1 = loading
  const [itemLoaded, setItemLoaded] = useState(false)
  const [partName, setPartName] = useState("PART-001")
  const [logs, setLogs] = useState<LogEntry[]>([
    { time: "00:00", msg: "システム待機中 / System standby", type: "info" }
  ])
  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const addLog = useCallback((msg: string, type: LogEntry["type"] = "info") => {
    const now = new Date()
    const time = `${now.getHours().toString().padStart(2,"0")}:${now.getMinutes().toString().padStart(2,"0")}:${now.getSeconds().toString().padStart(2,"0")}`
    setLogs(l => [{ time, msg, type }, ...l].slice(0, 40))
  }, [])

  const updateStation = useCallback((id: string, patch: Partial<StationState>) => {
    setStationStates(prev => ({ ...prev, [id]: { ...prev[id], ...patch } }))
  }, [])

  // Simulation tick — temperature physics + timer countdown
  useEffect(() => {
    tickRef.current = setInterval(() => {
      setStationStates(prev => {
        const next = { ...prev }
        STATIONS.forEach(s => {
          const st = prev[s.id]
          if (!st.power) return

          // Temperature physics
          let newTemp = st.temp
          if (st.heater && newTemp < st.targetTemp) {
            newTemp = Math.min(st.targetTemp, newTemp + 0.5)
          } else if (!st.heater && newTemp > 25) {
            newTemp = Math.max(25, newTemp - 0.3)
          }

          // Filter dirty accumulation
          let filterDirty = st.filterDirty
          if (!st.filter && st.timerRunning) {
            filterDirty = Math.min(100, filterDirty + 0.2)
          } else if (st.filter) {
            filterDirty = Math.max(0, filterDirty - 0.1)
          }

          // Timer countdown
          let timeLeft = st.timeLeft
          let timerRunning = st.timerRunning
          let status = st.status

          if (timerRunning && timeLeft > 0) {
            timeLeft -= 1
            if (timeLeft <= 0) {
              timeLeft = 0
              timerRunning = false
              status = "done"
            }
          }

          // Temp warning detection — log once at crossing
          const wasUnsafe = isUnsafeTemp(st.temp, s)
          const nowUnsafe = isUnsafeTemp(newTemp, s)

          next[s.id] = { ...st, temp: newTemp, timeLeft, timerRunning, status, filterDirty }

          if (!wasUnsafe && nowUnsafe) {
            addLog(`⚠ ${s.jp} 温度異常 ${Math.round(newTemp)}°C`, "warn")
          }
          if (status === "done" && st.status !== "done") {
            addLog(`✅ ${s.jp} 完了 / Completed`, "ok")
          }
        })
        return next
      })
    }, 1000)

    return () => { if (tickRef.current) clearInterval(tickRef.current) }
  }, [addLog])

  const loadItem = () => {
    setItemLoaded(true)
    setItemPosition(-1)
    addLog(`📦 ${partName} ロード完了 / Item loaded`, "info")
  }

  const advanceItem = () => {
    setItemPosition(prev => {
      const next = prev + 1
      if (next >= STATIONS.length) {
        addLog(`🏁 ${partName} 全工程完了 / All processes complete!`, "ok")
        setItemLoaded(false)
        return -1
      }
      addLog(`→ ${partName} : ${STATIONS[next].jp} へ移動`, "info")
      return next
    })
  }

  const powerAllOn = () => {
    STATIONS.forEach(s => {
      updateStation(s.id, { power: true, heater: true, filter: s.hasFilter, status: "idle" })
    })
    addLog("⚡ 全機器 電源ON / All stations powered ON", "ok")
  }

  const powerAllOff = () => {
    STATIONS.forEach(s => {
      updateStation(s.id, { power: false, heater: false, timerRunning: false, status: "idle" })
    })
    addLog("🔴 全機器 停止 / All stations powered OFF", "warn")
  }

  const startAllTimers = () => {
    STATIONS.forEach(s => {
      const st = stationStates[s.id]
      if (st.power) updateStation(s.id, { timerRunning: true, status: "running" })
    })
    addLog("▶ 全工程 タイマー開始 / All timers started", "info")
  }

  // Stats
  const runningCount = STATIONS.filter(s => stationStates[s.id].status === "running").length
  const doneCount = STATIONS.filter(s => stationStates[s.id].status === "done").length
  const errorCount = STATIONS.filter(s => {
    const st = stationStates[s.id]
    return (st.power && isUnsafeTemp(st.temp, STATIONS.find(x => x.id === s.id)!)) ||
           (st.power && isUnsafeVoltage(st.voltage, STATIONS.find(x => x.id === s.id)!))
  }).length

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      {/* Header bar */}
      <div className="bg-slate-900 border-b border-slate-800 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse shadow-[0_0_6px_2px_#4ade80]" />
          <span className="font-mono font-bold text-green-400 text-sm tracking-widest">ELECTROSIM SCADA v2.0</span>
          <span className="text-slate-500 text-xs font-mono">めっき生産ライン / Plating Production Lane</span>
        </div>
        <div className="flex items-center gap-4 text-xs font-mono">
          <span className="flex items-center gap-1 text-green-400"><Activity size={11} /> RUN: {runningCount}</span>
          <span className="flex items-center gap-1 text-blue-400"><CheckCircle2 size={11} /> DONE: {doneCount}</span>
          {errorCount > 0 && <span className="flex items-center gap-1 text-red-400 animate-pulse"><XCircle size={11} /> WARN: {errorCount}</span>}
        </div>
      </div>

      <div className="p-4 space-y-4">
        {/* Master controls */}
        <div className="flex flex-wrap items-center gap-2 bg-slate-900 border border-slate-800 rounded-xl px-4 py-3">
          <span className="text-[11px] font-mono text-slate-500 uppercase tracking-wider mr-2">Master Control</span>
          <button onClick={powerAllOn} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-green-600 hover:bg-green-500 text-white text-xs font-bold">
            <Power size={12} /> ALL ON
          </button>
          <button onClick={powerAllOff} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-700 hover:bg-red-600 text-white text-xs font-bold">
            <Power size={12} /> ALL OFF
          </button>
          <button onClick={startAllTimers} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold">
            <Play size={12} /> START ALL
          </button>

          <div className="flex-1" />

          {/* Item loader */}
          <div className="flex items-center gap-2 border-l border-slate-700 pl-3">
            <span className="text-[11px] text-slate-400 font-mono">ITEM:</span>
            <input
              value={partName}
              onChange={e => setPartName(e.target.value)}
              className="bg-slate-800 border border-slate-600 rounded-lg px-2 py-1 text-xs font-mono text-green-300 w-28 focus:outline-none focus:border-green-500"
            />
            <button
              onClick={loadItem}
              disabled={itemLoaded}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold disabled:opacity-40"
            >
              Load
            </button>
            {itemLoaded && (
              <button
                onClick={advanceItem}
                className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
              >
                → Advance
              </button>
            )}
          </div>
        </div>

        {/* Production Lane */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 overflow-x-auto">
          <div className="text-[10px] font-mono text-slate-500 mb-3 uppercase tracking-widest">Production Flow</div>

          {/* Conveyor + Stations */}
          <div className="flex items-end gap-1 min-w-max">
            {/* Loading bay */}
            <div className="flex-shrink-0 w-28 text-center">
              <div className="rounded-xl border-2 border-dashed border-slate-700 bg-slate-800/50 h-28 flex flex-col items-center justify-center mb-2">
                {itemLoaded && itemPosition === -1 ? (
                  <motion.div
                    className="w-10 h-8 rounded bg-slate-400 shadow-lg"
                    animate={{ y: [0, -4, 0] }}
                    transition={{ duration: 2, repeat: Infinity }}
                  />
                ) : (
                  <div className="text-slate-600 text-2xl">📦</div>
                )}
              </div>
              <p className="text-[10px] text-slate-500 font-mono">LOAD</p>
              <p className="text-[9px] text-slate-600">入荷</p>
            </div>

            {/* Arrow */}
            <div className="flex-shrink-0 text-slate-700 text-lg mb-14 font-bold">→</div>

            {/* Stations */}
            {STATIONS.map((station, idx) => (
              <div key={station.id} className="flex items-end gap-1">
                <MachineStation
                  station={station}
                  state={stationStates[station.id]}
                  isActive={itemPosition === idx}
                  itemHere={itemPosition === idx && itemLoaded}
                  onUpdate={(patch) => updateStation(station.id, patch)}
                />
                {idx < STATIONS.length - 1 && (
                  <div className={`flex-shrink-0 mb-14 text-lg font-bold transition-colors ${
                    itemPosition > idx ? "text-green-500" : "text-slate-700"
                  }`}>→</div>
                )}
              </div>
            ))}

            {/* Unload */}
            <div className="flex-shrink-0 text-slate-700 text-lg mb-14 font-bold">→</div>
            <div className="flex-shrink-0 w-28 text-center">
              <div className="rounded-xl border-2 border-dashed border-emerald-900 bg-emerald-950/30 h-28 flex flex-col items-center justify-center mb-2">
                {doneCount === STATIONS.length ? (
                  <CheckCircle2 size={24} className="text-emerald-400" />
                ) : (
                  <div className="text-slate-600 text-2xl">🏭</div>
                )}
              </div>
              <p className="text-[10px] text-slate-500 font-mono">UNLOAD</p>
              <p className="text-[9px] text-slate-600">完成品</p>
            </div>
          </div>
        </div>

        {/* Bottom panel: Station overview + Log */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Station summary table */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
            <div className="text-[10px] font-mono text-slate-500 mb-3 uppercase tracking-widest">System Status</div>
            <div className="space-y-1.5">
              {STATIONS.map(s => {
                const st = stationStates[s.id]
                const tempWarn = st.power && isUnsafeTemp(st.temp, s)
                const voltWarn = st.power && isUnsafeVoltage(st.voltage, s)
                return (
                  <div key={s.id} className="flex items-center gap-2 px-2 py-1.5 rounded-lg bg-slate-800/50 border border-slate-800">
                    <div className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: st.power ? s.color : "#334155" }} />
                    <span className="text-[11px] font-bold text-slate-300 w-16 shrink-0">{s.jp}</span>
                    <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold shrink-0 ${
                      st.status === "running" ? "bg-green-900 text-green-300" :
                      st.status === "done" ? "bg-blue-900 text-blue-300" :
                      st.status === "error" ? "bg-red-900 text-red-300" :
                      "bg-slate-700 text-slate-400"
                    }`}>{st.status.toUpperCase()}</span>
                    <span className="text-[10px] text-slate-500 flex-1 text-right font-mono">
                      {Math.round(st.temp)}°C | {fmtTime(st.timeLeft)}
                    </span>
                    {(tempWarn || voltWarn) && <AlertTriangle size={10} className="text-yellow-400 animate-pulse shrink-0" />}
                  </div>
                )
              })}
            </div>
          </div>

          {/* Event log */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
            <div className="text-[10px] font-mono text-slate-500 mb-3 uppercase tracking-widest flex items-center gap-2">
              <Clock size={10} /> Event Log
            </div>
            <div className="space-y-1 max-h-52 overflow-y-auto">
              {logs.map((log, i) => (
                <div key={i} className={`text-[10px] font-mono flex items-start gap-2 px-2 py-1 rounded ${
                  log.type === "error" ? "bg-red-950/50 text-red-300" :
                  log.type === "warn" ? "bg-yellow-950/50 text-yellow-300" :
                  log.type === "ok" ? "bg-green-950/50 text-green-300" :
                  "text-slate-400"
                }`}>
                  <span className="text-slate-600 shrink-0">{log.time}</span>
                  <span>{log.msg}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Help tip */}
        <div className="text-center text-[10px] text-slate-700 font-mono pb-2">
          💡 各ステーションをクリックすると詳細コントロールが展開されます / Click any station to expand its control panel
        </div>
      </div>
    </div>
  )
}
