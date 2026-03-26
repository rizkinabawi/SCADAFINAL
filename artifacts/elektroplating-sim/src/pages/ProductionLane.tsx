import { useState, useEffect, useRef, useCallback } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { useLocation } from "wouter"
import {
  Power, Thermometer, Zap, Droplets, AlertTriangle, Play, Square,
  RotateCcw, Activity, CheckCircle2, Clock, ChevronDown, X,
  Award, Sparkles, Settings, Download, History, ChevronRight,
  ChevronLeft, TriangleAlert, Info, TrendingUp, FlaskConical,
  PackageOpen, Calculator, Cpu, BarChart3, Lock, Unlock, Copy,
  Ruler, ArrowRight, Timer, Gauge, FastForward, Wind, Snowflake,
  Waves, Wrench, GaugeCircle, RefreshCw, Sliders
} from "lucide-react"
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, ReferenceLine, AreaChart, Area
} from "recharts"

// ════════════════════════════════════════════════════════════
// TYPES
// ════════════════════════════════════════════════════════════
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
  pH: number; usedTime: number
}
interface Station {
  id: string; jp: string; romaji: string; en: string
  color: string; liquidColor: string; liquidDirty: string
  hasElectric: boolean; hasFilter: boolean; hasDialog: boolean
  defaultTemp: number; defaultTime: number
  defaultVoltage: number; defaultCurrent: number
  safeTemp: [number, number]; safeVoltage: [number, number]
  optimalCurrent: [number, number]; basePH: number
}
interface PlatingResult {
  thickness: number; qualityScore: number; status: Quality
  details: string[]; voltage: number; current: number; time: number
}
interface PayloadConfig {
  partType: string; surfaceArea: number; targetThickness: number
  currentEfficiency: number; platingRate: number; quantity: number
  material: string
}
interface CalcOutcome {
  totalSurfaceArea: number; estimatedTime: number
  suggestedCurrent: number; voltageMin: number; voltageMax: number
  totalCharge: number; currentDensity: number; mass: number
}
interface JobRecord {
  id: string; date: string; partType: string; material: string
  plateColor: PlateColor; targetThickness: number; quantity: number
  calcResult: CalcOutcome | null; qualityResult: PlatingResult | null
}
interface LogEntry { time: string; msg: string; type: "info"|"warn"|"ok" }
interface ThickPt   { t: number; μm: number; target: number }

// ════════════════════════════════════════════════════════════
// CONSTANTS
// ════════════════════════════════════════════════════════════
const F_CONST = 96485 // Faraday constant C/mol

const METAL_PROPS: Record<string, { rho:number; M:number; n:number; label:string; color:string }> = {
  nickel: { rho:8.908, M:58.693, n:2, label:"Nickel / ニッケル",  color:"#64748b" },
  gold:   { rho:19.32, M:196.97, n:1, label:"Gold / 金",          color:"#f59e0b" },
  chrome: { rho:7.19,  M:52.00,  n:3, label:"Chrome / クロム",    color:"#94a3b8" },
  zinc:   { rho:7.133, M:65.38,  n:2, label:"Zinc / 亜鉛",        color:"#6b7280" },
  copper: { rho:8.96,  M:63.546, n:2, label:"Copper / 銅",        color:"#ea580c" },
  silver: { rho:10.49, M:107.87, n:1, label:"Silver / 銀",        color:"#cbd5e1" },
}

const PART_TYPES = [
  "Hex Nut / ナット", "Bolt / ボルト", "Bracket / ブラケット",
  "Washer / ワッシャー", "Gear / ギア", "Shaft / シャフト",
  "Plate / プレート", "Custom / カスタム"
]

const STATIONS: Station[] = [
  { id:"dasshi",   jp:"脱脂",     romaji:"Dasshi",       en:"Degreasing",
    color:"#8b5cf6", liquidColor:"#7c3aed50", liquidDirty:"#78350f60",
    hasElectric:false, hasFilter:true,  hasDialog:false,
    defaultTemp:70, defaultTime:300, defaultVoltage:0, defaultCurrent:0,
    safeTemp:[60,80], safeVoltage:[0,0], optimalCurrent:[0,0], basePH:11.5 },
  { id:"denkai",   jp:"電解脱脂", romaji:"Denkai Dasshi", en:"Electro-Degreasing",
    color:"#6366f1", liquidColor:"#4f46e550", liquidDirty:"#1e1b4b60",
    hasElectric:true, hasFilter:true, hasDialog:true,
    defaultTemp:60, defaultTime:180, defaultVoltage:6, defaultCurrent:2,
    safeTemp:[50,70], safeVoltage:[4,8], optimalCurrent:[1,4], basePH:12.5 },
  { id:"sansen",   jp:"酸洗",     romaji:"Sansen",       en:"Acid Pickling",
    color:"#ef4444", liquidColor:"#dc262650", liquidDirty:"#fca5a5",
    hasElectric:false, hasFilter:false, hasDialog:false,
    defaultTemp:25, defaultTime:120, defaultVoltage:0, defaultCurrent:0,
    safeTemp:[18,35], safeVoltage:[0,0], optimalCurrent:[0,0], basePH:1.0 },
  { id:"mekki",    jp:"めっき",   romaji:"Mekki",        en:"Electroplating",
    color:"#10b981", liquidColor:"#05966950", liquidDirty:"#064e3b60",
    hasElectric:true, hasFilter:true, hasDialog:true,
    defaultTemp:50, defaultTime:600, defaultVoltage:12, defaultCurrent:3,
    safeTemp:[40,65], safeVoltage:[6,18], optimalCurrent:[1.5,5], basePH:4.5 },
  { id:"kasseika", jp:"活性化",   romaji:"Kasseika",     en:"Activation",
    color:"#f59e0b", liquidColor:"#d9770650", liquidDirty:"#92400e60",
    hasElectric:false, hasFilter:false, hasDialog:false,
    defaultTemp:25, defaultTime:60, defaultVoltage:0, defaultCurrent:0,
    safeTemp:[18,35], safeVoltage:[0,0], optimalCurrent:[0,0], basePH:4.0 },
  { id:"irodzuke", jp:"色付け",   romaji:"Irodzuke",     en:"Coloring",
    color:"#ec4899", liquidColor:"#db277750", liquidDirty:"#831843",
    hasElectric:false, hasFilter:true, hasDialog:false,
    defaultTemp:45, defaultTime:240, defaultVoltage:0, defaultCurrent:0,
    safeTemp:[35,55], safeVoltage:[0,0], optimalCurrent:[0,0], basePH:6.0 },
  { id:"shiage",   jp:"仕上げ",   romaji:"Shiage",       en:"Finishing",
    color:"#0ea5e9", liquidColor:"#0284c750", liquidDirty:"#0c4a6e60",
    hasElectric:false, hasFilter:true, hasDialog:false,
    defaultTemp:30, defaultTime:120, defaultVoltage:0, defaultCurrent:0,
    safeTemp:[20,40], safeVoltage:[0,0], optimalCurrent:[0,0], basePH:7.0 },
  { id:"drying",   jp:"乾燥",     romaji:"Kanso",        en:"Drying",
    color:"#f97316", liquidColor:"transparent", liquidDirty:"transparent",
    hasElectric:false, hasFilter:false, hasDialog:false,
    defaultTemp:70, defaultTime:180, defaultVoltage:0, defaultCurrent:0,
    safeTemp:[60,90], safeVoltage:[0,0], optimalCurrent:[0,0], basePH:-1 },
]

const PLATE_COLORS: Record<PlateColor, { label:string; color:string; gradient:string }> = {
  gold:   { label:"Gold / 金",          color:"#f59e0b", gradient:"from-yellow-300 via-amber-400 to-yellow-600" },
  chrome: { label:"Chrome / クロム",    color:"#94a3b8", gradient:"from-slate-200 via-slate-400 to-slate-600"   },
  black:  { label:"Black Nickel / 黒",  color:"#334155", gradient:"from-slate-700 via-slate-900 to-slate-800"   },
  custom: { label:"Custom / カスタム",  color:"#6366f1", gradient:"from-indigo-400 via-purple-500 to-pink-500"  },
}

const initStation = (s: Station): StationState => ({
  power:false, heater:false, filter:s.hasFilter,
  temp:25, targetTemp:s.defaultTemp,
  voltage:s.defaultVoltage, current:s.defaultCurrent,
  timeLeft:s.defaultTime, totalTime:s.defaultTime,
  timerRunning:false, status:"idle",
  filterDirty:0, cleaningProgress:0,
  pH:s.basePH, usedTime:0,
})

// ════════════════════════════════════════════════════════════
// HELPERS & ENGINES
// ════════════════════════════════════════════════════════════
const fmtTime = (s:number) =>
  `${String(Math.floor(s/60)).padStart(2,"0")}:${String(s%60).padStart(2,"0")}`
const isUnsafeTemp = (t:number, s:Station) => t < s.safeTemp[0] || t > s.safeTemp[1]
const isUnsafeVoltage = (v:number, s:Station) =>
  s.hasElectric && (v < s.safeVoltage[0] || v > s.safeVoltage[1])

function calcPayload(p: PayloadConfig): CalcOutcome {
  const metal = METAL_PROPS[p.material] ?? METAL_PROPS.nickel
  const totalArea = p.surfaceArea * p.quantity                  // cm²
  const timeS     = (p.targetThickness / p.platingRate) * 60   // seconds
  const volumeCm3 = (p.targetThickness * 1e-4) * totalArea     // cm³
  const massG     = volumeCm3 * metal.rho                      // grams
  const molesG    = massG / metal.M
  const charge    = molesG * metal.n * F_CONST                 // coulombs
  const eff       = p.currentEfficiency / 100
  const current   = charge / (timeS * eff)                     // amperes
  const densityADm2 = (current / totalArea) * 100              // A/dm²
  const vMin      = parseFloat((current * 0.3 + 0.5).toFixed(1))
  const vMax      = parseFloat((current * 0.8 + 2.0).toFixed(1))
  return {
    totalSurfaceArea: parseFloat(totalArea.toFixed(2)),
    estimatedTime:    Math.round(timeS),
    suggestedCurrent: parseFloat(current.toFixed(2)),
    voltageMin: vMin, voltageMax: vMax,
    totalCharge: parseFloat(charge.toFixed(1)),
    currentDensity: parseFloat(densityADm2.toFixed(2)),
    mass: parseFloat(massG.toFixed(3)),
  }
}

function calcPlatingResult(states: Record<string,StationState>): PlatingResult {
  const mekki   = states["mekki"]
  const denkai  = states["denkai"]
  const sansen  = states["sansen"]
  const mStation = STATIONS.find(s => s.id==="mekki")!
  const dStation = STATIONS.find(s => s.id==="denkai")!
  const processed = Math.max(mekki.totalTime - mekki.timeLeft, mekki.usedTime)
  const eff       = mekki.current >= 1.5 && mekki.current <= 5 ? 0.95 : 0.6
  const thickness = parseFloat(((mekki.current * processed * eff) / 100).toFixed(2))
  let score = 100; const details: string[] = []
  let tempFaults = 0
  STATIONS.forEach(s => { if (states[s.id].power && isUnsafeTemp(states[s.id].temp, s)) tempFaults++ })
  if (tempFaults > 0) { score -= tempFaults*8; details.push(`⚠ ${tempFaults} station(s) had temperature out of range`) }
  if (isUnsafeVoltage(denkai.voltage, dStation)) { score -= 12; details.push("⚠ Denkai Dasshi voltage out of safe range") }
  if (isUnsafeVoltage(mekki.voltage, mStation))  { score -= 15; details.push("⚠ めっき voltage out of safe range") }
  if (mekki.current < 1.5)      { score -= 20; details.push("⚠ めっき current too low → thin/incomplete coating") }
  else if (mekki.current > 5)   { score -= 20; details.push("⚠ めっき current too high → rough/burned surface") }
  else details.push("✓ めっき current within optimal range")
  if (sansen.status !== "completed" && sansen.status !== "cleaning")
    { score -= 15; details.push("⚠ 酸洗 not completed — adhesion may fail") }
  else details.push("✓ Surface preparation completed correctly")
  score = Math.max(0, Math.min(100, score))
  if (score >= 90) details.unshift("★ Excellent plating conditions")
  else if (score >= 70) details.unshift("✓ Good overall result")
  else if (score >= 40) details.unshift("⚠ Process deviations detected")
  else details.unshift("✗ Critical errors — poor adhesion likely")
  const status: Quality = score>=90?"Excellent":score>=70?"Good":score>=40?"Poor":"Failed"
  return { thickness, qualityScore:score, status, details,
    voltage:mekki.voltage, current:mekki.current, time:processed }
}

// ════════════════════════════════════════════════════════════
// ANIMATION SUB-COMPONENTS
// ════════════════════════════════════════════════════════════
function Bubbles({ active, color }:{ active:boolean; color:string }) {
  if (!active) return null
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {Array.from({length:7},(_,i) => (
        <motion.div key={i} className="absolute rounded-full"
          style={{ width:3+(i%3)*3, height:3+(i%3)*3, backgroundColor:color, opacity:.5, left:`${8+i*13}%`, bottom:"6%" }}
          animate={{ y:[0,-(30+i*9)], opacity:[.5,0] }}
          transition={{ duration:1.3+i*.25, repeat:Infinity, delay:i*.2 }} />
      ))}
    </div>
  )
}
function ElectricIons({ active, color }:{ active:boolean; color:string }) {
  if (!active) return null
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {Array.from({length:5},(_,i) => (
        <motion.div key={i}
          className="absolute w-4 h-4 rounded-full flex items-center justify-center text-[7px] font-black text-white"
          style={{ backgroundColor:color, top:`${12+i*18}%`, left:"10%" }}
          animate={{ x:[0,55,0] }}
          transition={{ duration:1.2, repeat:Infinity, delay:i*.2 }}>+</motion.div>
      ))}
    </div>
  )
}
function Steam({ active }:{ active:boolean }) {
  if (!active) return null
  return (
    <div className="absolute -top-7 left-0 right-0 flex justify-around pointer-events-none">
      {[0,1,2].map(i => (
        <motion.div key={i} className="w-1.5 h-5 rounded-full bg-white/20"
          animate={{ y:[0,-16], opacity:[.5,0], scaleX:[1,2] }}
          transition={{ duration:1.3, repeat:Infinity, delay:i*.4 }} />
      ))}
    </div>
  )
}
function WaterCleaning({ active, color, progress }:{ active:boolean; color:string; progress:number }) {
  if (!active) return null
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none flex items-center justify-center">
      {[0,1,2].map(i => (
        <motion.div key={i} className="absolute rounded-full border-2" style={{ borderColor:color }}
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
function TankItem({ present, color, shimmer }:{ present:boolean; color:string; shimmer?:boolean }) {
  return (
    <AnimatePresence>
      {present && (
        <motion.div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10"
          initial={{ y:-60, opacity:0, scaleX:.5 }}
          animate={{ y:0, opacity:1, scaleX:1 }}
          exit={{ y:40, opacity:0, scale:.4 }}
          transition={{ type:"spring", stiffness:260, damping:18 }}>
          <motion.div className="w-11 h-8 rounded-md shadow-xl relative overflow-hidden"
            style={{ backgroundColor:color+"90", border:`2px solid ${color}` }}
            animate={{ y:[0,-3,0] }} transition={{ duration:2, repeat:Infinity }}>
            <div className="absolute top-0 left-0 right-0 h-2 bg-white/20 rounded-t" />
            {shimmer && (
              <motion.div className="absolute inset-0 bg-white/20"
                animate={{ x:["-100%","150%"] }}
                transition={{ duration:1.8, repeat:Infinity, ease:"linear" }} />
            )}
          </motion.div>
          <motion.div className="absolute -bottom-1 left-1/2 -translate-x-1/2 rounded-full border border-white/30"
            initial={{ width:0, height:0, opacity:.9 }}
            animate={{ width:44, height:12, opacity:0 }}
            transition={{ duration:.55, ease:"easeOut" }} />
        </motion.div>
      )}
    </AnimatePresence>
  )
}

// Animated pipe connector between stations
function AnimatedPipe({ active, color, idx }:{ active:boolean; color:string; idx:number }) {
  return (
    <div className="flex-shrink-0 flex flex-col items-center justify-center mb-16 w-5">
      <div className="relative w-full h-3 rounded-full overflow-hidden"
        style={{ backgroundColor:"#1e293b", border:"1px solid #334155" }}>
        {active ? (
          <motion.div className="absolute h-full rounded-full w-1/3"
            style={{ backgroundColor:color, boxShadow:`0 0 6px ${color}` }}
            animate={{ x:["-100%","400%"] }}
            transition={{ duration:.7, repeat:Infinity, ease:"linear", delay:idx*.12 }} />
        ) : (
          <div className="w-full h-full opacity-10" style={{ backgroundColor:color }} />
        )}
      </div>
      {/* drip */}
      {active && (
        <motion.div className="w-1 h-1 rounded-full mt-0.5"
          style={{ backgroundColor:color }}
          animate={{ opacity:[0,1,0], y:[0,4,4] }}
          transition={{ duration:1.1, repeat:Infinity, delay:idx*.3 }} />
      )}
    </div>
  )
}

// ════════════════════════════════════════════════════════════
// COLOR SELECTOR — Phase 1
// ════════════════════════════════════════════════════════════
function ColorSelector({ onStart }:{ onStart:(c:PlateColor,hex:string)=>void }) {
  const [selected, setSelected] = useState<PlateColor>("gold")
  const [customHex, setCustomHex] = useState("#6366f1")
  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6">
      <motion.div className="max-w-lg w-full" initial={{ opacity:0, y:24 }} animate={{ opacity:1, y:0 }}>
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
            {(Object.entries(PLATE_COLORS) as [PlateColor, typeof PLATE_COLORS[PlateColor]][]).map(([id,info]) => (
              <button key={id} onClick={() => setSelected(id)}
                className={`p-4 rounded-xl border-2 text-left transition-all ${selected===id?"border-white/60 bg-white/5":"border-slate-700 hover:border-slate-500"}`}>
                <div className={`w-full h-10 rounded-lg bg-gradient-to-r ${info.gradient} mb-3`}>
                  {selected===id && (
                    <motion.div className="w-full h-full rounded-lg bg-white/20"
                      animate={{ opacity:[0,.4,0] }} transition={{ duration:1.5, repeat:Infinity }} />
                  )}
                </div>
                <span className="text-white font-semibold text-sm">{info.label}</span>
                {selected===id && <div className="w-1.5 h-1.5 rounded-full bg-green-400 mt-1" />}
              </button>
            ))}
          </div>
          {selected==="custom" && (
            <div className="flex items-center gap-3 p-3 bg-slate-800 rounded-xl">
              <label className="text-slate-300 text-sm">Custom color:</label>
              <input type="color" value={customHex} onChange={e => setCustomHex(e.target.value)}
                className="w-12 h-8 rounded cursor-pointer border-0 bg-transparent" />
              <span className="text-slate-400 font-mono text-sm">{customHex}</span>
            </div>
          )}
          <button onClick={() => onStart(selected, selected==="custom"?customHex:PLATE_COLORS[selected].color)}
            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-green-500 to-emerald-600 text-white font-bold text-sm hover:opacity-90 transition-opacity flex items-center justify-center gap-2">
            <Play size={16}/> Start Production Simulation / シミュレーション開始
          </button>
        </div>
      </motion.div>
    </div>
  )
}

// ════════════════════════════════════════════════════════════
// TOP INDICATOR PANEL
// ════════════════════════════════════════════════════════════
function TopIndicatorPanel({ stations, states }:{ stations:Station[]; states:Record<string,StationState> }) {
  const dot = (id:string) => {
    const s=states[id]; const st=stations.find(x=>x.id===id)!
    if (!s.power) return "bg-slate-700"
    if (isUnsafeTemp(s.temp,st)||(s.power&&isUnsafeVoltage(s.voltage,st))) return "bg-red-500 animate-pulse"
    if (s.status==="cleaning") return "bg-cyan-400 animate-pulse"
    if (s.status==="running")  return "bg-green-400 animate-pulse"
    if (s.status==="completed") return "bg-blue-400"
    return "bg-slate-500"
  }
  const border = (id:string) => {
    const s=states[id]; const st=stations.find(x=>x.id===id)!
    if (!s.power) return "border-slate-800 text-slate-600"
    if (isUnsafeTemp(s.temp,st)||(s.power&&isUnsafeVoltage(s.voltage,st))) return "border-red-900 text-red-400"
    if (s.status==="cleaning") return "border-cyan-900 text-cyan-400"
    if (s.status==="running")  return "border-green-900 text-green-400"
    if (s.status==="completed") return "border-blue-900 text-blue-400"
    return "border-slate-800 text-slate-400"
  }
  return (
    <div className="bg-slate-950 border-b border-slate-800 px-4 py-2 overflow-x-auto">
      <div className="flex gap-2 min-w-max">
        {stations.map(st => {
          const s=states[st.id]
          return (
            <div key={st.id} className={`flex-shrink-0 border rounded-xl px-3 py-2 min-w-[108px] transition-colors ${border(st.id)}`}>
              <div className="flex items-center gap-1.5 mb-1.5">
                <div className={`w-1.5 h-1.5 rounded-full ${dot(st.id)}`} />
                <span className="text-[9px] font-bold uppercase tracking-wider opacity-80">{st.jp}</span>
              </div>
              <div className="space-y-0.5">
                <div className="flex justify-between gap-2"><span className="text-[8px] opacity-50">pH</span>
                  <span className="text-[9px] font-mono font-bold">{st.basePH<0?"—":s.power?s.pH.toFixed(1):"—"}</span></div>
                <div className="flex justify-between gap-2"><span className="text-[8px] opacity-50">°C</span>
                  <span className="text-[9px] font-mono font-bold">{s.power?Math.round(s.temp):"—"}</span></div>
                {st.hasElectric && (
                  <div className="flex justify-between gap-2"><span className="text-[8px] opacity-50">A</span>
                    <span className="text-[9px] font-mono font-bold">{s.power?s.current.toFixed(1):"—"}</span></div>
                )}
                <div className="text-[8px] font-bold uppercase mt-0.5 opacity-70">
                  {s.status==="cleaning"?"CLEAN":s.status.toUpperCase()}
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ════════════════════════════════════════════════════════════
// CONTROL DIALOG
// ════════════════════════════════════════════════════════════
function ControlDialog({ station, state, onUpdate, onClose }:
  { station:Station; state:StationState; onUpdate:(p:Partial<StationState>)=>void; onClose:()=>void }) {
  const [voltage, setVoltage] = useState(state.voltage)
  const [current, setCurrent] = useState(state.current)
  const [time,    setTime]    = useState(state.totalTime)
  const apply = () => { onUpdate({ voltage, current, totalTime:time, timeLeft:time }); onClose() }
  const Row = ({ label, unit, val, setVal, min, max, step=0.5, warn }:
    { label:string; unit:string; val:number; setVal:(v:number)=>void; min:number; max:number; step?:number; warn?:string }) => (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-slate-300">{label}</span>
        <div className="flex items-center gap-2">
          <input type="number" min={min} max={max} step={step} value={val}
            onChange={e => setVal(parseFloat(e.target.value))}
            className="w-20 bg-slate-800 border border-slate-600 rounded-lg px-2 py-1 text-sm font-mono text-green-300 text-right focus:outline-none focus:border-green-500" />
          <span className="text-slate-400 text-sm w-6">{unit}</span>
        </div>
      </div>
      <input type="range" min={min} max={max} step={step} value={val}
        onChange={e => setVal(parseFloat(e.target.value))} className="w-full h-1.5 accent-green-400" />
      {warn && <div className="text-[10px] text-yellow-400 flex items-center gap-1"><AlertTriangle size={9}/>{warn}</div>}
    </div>
  )
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" />
      <motion.div initial={{ opacity:0, scale:.92, y:16 }} animate={{ opacity:1, scale:1, y:0 }}
        className="relative bg-slate-900 border border-slate-700 rounded-2xl p-6 w-full max-w-md shadow-2xl"
        onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-6">
          <div>
            <div className="flex items-center gap-2 mb-0.5">
              <div className="w-2 h-2 rounded-full" style={{ backgroundColor:station.color }} />
              <span className="text-white font-bold">{station.jp}</span>
              <span className="text-slate-400 text-sm">— {station.en}</span>
            </div>
            <p className="text-[10px] text-slate-500 font-mono uppercase tracking-wider">Process Control Dialog</p>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg text-slate-400 hover:bg-slate-800"><X size={16}/></button>
        </div>
        <div className="space-y-5">
          <Row label="Voltage / 電圧" unit="V" val={voltage} setVal={setVoltage} min={0} max={24}
            warn={voltage<station.safeVoltage[0]||voltage>station.safeVoltage[1]?`Safe: ${station.safeVoltage[0]}–${station.safeVoltage[1]} V`:undefined}/>
          <Row label="Current / 電流" unit="A" val={current} setVal={setCurrent} min={0} max={10} step={0.1}
            warn={current<station.optimalCurrent[0]||current>station.optimalCurrent[1]?`Optimal: ${station.optimalCurrent[0]}–${station.optimalCurrent[1]} A`:undefined}/>
          <Row label="Process Time / 処理時間" unit="s" val={time} setVal={setTime} min={10} max={900} step={10}/>
        </div>
        {station.id==="mekki" && (
          <div className="mt-5 p-3 bg-slate-800 rounded-xl border border-slate-700">
            <p className="text-[9px] text-slate-500 font-mono uppercase tracking-wider mb-2">Estimated Thickness Preview</p>
            <div className="flex items-end gap-1">
              <span className="text-2xl font-black text-green-400">{((current*time*0.95)/100).toFixed(2)}</span>
              <span className="text-slate-400 text-sm mb-1">μm</span>
              <span className="text-slate-500 text-xs mb-1 ml-2">(at 95% efficiency)</span>
            </div>
          </div>
        )}
        <div className="flex gap-3 mt-6">
          <button onClick={onClose} className="flex-1 py-2.5 rounded-xl border border-slate-700 text-slate-400 text-sm font-medium hover:bg-slate-800">Cancel</button>
          <button onClick={apply}   className="flex-1 py-2.5 rounded-xl bg-green-600 hover:bg-green-500 text-white font-bold text-sm flex items-center justify-center gap-2">
            <CheckCircle2 size={15}/> Apply / 適用
          </button>
        </div>
      </motion.div>
    </div>
  )
}

// ════════════════════════════════════════════════════════════
// PAYLOAD INPUT PANEL
// ════════════════════════════════════════════════════════════
function PayloadPanel({ payload, onChange, calcResult, onAutoLoad, collapsed, onToggle, locked, onToggleLock, autoSeqActive }:
  { payload:PayloadConfig; onChange:(p:PayloadConfig)=>void; calcResult:CalcOutcome|null;
    onAutoLoad:()=>void; collapsed:boolean; onToggle:()=>void
    locked:boolean; onToggleLock:()=>void; autoSeqActive:boolean }) {
  const set = (k: keyof PayloadConfig, v: string|number) => { if (!locked) onChange({ ...payload, [k]:v }) }

  const FieldNum = ({ label, k, unit, min, max, step=1 }:
    { label:string; k:keyof PayloadConfig; unit:string; min:number; max:number; step?:number }) => (
    <div>
      <label className="text-[9px] text-slate-500 uppercase tracking-wider">{label}</label>
      <div className="flex items-center gap-1 mt-0.5">
        <input type="number" min={min} max={max} step={step}
          value={payload[k] as number}
          onChange={e => set(k, parseFloat(e.target.value))}
          disabled={locked}
          className={`flex-1 border rounded-lg px-2 py-1.5 text-xs font-mono focus:outline-none focus:border-green-500 ${locked?"bg-slate-800/50 border-slate-700/50 text-slate-500 cursor-not-allowed":"bg-slate-800 border-slate-700 text-green-300"}`} />
        <span className="text-slate-500 text-[10px] w-8">{unit}</span>
      </div>
    </div>
  )

  return (
    <div className={`border rounded-2xl transition-all duration-300 ${locked?"bg-slate-900/70 border-amber-900/50":"bg-slate-900 border-slate-800"} ${collapsed?"w-10":"w-72"} shrink-0 overflow-hidden flex flex-col`}>
      <div className="flex items-center gap-2 px-3 py-3 border-b border-slate-800 w-full">
        <button onClick={onToggle} className="flex items-center gap-2 flex-1 hover:opacity-80 transition-opacity">
          <PackageOpen size={13} className={locked?"text-amber-400":"text-green-400"} />
          {!collapsed && <span className={`text-[10px] font-mono font-bold uppercase tracking-wider flex-1 text-left ${locked?"text-amber-300":"text-slate-300"}`}>
            {locked ? "📋 PAYLOAD STANDAR" : "Payload Config"}
          </span>}
          {collapsed ? <ChevronRight size={11} className="text-slate-600"/> : <ChevronLeft size={11} className="text-slate-600"/>}
        </button>
        {!collapsed && (
          <button onClick={onToggleLock} title={locked?"Buka kunci (Supervisor)":"Kunci sebagai standar"}
            className={`p-1.5 rounded-lg transition-colors shrink-0 ${locked?"bg-amber-900/40 border border-amber-700 text-amber-400 hover:bg-amber-900/60":"bg-slate-800 border border-slate-700 text-slate-400 hover:text-white"}`}>
            {locked ? <Lock size={11}/> : <Unlock size={11}/>}
          </button>
        )}
      </div>
      {!collapsed && locked && (
        <div className="mx-3 mt-2 px-2 py-1.5 bg-amber-900/20 border border-amber-900/40 rounded-lg">
          <p className="text-[9px] text-amber-400 font-mono">🔒 PAYLOAD TERKUNCI — Standar Pengawas</p>
          <p className="text-[8px] text-amber-600 mt-0.5">Peserta tidak dapat mengubah nilai ini</p>
        </div>
      )}

      {!collapsed && (
        <div className="flex-1 overflow-y-auto scada-scroll p-4 space-y-4">

          {/* Part info */}
          <div className="space-y-3">
            <p className="text-[9px] font-mono text-slate-500 uppercase tracking-wider flex items-center gap-1">
              <PackageOpen size={9}/> Part Information
            </p>
            <div>
              <label className="text-[9px] text-slate-500 uppercase tracking-wider">Part Type</label>
              <select value={payload.partType} onChange={e => set("partType", e.target.value)} disabled={locked}
                className={`w-full mt-0.5 border rounded-lg px-2 py-1.5 text-xs focus:outline-none focus:border-green-500 ${locked?"bg-slate-800/50 border-slate-700/50 text-slate-500 cursor-not-allowed":"bg-slate-800 border-slate-700 text-slate-200"}`}>
                {PART_TYPES.map(t => <option key={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className="text-[9px] text-slate-500 uppercase tracking-wider">Plating Metal / めっき材</label>
              <select value={payload.material} onChange={e => set("material", e.target.value)} disabled={locked}
                className={`w-full mt-0.5 border rounded-lg px-2 py-1.5 text-xs focus:outline-none focus:border-green-500 ${locked?"bg-slate-800/50 border-slate-700/50 text-slate-500 cursor-not-allowed":"bg-slate-800 border-slate-700 text-slate-200"}`}>
                {Object.entries(METAL_PROPS).map(([k,v]) => <option key={k} value={k}>{v.label}</option>)}
              </select>
            </div>
            <FieldNum label="Quantity / 数量" k="quantity" unit="pcs" min={1} max={10000}/>
            <FieldNum label="Surface Area / 表面積 (per piece)" k="surfaceArea" unit="cm²" min={0.1} max={10000} step={0.1}/>
          </div>

          <div className="border-t border-slate-800 pt-4 space-y-3">
            <p className="text-[9px] font-mono text-slate-500 uppercase tracking-wider flex items-center gap-1">
              <Calculator size={9}/> Process Parameters
            </p>
            <FieldNum label="Target Thickness / 目標膜厚" k="targetThickness" unit="μm" min={0.1} max={200} step={0.1}/>
            <FieldNum label="Plating Rate / めっき速度" k="platingRate" unit="μm/min" min={0.1} max={10} step={0.1}/>
            <FieldNum label="Current Efficiency / 電流効率" k="currentEfficiency" unit="%" min={1} max={100}/>
          </div>

          {/* Calculated output */}
          {calcResult && (
            <div className="border-t border-slate-800 pt-4 space-y-2">
              <p className="text-[9px] font-mono text-slate-500 uppercase tracking-wider flex items-center gap-1">
                <Cpu size={9}/> Auto-Calculated / 計算結果
              </p>
              {[
                { label:"Total Area",    val:`${calcResult.totalSurfaceArea} cm²` },
                { label:"Plating Time",  val:fmtTime(calcResult.estimatedTime) },
                { label:"Suggest I",     val:`${calcResult.suggestedCurrent} A`, bold:true },
                { label:"Voltage Range", val:`${calcResult.voltageMin}–${calcResult.voltageMax} V`, bold:true },
                { label:"Charge (Q)",    val:`${calcResult.totalCharge} C` },
                { label:"Density",       val:`${calcResult.currentDensity} A/dm²` },
                { label:"Mass deposit",  val:`${calcResult.mass} g` },
              ].map(r => (
                <div key={r.label} className="flex justify-between text-[10px] px-2 py-1 rounded-lg bg-slate-800/60">
                  <span className="text-slate-400">{r.label}</span>
                  <span className={`font-mono font-bold ${r.bold?"text-green-400":"text-slate-200"}`}>{r.val}</span>
                </div>
              ))}
            </div>
          )}

          <button onClick={onAutoLoad} disabled={!calcResult || autoSeqActive}
            className={`w-full py-3 rounded-xl text-white font-bold text-xs transition-all disabled:opacity-40 flex items-center justify-center gap-2 ${autoSeqActive?"bg-gradient-to-r from-emerald-600 to-teal-700 animate-pulse":"bg-gradient-to-r from-blue-600 to-indigo-700 hover:opacity-90"}`}>
            {autoSeqActive
              ? <><motion.div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full"
                  animate={{rotate:360}} transition={{duration:.8,repeat:Infinity,ease:"linear"}}/> AUTO LOAD BERJALAN...</>
              : <><Cpu size={13}/> ▶ AUTO LOAD BERURUTAN</>
            }
          </button>
        </div>
      )}
    </div>
  )
}

// ════════════════════════════════════════════════════════════
// PROGRESS MONITOR
// ════════════════════════════════════════════════════════════
function ProgressMonitor({ history, target, current, elapsed, totalTime, state }:
  { history:ThickPt[]; target:number; current:number; elapsed:number; totalTime:number; state:StationStatus }) {
  const pct = totalTime > 0 ? Math.min(100, (elapsed/totalTime)*100) : 0
  const nowMicron = history.length ? history[history.length-1].μm : 0
  const remaining = Math.max(0, totalTime - elapsed)

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
      <div className="flex items-center justify-between mb-3">
        <p className="text-[9px] font-mono text-slate-500 uppercase tracking-wider flex items-center gap-1">
          <TrendingUp size={10}/> Real-Time Thickness Progress / めっき進行状況
        </p>
        <div className={`text-[9px] px-2 py-0.5 rounded font-bold ${state==="running"?"bg-green-900/60 text-green-400":state==="completed"?"bg-blue-900/60 text-blue-400":"bg-slate-800 text-slate-500"}`}>
          {state.toUpperCase()}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3 mb-4">
        <div className="bg-slate-800 rounded-xl p-3 text-center">
          <p className="text-[8px] text-slate-500 uppercase mb-1">Current Thickness</p>
          <p className="text-xl font-black text-green-400">{nowMicron.toFixed(2)}</p>
          <p className="text-[9px] text-slate-400">/ {target} μm</p>
        </div>
        <div className="bg-slate-800 rounded-xl p-3 text-center">
          <p className="text-[8px] text-slate-500 uppercase mb-1">Elapsed</p>
          <p className="text-xl font-black text-amber-400">{fmtTime(elapsed)}</p>
          <p className="text-[9px] text-slate-400">mm:ss</p>
        </div>
        <div className="bg-slate-800 rounded-xl p-3 text-center">
          <p className="text-[8px] text-slate-500 uppercase mb-1">Remaining</p>
          <p className="text-xl font-black text-blue-400">{fmtTime(remaining)}</p>
          <p className="text-[9px] text-slate-400">mm:ss</p>
        </div>
      </div>

      {/* Progress bar */}
      <div className="mb-4">
        <div className="flex justify-between text-[9px] text-slate-400 mb-1">
          <span>Process Progress</span><span>{pct.toFixed(1)}%</span>
        </div>
        <div className="h-2.5 bg-slate-800 rounded-full overflow-hidden">
          <motion.div className="h-full rounded-full bg-gradient-to-r from-green-500 to-emerald-400"
            animate={{ width:`${pct}%` }} transition={{ duration:.4 }} />
        </div>
      </div>

      {/* Chart */}
      {history.length > 1 && (
        <div style={{ height:110 }}>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={history} margin={{ top:4, right:8, bottom:4, left:8 }}>
              <defs>
                <linearGradient id="tGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#10b981" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="t" tick={{ fontSize:8, fill:"#475569" }} tickLine={false} axisLine={false} label={{ value:"s", position:"insideRight", fontSize:8, fill:"#475569" }}/>
              <YAxis tick={{ fontSize:8, fill:"#475569" }} tickLine={false} axisLine={false} label={{ value:"μm", angle:-90, position:"insideLeft", fontSize:8, fill:"#475569" }}/>
              <Tooltip contentStyle={{ backgroundColor:"#0f172a", border:"1px solid #1e293b", fontSize:10 }}
                formatter={(v:number) => [`${v.toFixed(3)} μm`,"Thickness"]} labelFormatter={v=>`t=${v}s`}/>
              <ReferenceLine y={target} stroke="#f59e0b" strokeDasharray="4 2" label={{ value:"TARGET", fill:"#f59e0b", fontSize:8 }}/>
              <Area type="monotone" dataKey="μm" stroke="#10b981" strokeWidth={1.5} fill="url(#tGrad)" dot={false} activeDot={{ r:3 }}/>
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
      {history.length <= 1 && (
        <div className="h-20 flex items-center justify-center text-[10px] text-slate-700 font-mono border border-dashed border-slate-800 rounded-xl">
          Waiting for めっき process to start…
        </div>
      )}
    </div>
  )
}

// ════════════════════════════════════════════════════════════
// DECISION SUPPORT PANEL
// ════════════════════════════════════════════════════════════
function DecisionSupport({ calcResult, states, payload }:
  { calcResult:CalcOutcome|null; states:Record<string,StationState>; payload:PayloadConfig }) {
  const warnings: { level:"error"|"warn"|"info"; msg:string; action:string }[] = []

  if (calcResult) {
    if (calcResult.currentDensity > 5)
      warnings.push({ level:"error", msg:`Current density ${calcResult.currentDensity} A/dm² is too high — burn risk`, action:"Decrease current or increase surface area" })
    if (calcResult.currentDensity < 0.2)
      warnings.push({ level:"warn", msg:`Current density ${calcResult.currentDensity} A/dm² too low — poor adhesion`, action:"Increase current or reduce surface area" })
    if (payload.platingRate > 3)
      warnings.push({ level:"warn", msg:`Plating rate ${payload.platingRate} μm/min is too fast`, action:"Reduce to ≤ 3 μm/min for uniform coating" })
    if (payload.targetThickness > 50)
      warnings.push({ level:"info", msg:`Heavy coating ${payload.targetThickness} μm — long process`, action:"Monitor tank temperature closely" })
    if (calcResult.suggestedCurrent > 8)
      warnings.push({ level:"error", msg:`Suggested current ${calcResult.suggestedCurrent} A is very high`, action:"Check part area and efficiency values" })
  }

  STATIONS.forEach(s => {
    const st = states[s.id]
    if (st.power && isUnsafeTemp(st.temp, s))
      warnings.push({ level:"error", msg:`${s.jp} temp ${Math.round(st.temp)}°C out of range [${s.safeTemp[0]}–${s.safeTemp[1]}°C]`, action:"Adjust heater / target temperature" })
  })

  const mekki = states["mekki"]
  if (mekki.timerRunning && mekki.current > 5)
    warnings.push({ level:"error", msg:"めっき current > 5A during run — surface burning possible", action:"Reduce current immediately" })
  if (mekki.timerRunning && mekki.current < 1.5)
    warnings.push({ level:"warn", msg:"めっき current < 1.5A — coating may be too thin", action:"Increase current to 1.5–5A range" })

  const lvColor = { error:"text-red-400 bg-red-950/40 border-red-900", warn:"text-yellow-400 bg-yellow-950/40 border-yellow-900", info:"text-blue-400 bg-blue-950/40 border-blue-900" }
  const lvIcon  = { error:<TriangleAlert size={11}/>, warn:<AlertTriangle size={11}/>, info:<Info size={11}/> }

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
      <p className="text-[9px] font-mono text-slate-500 uppercase tracking-wider flex items-center gap-1 mb-3">
        <Activity size={9}/> Decision Support / 意思決定支援
      </p>
      {warnings.length === 0 ? (
        <div className="flex items-center gap-2 p-3 bg-green-950/30 border border-green-900/50 rounded-xl">
          <CheckCircle2 size={13} className="text-green-400"/>
          <span className="text-[11px] text-green-400 font-medium">All parameters nominal — system healthy</span>
        </div>
      ) : (
        <div className="space-y-2">
          {warnings.map((w,i) => (
            <div key={i} className={`p-2.5 rounded-xl border text-[10px] ${lvColor[w.level]}`}>
              <div className="flex items-start gap-1.5 font-medium mb-1">
                {lvIcon[w.level]}<span>{w.msg}</span>
              </div>
              <div className="text-[9px] opacity-70 pl-4">→ {w.action}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ════════════════════════════════════════════════════════════
// JOB HISTORY
// ════════════════════════════════════════════════════════════
function JobHistoryPanel({ jobs, onExport, onClear }:
  { jobs:JobRecord[]; onExport:(j:JobRecord)=>void; onClear:()=>void }) {
  const qColor = (q?:Quality|null) =>
    !q?"text-slate-400":q==="Excellent"?"text-green-400":q==="Good"?"text-blue-400":q==="Poor"?"text-yellow-400":"text-red-400"
  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
      <div className="flex items-center justify-between mb-3">
        <p className="text-[9px] font-mono text-slate-500 uppercase tracking-wider flex items-center gap-1">
          <History size={9}/> Job History / 作業履歴
        </p>
        <button onClick={onClear} className="text-[9px] text-slate-600 hover:text-slate-400 transition-colors">Clear</button>
      </div>
      {jobs.length === 0 ? (
        <div className="text-center py-6 text-slate-700 text-[10px] font-mono border border-dashed border-slate-800 rounded-xl">
          No jobs recorded yet
        </div>
      ) : (
        <div className="space-y-2 max-h-48 overflow-y-auto scada-scroll">
          {jobs.map(j => (
            <div key={j.id} className="flex items-center gap-2.5 p-2.5 bg-slate-800/60 rounded-xl">
              <div className="w-1.5 h-1.5 rounded-full shrink-0"
                style={{ backgroundColor:PLATE_COLORS[j.plateColor].color }} />
              <div className="flex-1 min-w-0">
                <p className="text-[10px] font-bold text-slate-200 truncate">{j.partType}</p>
                <p className="text-[9px] text-slate-500">{j.date} · {j.quantity}pcs · {j.targetThickness}μm</p>
              </div>
              {j.qualityResult && (
                <span className={`text-[9px] font-bold shrink-0 ${qColor(j.qualityResult.status)}`}>
                  {j.qualityResult.status}
                </span>
              )}
              <button onClick={() => onExport(j)} title="Export JSON"
                className="p-1 rounded-lg hover:bg-slate-700 text-slate-500 hover:text-slate-300 transition-colors shrink-0">
                <Download size={11}/>
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ════════════════════════════════════════════════════════════
// RESULT PANEL — Phase 3
// ════════════════════════════════════════════════════════════
function ResultPanel({ result, plateColor, customColor, onReset, payload, calcResult, stationStates }:
  { result:PlatingResult; plateColor:PlateColor; customColor:string; onReset:()=>void
    payload:PayloadConfig; calcResult:CalcOutcome|null; stationStates:Record<string,StationState> }) {
  const [, navigate] = useLocation()
  const [copied, setCopied] = useState(false)
  const colorInfo = PLATE_COLORS[plateColor]
  const finishColor = plateColor==="custom"?customColor:colorInfo.color
  const cfg = {
    Excellent:{ label:"Excellent / 優秀", color:"text-green-400",  bg:"bg-green-900/40 border-green-700",   icon:<Sparkles size={18}/> },
    Good:     { label:"Good / 良好",      color:"text-blue-400",   bg:"bg-blue-900/40 border-blue-700",     icon:<CheckCircle2 size={18}/> },
    Poor:     { label:"Poor / 不良",      color:"text-yellow-400", bg:"bg-yellow-900/40 border-yellow-700", icon:<AlertTriangle size={18}/> },
    Failed:   { label:"Failed / 失敗",    color:"text-red-400",    bg:"bg-red-900/40 border-red-700",       icon:<X size={18}/> },
  }[result.status]

  const mekki = stationStates["mekki"]
  const denkai = stationStates["denkai"]

  // Comparison rows: participant vs payload standard
  const comparison = [
    {
      label:"Target Thickness", unit:"μm",
      payload: payload.targetThickness,
      actual: result.thickness,
      ok: Math.abs(result.thickness - payload.targetThickness) <= payload.targetThickness * 0.15
    },
    {
      label:"Plating Voltage", unit:"V",
      payload: calcResult ? `${calcResult.voltageMin}–${calcResult.voltageMax}` : "—",
      actual: result.voltage.toFixed(1),
      ok: calcResult ? result.voltage >= calcResult.voltageMin && result.voltage <= calcResult.voltageMax : true
    },
    {
      label:"Plating Current", unit:"A",
      payload: calcResult ? `${calcResult.suggestedCurrent}` : "—",
      actual: result.current.toFixed(1),
      ok: calcResult ? Math.abs(result.current - calcResult.suggestedCurrent) <= 1.5 : true
    },
    {
      label:"Process Time (めっき)", unit:"s",
      payload: calcResult ? calcResult.estimatedTime : "—",
      actual: result.time,
      ok: calcResult ? Math.abs(result.time - calcResult.estimatedTime) <= calcResult.estimatedTime * 0.2 : true
    },
    {
      label:"Mekki Temp", unit:"°C",
      payload: "40–65",
      actual: Math.round(mekki?.temp ?? 0),
      ok: (mekki?.temp ?? 0) >= 40 && (mekki?.temp ?? 0) <= 65
    },
    {
      label:"Denkai Voltage", unit:"V",
      payload: "4–8",
      actual: (denkai?.voltage ?? 0).toFixed(1),
      ok: (denkai?.voltage ?? 0) >= 4 && (denkai?.voltage ?? 0) <= 8
    },
  ]

  const buildCopyText = () => {
    const lines = [
      "=== HASIL SIMULASI ELEKTROPLATING ===",
      `Tanggal    : ${new Date().toLocaleString("id-ID")}`,
      `Part       : ${payload.partType}`,
      `Material   : ${METAL_PROPS[payload.material]?.label ?? payload.material}`,
      `Warna      : ${PLATE_COLORS[plateColor]?.label ?? plateColor}`,
      `Quantity   : ${payload.quantity} pcs`,
      "",
      "--- HASIL AKHIR ---",
      `Ketebalan  : ${result.thickness} μm  (target: ${payload.targetThickness} μm)`,
      `Quality    : ${result.qualityScore}/100`,
      `Status     : ${result.status}`,
      "",
      "--- SETTING PESERTA ---",
      `Voltage    : ${result.voltage} V`,
      `Current    : ${result.current} A`,
      `Waktu      : ${result.time} s`,
      "",
      "--- PAYLOAD STANDAR (Pengawas) ---",
      `Target Tebal : ${payload.targetThickness} μm`,
      `Saran Arus   : ${calcResult?.suggestedCurrent ?? "—"} A`,
      `Range Volt   : ${calcResult?.voltageMin ?? "—"}–${calcResult?.voltageMax ?? "—"} V`,
      `Est. Waktu   : ${calcResult ? fmtTime(calcResult.estimatedTime) : "—"}`,
      "",
      "--- PERBANDINGAN ---",
      ...comparison.map(c => `${c.label.padEnd(24)}: ${String(c.actual).padEnd(10)} vs Standar: ${String(c.payload).padEnd(10)} ${c.ok ? "✓" : "✗"}`),
      "",
      "--- ANALISIS PROSES ---",
      ...result.details,
      "",
      `[Data ini bisa digunakan untuk pengukuran ketebalan]`,
      JSON.stringify({
        partType: payload.partType,
        material: payload.material,
        thickness: result.thickness,
        qualityScore: result.qualityScore,
        status: result.status,
        voltage: result.voltage,
        current: result.current,
        time: result.time,
        plateColor: finishColor,
      }, null, 2)
    ]
    return lines.join("\n")
  }

  const handleCopy = () => {
    const text = buildCopyText()
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true); setTimeout(() => setCopied(false), 2500)
    }).catch(() => {
      const el = document.createElement("textarea"); el.value = text
      document.body.appendChild(el); el.select(); document.execCommand("copy"); document.body.removeChild(el)
      setCopied(true); setTimeout(() => setCopied(false), 2500)
    })
  }

  const goToMeasurement = () => {
    // Store result in session for measurement page
    const data = { partType:payload.partType, material:payload.material, thickness:result.thickness,
      qualityScore:result.qualityScore, status:result.status, voltage:result.voltage,
      current:result.current, time:result.time, plateColor:finishColor }
    try { sessionStorage.setItem("plating_result", JSON.stringify(data)) } catch {}
    navigate("/pengukuran")
  }

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
      <motion.div className="max-w-2xl w-full space-y-4 py-6" initial={{ opacity:0, y:20 }} animate={{ opacity:1, y:0 }}>
        <div className="text-center">
          <p className="text-slate-500 text-xs font-mono uppercase tracking-wider mb-2">Plating Result / めっき結果</p>
          <h2 className="text-2xl font-bold text-white">Produksi Selesai</h2>
        </div>

        {/* Plated part visual with shimmer animation */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 flex items-center justify-center gap-8" style={{ height:160 }}>
          <motion.div className="relative w-44 h-28 rounded-xl overflow-hidden shadow-2xl"
            initial={{ rotateY:-40, scale:0.8 }} animate={{ rotateY:0, scale:1 }} transition={{ type:"spring", stiffness:100, delay:0.1 }}>
            <div className={`absolute inset-0 bg-gradient-to-r ${plateColor!=="custom"?colorInfo.gradient:""}`}
              style={plateColor==="custom"?{ background:`linear-gradient(135deg,${finishColor},${finishColor}cc,${finishColor}66)` }:{}} />
            {result.status==="Excellent" && (
              <motion.div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent"
                animate={{ x:["-100%","200%"] }} transition={{ duration:1.8, repeat:Infinity, ease:"linear" }} />
            )}
            {result.status==="Good" && <div className="absolute inset-0 bg-white/10" />}
            {result.status==="Poor" && <div className="absolute inset-0" style={{ backgroundImage:"repeating-linear-gradient(45deg,transparent,transparent 3px,rgba(0,0,0,0.25) 3px,rgba(0,0,0,0.25) 4px)" }} />}
            {result.status==="Failed" && <div className="absolute inset-0" style={{ backgroundImage:"repeating-linear-gradient(45deg,transparent,transparent 2px,rgba(0,0,0,0.45) 2px,rgba(0,0,0,0.45) 5px)" }} />}
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-2xl">{result.status==="Excellent"?"✨":result.status==="Good"?"✓":result.status==="Poor"?"⚠":"✗"}</span>
            </div>
            <div className="absolute bottom-2 right-2">
              <span className={`text-xs font-bold px-2 py-0.5 rounded-full border ${cfg.bg} ${cfg.color}`}>{result.status}</span>
            </div>
          </motion.div>
          {/* Reflection */}
          <div className="space-y-1">
            <p className="text-slate-400 text-xs">{payload.partType.split("/")[0].trim()}</p>
            <p className="text-slate-200 text-sm font-bold">{METAL_PROPS[payload.material]?.label.split("/")[0].trim()}</p>
            <p className={`text-3xl font-black ${cfg.color}`}>{result.thickness} <span className="text-lg font-normal text-slate-400">μm</span></p>
            <div className="w-32 h-1.5 bg-slate-800 rounded-full overflow-hidden">
              <motion.div className="h-full rounded-full" initial={{ width:0 }} animate={{ width:`${result.qualityScore}%`}} transition={{ duration:1.2, delay:0.3 }}
                style={{ backgroundColor:result.qualityScore>=70?"#10b981":result.qualityScore>=40?"#f59e0b":"#ef4444" }} />
            </div>
            <p className="text-[10px] text-slate-500">Quality: {result.qualityScore}/100</p>
          </div>
        </div>

        {/* Quick stats */}
        <div className="grid grid-cols-3 gap-3">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 text-center">
            <p className="text-[9px] text-slate-500 uppercase mb-1">Thickness</p>
            <p className="text-2xl font-black text-green-400">{result.thickness}</p>
            <p className="text-[10px] text-slate-400">μm</p>
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 text-center">
            <p className="text-[9px] text-slate-500 uppercase mb-1">Quality Score</p>
            <p className={`text-2xl font-black ${result.qualityScore>=70?"text-green-400":result.qualityScore>=40?"text-yellow-400":"text-red-400"}`}>{result.qualityScore}</p>
            <p className="text-[10px] text-slate-400">/100</p>
          </div>
          <div className={`border rounded-xl p-3 text-center ${cfg.bg}`}>
            <p className="text-[9px] text-slate-400 uppercase mb-1">Status</p>
            <div className={`flex items-center justify-center gap-1 ${cfg.color} mb-1`}>{cfg.icon}</div>
            <p className={`text-[10px] font-bold ${cfg.color}`}>{cfg.label}</p>
          </div>
        </div>

        {/* Comparison table: Peserta vs Payload Standar */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-800 flex items-center gap-2">
            <BarChart3 size={11} className="text-amber-400"/>
            <p className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">Perbandingan Setting Peserta vs Payload Standar</p>
          </div>
          <div className="divide-y divide-slate-800/60">
            <div className="grid grid-cols-3 px-4 py-2 text-[9px] font-mono text-slate-500 uppercase tracking-wider">
              <span>Parameter</span><span className="text-center">Peserta</span><span className="text-center">Standar (Payload)</span>
            </div>
            {comparison.map((c, i) => (
              <div key={i} className={`grid grid-cols-3 px-4 py-2.5 items-center ${!c.ok ? "bg-red-950/10" : ""}`}>
                <span className="text-[10px] text-slate-400">{c.label}</span>
                <span className={`text-[11px] font-mono font-bold text-center ${c.ok?"text-green-400":"text-red-400"}`}>
                  {String(c.actual)} {c.unit}
                </span>
                <div className="flex items-center justify-center gap-1.5">
                  <span className="text-[10px] font-mono text-slate-300">{String(c.payload)} {c.unit}</span>
                  <span className={`text-[9px] font-bold ${c.ok?"text-green-400":"text-red-400"}`}>{c.ok?"✓":"✗"}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Process analysis */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-1.5">
          <p className="text-[9px] font-mono text-slate-500 uppercase tracking-wider mb-2">Process Analysis / 工程分析</p>
          {result.details.map((d,i) => (
            <p key={i} className={`text-xs font-mono ${d.startsWith("✓")||d.startsWith("★")?"text-green-400":d.startsWith("⚠")?"text-yellow-400":"text-red-400"}`}>{d}</p>
          ))}
        </div>

        {/* Action buttons */}
        <div className="grid grid-cols-2 gap-3">
          <button onClick={handleCopy}
            className={`py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all ${copied?"bg-green-600 text-white":"bg-amber-600 hover:bg-amber-500 text-white"}`}>
            {copied ? <><CheckCircle2 size={15}/> Data Tersalin!</> : <><Copy size={15}/> Copy Data Hasil</>}
          </button>
          <button onClick={goToMeasurement}
            className="py-3 rounded-xl bg-gradient-to-r from-violet-600 to-purple-700 hover:opacity-90 text-white font-bold text-sm flex items-center justify-center gap-2">
            <Ruler size={15}/> Ke Pengukuran Ketebalan <ArrowRight size={13}/>
          </button>
        </div>
        <button onClick={onReset} className="w-full py-3 rounded-xl border border-slate-700 text-slate-300 hover:bg-slate-800 text-sm font-medium flex items-center justify-center gap-2">
          <RotateCcw size={15}/> Simulasi Baru / 再シミュレーション
        </button>
      </motion.div>
    </div>
  )
}

// ════════════════════════════════════════════════════════════
// MACHINE STATION CARD
// ════════════════════════════════════════════════════════════
function MachineStation({ station, state, isActive, itemHere, plateColor, customColor, onUpdate, onOpenDialog }:
  { station:Station; state:StationState; isActive:boolean; itemHere:boolean; plateColor:PlateColor; customColor:string;
    onUpdate:(p:Partial<StationState>)=>void; onOpenDialog:()=>void }) {
  const [open, setOpen] = useState(false)
  const statusDot: Record<StationStatus,string> = {
    idle:"bg-slate-600", running:"bg-green-400 animate-pulse", completed:"bg-blue-400",
    error:"bg-red-500 animate-pulse", cleaning:"bg-cyan-400 animate-pulse" }
  const tempWarn = state.power && isUnsafeTemp(state.temp, station)
  const voltWarn = state.power && isUnsafeVoltage(state.voltage, station)
  const itemColor = station.id==="irodzuke" ? (plateColor==="custom"?customColor:PLATE_COLORS[plateColor].color) : station.color
  const liquidBg  = !state.filter && station.hasFilter && state.power ? station.liquidDirty : state.power ? station.liquidColor : "#1e293b"
  const progress  = state.totalTime > 0 ? ((state.totalTime-state.timeLeft)/state.totalTime)*100 : 0

  return (
    <div className={`flex-shrink-0 w-44 transition-all duration-300 ${isActive?"scale-[1.05]":""}`}>
      <div className="relative rounded-2xl border-2 overflow-visible cursor-pointer transition-all"
        style={{ borderColor:state.power?station.color:"#334155", backgroundColor:"#0f172a",
          boxShadow:isActive?`0 0 28px 6px ${station.color}45`:"none" }}
        onClick={() => setOpen(o=>!o)}>
        {station.hasDialog && (
          <button className="absolute -top-2.5 -right-2.5 z-20 w-6 h-6 rounded-full bg-indigo-600 flex items-center justify-center shadow-lg hover:bg-indigo-500 transition-colors"
            onClick={e=>{ e.stopPropagation(); onOpenDialog() }}><Settings size={11} className="text-white"/></button>
        )}
        <div className="px-3 pt-2.5 pb-1 flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-white leading-tight">{station.jp}</p>
            <p className="text-[9px] text-slate-500">{station.romaji}</p>
          </div>
          <div className="flex items-center gap-1.5">
            {(tempWarn||voltWarn) && <AlertTriangle size={9} className="text-yellow-400 animate-pulse"/>}
            <div className={`w-2.5 h-2.5 rounded-full ${statusDot[state.status]}`} />
            <ChevronDown size={9} className={`text-slate-600 transition-transform ${open?"rotate-180":""}`}/>
          </div>
        </div>
        <div className="mx-2 mb-2 rounded-xl overflow-hidden relative" style={{ height:92 }}>
          {station.id!=="drying" ? (
            <>
              <div className="absolute inset-0 bg-slate-900"/>
              <motion.div className="absolute bottom-0 left-0 right-0 rounded-b-xl transition-colors duration-700"
                style={{ backgroundColor:liquidBg }}
                animate={{ height:state.power?"90%":"55%" }} transition={{ duration:1.2 }}/>
              <Bubbles active={state.power&&state.timerRunning&&state.status!=="cleaning"} color={station.color}/>
              <ElectricIons active={station.hasElectric&&state.power&&state.timerRunning} color={station.color}/>
              <Steam active={state.heater&&state.temp>50}/>
              <WaterCleaning active={state.status==="cleaning"} color={station.color} progress={state.cleaningProgress}/>
            </>
          ) : (
            <div className="absolute inset-0 rounded-xl" style={{ backgroundColor:state.power?"#431407":"#1e293b" }}>
              {state.power && [0,1,2].map(i => (
                <motion.div key={i} className="absolute w-full h-px"
                  style={{ backgroundColor:"#f97316", top:`${25+i*28}%`, opacity:.35 }}
                  animate={{ opacity:[.2,.7,.2] }} transition={{ duration:1.5, repeat:Infinity, delay:i*.5 }}/>
              ))}
            </div>
          )}
          <TankItem present={itemHere} color={itemColor} shimmer={state.status==="completed"}/>
        </div>
        <div className="px-2.5 pb-2 flex items-center gap-1 flex-wrap">
          <span className="text-[9px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 flex items-center gap-0.5">
            <Thermometer size={7}/>{Math.round(state.temp)}°
          </span>
          {station.hasElectric && (
            <span className="text-[9px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 flex items-center gap-0.5">
              <Zap size={7}/>{state.voltage}V
            </span>
          )}
          <span className={`text-[9px] px-1.5 py-0.5 rounded font-mono font-bold ml-auto ${state.status==="cleaning"?"bg-cyan-900/60 text-cyan-300":state.timerRunning?"bg-green-900/60 text-green-300":"bg-slate-800 text-slate-400"}`}>
            {state.status==="cleaning"?`🧹 ${Math.round(state.cleaningProgress)}%`:fmtTime(state.timeLeft)}
          </span>
        </div>
        <div className="px-2.5 pb-2.5">
          <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
            <motion.div className="h-full rounded-full"
              style={{ backgroundColor:state.status==="completed"?"#60a5fa":station.color }}
              animate={{ width:`${state.status==="cleaning"?state.cleaningProgress:state.status==="completed"?100:progress}%`}}
              transition={{ duration:.4 }}/>
          </div>
        </div>
        <motion.div className="absolute top-2 right-2 w-1.5 h-1.5 rounded-full"
          style={{ backgroundColor:state.power?station.color:"#334155" }}
          animate={{ opacity:state.power?[1,.4,1]:1 }} transition={{ duration:2, repeat:state.power?Infinity:0 }}/>
      </div>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity:0, height:0 }} animate={{ opacity:1, height:"auto" }} exit={{ opacity:0, height:0 }} className="overflow-hidden">
            <div className="mt-2 rounded-2xl border border-slate-700 bg-slate-900 p-3.5 space-y-3 z-50 relative">
              <p className="text-[9px] font-bold text-slate-500 uppercase tracking-[.15em]">Control Panel</p>
              {([
                { label:"Power",  key:"power",  color:"bg-green-500",  icon:<Power size={9}/> },
                { label:"Heater", key:"heater", color:"bg-orange-500", icon:<Thermometer size={9}/> },
                ...(station.hasFilter?[{ label:"Filter", key:"filter", color:"bg-cyan-500", icon:<Droplets size={9}/> }]:[]),
              ] as {label:string;key:string;color:string;icon:JSX.Element}[]).map(item => (
                <div key={item.key} className="flex items-center justify-between">
                  <span className="text-[11px] text-slate-300 flex items-center gap-1.5">{item.icon} {item.label}</span>
                  <button onClick={e=>{ e.stopPropagation(); onUpdate({[item.key]:!(state as any)[item.key]} as any) }}
                    className={`w-10 h-5 rounded-full transition-all relative ${(state as any)[item.key]?item.color:"bg-slate-700"}`}>
                    <div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all ${(state as any)[item.key]?"left-5":"left-0.5"}`}/>
                  </button>
                </div>
              ))}
              <div className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-[10px] text-slate-400">Target Temp</span>
                  <span className={`text-[10px] font-bold ${tempWarn?"text-red-400":"text-orange-300"}`}>{state.targetTemp}°C</span>
                </div>
                <input type="range" min="20" max="100" value={state.targetTemp} onClick={e=>e.stopPropagation()}
                  onChange={e=>onUpdate({ targetTemp:+e.target.value })} className="w-full h-1 accent-orange-400"/>
              </div>
              <div className="flex gap-1.5">
                <button disabled={!state.power||state.status==="cleaning"}
                  onClick={e=>{ e.stopPropagation(); onUpdate({ timerRunning:!state.timerRunning, status:!state.timerRunning?"running":"idle" }) }}
                  className={`flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg text-[10px] font-bold disabled:opacity-40 ${state.timerRunning?"bg-red-700 text-white":"bg-green-600 text-white"}`}>
                  {state.timerRunning?<><Square size={8}/>Stop</>:<><Play size={8}/>Start</>}
                </button>
                <button onClick={e=>{ e.stopPropagation(); onUpdate({ timeLeft:state.totalTime, timerRunning:false, status:"idle", cleaningProgress:0 }) }}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-700 text-slate-300 hover:bg-slate-600">
                  <RotateCcw size={9}/>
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

// ════════════════════════════════════════════════════════════
// PROCESS TIME PANEL — modal dialog
// ════════════════════════════════════════════════════════════
function ProcessTimePanel({ states, onUpdate, onClose }:
  { states: Record<string,StationState>; onUpdate:(id:string,p:Partial<StationState>)=>void; onClose:()=>void }) {
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/75 backdrop-blur-sm" />
      <motion.div initial={{ opacity:0, scale:.93, y:16 }} animate={{ opacity:1, scale:1, y:0 }}
        className="relative bg-slate-900 border border-slate-700 rounded-2xl p-6 w-full max-w-lg shadow-2xl"
        onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-5">
          <div>
            <div className="flex items-center gap-2">
              <Timer size={14} className="text-blue-400"/>
              <span className="text-white font-bold text-sm">Process Time Settings / 処理時間設定</span>
            </div>
            <p className="text-[10px] text-slate-500 font-mono mt-0.5">Atur durasi waktu proses tiap stasiun</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-800"><X size={15}/></button>
        </div>
        <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1 scada-scroll">
          {STATIONS.map(st => {
            const s = states[st.id]
            const isRunning = s.status === "running" || s.status === "cleaning"
            return (
              <div key={st.id} className={`p-3 rounded-xl border transition-colors ${isRunning?"border-green-900/60 bg-green-950/20":"border-slate-700 bg-slate-800"}`}>
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor:st.color }}/>
                  <span className="text-xs font-bold text-white">{st.jp}</span>
                  <span className="text-[9px] text-slate-500">{st.en}</span>
                  {isRunning && <span className="ml-auto text-[8px] px-1.5 py-0.5 rounded bg-green-900/60 text-green-400 font-bold">RUNNING</span>}
                </div>
                <div className="flex items-center gap-3">
                  <input type="range" min={10} max={900} step={10} value={s.totalTime}
                    disabled={isRunning}
                    onChange={e => { const t=parseInt(e.target.value); onUpdate(st.id,{totalTime:t, timeLeft:Math.min(s.timeLeft,t)}) }}
                    className="flex-1 h-1.5 accent-blue-400 disabled:opacity-40"/>
                  <input type="number" min={10} max={900} step={10} value={s.totalTime}
                    disabled={isRunning}
                    onChange={e => { const t=parseInt(e.target.value)||10; onUpdate(st.id,{totalTime:t, timeLeft:Math.min(s.timeLeft,t)}) }}
                    className="w-16 bg-slate-900 border border-slate-600 rounded-lg px-2 py-1 text-xs font-mono text-blue-300 text-right focus:outline-none focus:border-blue-500 disabled:opacity-40"/>
                  <span className="text-[10px] font-mono text-slate-400 w-10 shrink-0">{fmtTime(s.totalTime)}</span>
                </div>
                <div className="mt-1.5 h-1 bg-slate-700 rounded-full overflow-hidden">
                  <div className="h-full rounded-full transition-all duration-500"
                    style={{ width:`${s.totalTime>0?((s.totalTime-s.timeLeft)/s.totalTime*100):0}%`, backgroundColor:st.color }}/>
                </div>
              </div>
            )
          })}
        </div>
        <div className="mt-4 pt-4 border-t border-slate-700 grid grid-cols-2 gap-3">
          <button onClick={() => STATIONS.forEach(st => onUpdate(st.id,{totalTime:st.defaultTime,timeLeft:st.defaultTime}))}
            className="py-2.5 rounded-xl border border-slate-700 text-slate-300 hover:bg-slate-800 text-xs font-medium flex items-center justify-center gap-1.5">
            <RefreshCw size={11}/> Reset Default
          </button>
          <button onClick={onClose}
            className="py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs flex items-center justify-center gap-1.5">
            <CheckCircle2 size={11}/> Simpan & Tutup
          </button>
        </div>
      </motion.div>
    </div>
  )
}

// ════════════════════════════════════════════════════════════
// INSTRUMENT MONITOR PANEL
// ════════════════════════════════════════════════════════════
interface UtilEquip {
  chiller:    { on:boolean; setTemp:number }
  shower:     { on:boolean; pressure:number }
  filtration: { on:boolean; flowRate:number }
}

function InstrumentMonitorPanel({ states, util, onUtil }:
  { states:Record<string,StationState>; util:UtilEquip; onUtil:(u:UtilEquip)=>void }) {

  const dasshi  = states["dasshi"]
  const denkai  = states["denkai"]
  const mekki   = states["mekki"]
  const anyOn   = STATIONS.some(s => states[s.id].power)

  const avgFilterDirty = parseFloat(
    (["dasshi","denkai","mekki","irodzuke","shiage"].reduce((a,id) => a + (states[id]?.filterDirty??0), 0) / 5).toFixed(1)
  )
  const chillerLoad = Math.max(0, Math.min(100, Math.round(
    (STATIONS.filter(s=>states[s.id].heater&&states[s.id].power).length / STATIONS.length)*100
  )))

  const GaugeBar = ({ val, max, color, label, unit }:{val:number;max:number;color:string;label:string;unit:string}) => (
    <div>
      <div className="flex justify-between text-[8px] mb-0.5">
        <span className="text-slate-500">{label}</span>
        <span className="font-mono font-bold" style={{color}}>{val}<span className="text-slate-500">{unit}</span></span>
      </div>
      <div className="h-1.5 bg-slate-700 rounded-full overflow-hidden">
        <motion.div className="h-full rounded-full" style={{backgroundColor:color}}
          animate={{width:`${Math.min(100,(val/max)*100)}%`}} transition={{duration:.6}}/>
      </div>
    </div>
  )

  const EquipCard = ({ title, icon, color, on, children }:
    { title:string; icon:React.ReactNode; color:string; on:boolean; children:React.ReactNode }) => (
    <div className={`p-3 rounded-xl border transition-all ${on?"bg-slate-800/80":"bg-slate-900/40 opacity-60"}`}
      style={{borderColor:on?color+"60":"#334155"}}>
      <div className="flex items-center gap-2 mb-2.5">
        <div className="w-5 h-5 rounded-lg flex items-center justify-center" style={{backgroundColor:color+"25"}}>
          <div style={{color}}>{icon}</div>
        </div>
        <span className="text-[10px] font-bold text-slate-200 flex-1">{title}</span>
        <div className={`w-1.5 h-1.5 rounded-full ${on?"animate-pulse":"bg-slate-600"}`} style={{backgroundColor:on?color:undefined}}/>
      </div>
      <div className="space-y-1.5">{children}</div>
    </div>
  )

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
      <div className="flex items-center gap-2 mb-4">
        <Gauge size={10} className="text-cyan-400"/>
        <p className="text-[9px] font-mono text-slate-500 uppercase tracking-[.15em] flex-1">
          Instrument Monitor / 計器盤
        </p>
        <span className="text-[8px] font-mono text-slate-600 border border-slate-700 rounded px-1.5 py-0.5">
          UTILITY EQUIPMENT
        </span>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-2.5">

        {/* ── Chiller ── */}
        <EquipCard title="Chiller / 冷却機" icon={<Snowflake size={10}/>} color="#38bdf8" on={util.chiller.on&&anyOn}>
          <GaugeBar label="Load" val={chillerLoad} max={100} color="#38bdf8" unit="%"/>
          <div className="flex justify-between text-[8px]">
            <span className="text-slate-500">Set Temp</span>
            <span className="font-mono text-sky-300">{util.chiller.setTemp}°C</span>
          </div>
          <input type="range" min={10} max={30} step={1} value={util.chiller.setTemp}
            onChange={e => onUtil({...util,chiller:{...util.chiller,setTemp:+e.target.value}})}
            className="w-full h-1 accent-sky-400"/>
          <button onClick={() => onUtil({...util,chiller:{...util.chiller,on:!util.chiller.on}})}
            className={`w-full py-1 rounded-lg text-[8px] font-bold transition-colors ${util.chiller.on?"bg-sky-900/60 text-sky-300 border border-sky-800":"bg-slate-800 text-slate-500 border border-slate-700"}`}>
            {util.chiller.on?"ON ●":"OFF ○"}
          </button>
        </EquipCard>

        {/* ── Shower Rinse ── */}
        <EquipCard title="Shower Rinse" icon={<Waves size={10}/>} color="#34d399"
          on={util.shower.on && STATIONS.some(s=>states[s.id].status==="running")}>
          <GaugeBar label="Pressure" val={util.shower.pressure} max={6} color="#34d399" unit=" bar"/>
          <div className="flex justify-between text-[8px]">
            <span className="text-slate-500">Flow</span>
            <span className="font-mono text-emerald-300">{(util.shower.pressure*12).toFixed(0)} L/min</span>
          </div>
          <input type="range" min={0.5} max={6} step={0.5} value={util.shower.pressure}
            onChange={e => onUtil({...util,shower:{...util.shower,pressure:+e.target.value}})}
            className="w-full h-1 accent-emerald-400"/>
          <button onClick={() => onUtil({...util,shower:{...util.shower,on:!util.shower.on}})}
            className={`w-full py-1 rounded-lg text-[8px] font-bold transition-colors ${util.shower.on?"bg-emerald-900/60 text-emerald-300 border border-emerald-800":"bg-slate-800 text-slate-500 border border-slate-700"}`}>
            {util.shower.on?"ON ●":"OFF ○"}
          </button>
        </EquipCard>

        {/* ── Filtrasi ── */}
        <EquipCard title="Filtrasi / 濾過" icon={<Wind size={10}/>} color="#a78bfa" on={util.filtration.on&&anyOn}>
          <GaugeBar label="Flow Rate" val={util.filtration.flowRate} max={100} color="#a78bfa" unit=" L/h"/>
          <GaugeBar label="Filter Dirty" val={avgFilterDirty} max={100}
            color={avgFilterDirty>70?"#ef4444":avgFilterDirty>40?"#f59e0b":"#a78bfa"} unit="%"/>
          <input type="range" min={20} max={100} step={5} value={util.filtration.flowRate}
            onChange={e => onUtil({...util,filtration:{...util.filtration,flowRate:+e.target.value}})}
            className="w-full h-1 accent-violet-400"/>
          <button onClick={() => onUtil({...util,filtration:{...util.filtration,on:!util.filtration.on}})}
            className={`w-full py-1 rounded-lg text-[8px] font-bold transition-colors ${util.filtration.on?"bg-violet-900/60 text-violet-300 border border-violet-800":"bg-slate-800 text-slate-500 border border-slate-700"}`}>
            {util.filtration.on?"ON ●":"OFF ○"}
          </button>
        </EquipCard>

        {/* ── Rokaki Dasshi ── */}
        <EquipCard title="Rokaki Dasshi / 脱脂" icon={<Droplets size={10}/>} color="#8b5cf6" on={dasshi.power}>
          <div className="flex justify-between text-[8px]">
            <span className="text-slate-500">Status</span>
            <span className={`font-bold ${dasshi.status==="running"?"text-green-400":dasshi.status==="completed"?"text-blue-400":"text-slate-400"}`}>
              {dasshi.status.toUpperCase()}
            </span>
          </div>
          <GaugeBar label="Temp" val={Math.round(dasshi.temp)} max={90} color="#8b5cf6" unit="°C"/>
          <div className="flex justify-between text-[8px]">
            <span className="text-slate-500">pH</span>
            <span className="font-mono text-violet-300">{dasshi.power?dasshi.pH.toFixed(1):"—"}</span>
          </div>
          <div className="flex justify-between text-[8px]">
            <span className="text-slate-500">Sisa Waktu</span>
            <span className="font-mono text-slate-300">{fmtTime(dasshi.timeLeft)}</span>
          </div>
        </EquipCard>

        {/* ── Denkai Dashi ── */}
        <EquipCard title="Denkai Dashi / 電解脱脂" icon={<Zap size={10}/>} color="#6366f1" on={denkai.power}>
          <div className="flex justify-between text-[8px]">
            <span className="text-slate-500">Status</span>
            <span className={`font-bold ${denkai.status==="running"?"text-green-400":denkai.status==="completed"?"text-blue-400":"text-slate-400"}`}>
              {denkai.status.toUpperCase()}
            </span>
          </div>
          <GaugeBar label="Voltage" val={denkai.voltage} max={12} color="#6366f1" unit=" V"/>
          <GaugeBar label="Current" val={denkai.current} max={10} color="#818cf8" unit=" A"/>
          <div className="flex justify-between text-[8px]">
            <span className="text-slate-500">Temp / pH</span>
            <span className="font-mono text-indigo-300">{Math.round(denkai.temp)}°C · {denkai.power?denkai.pH.toFixed(1):"—"}</span>
          </div>
        </EquipCard>

        {/* ── Mekki ── */}
        <EquipCard title="Mekki / めっき槽" icon={<FlaskConical size={10}/>} color="#10b981" on={mekki.power}>
          <div className="flex justify-between text-[8px]">
            <span className="text-slate-500">Status</span>
            <span className={`font-bold ${mekki.status==="running"?"text-green-400":mekki.status==="completed"?"text-blue-400":"text-slate-400"}`}>
              {mekki.status.toUpperCase()}
            </span>
          </div>
          <GaugeBar label="Voltage" val={mekki.voltage} max={24} color="#10b981" unit=" V"/>
          <GaugeBar label="Current" val={mekki.current} max={10} color="#34d399" unit=" A"/>
          <div className="flex justify-between text-[8px]">
            <span className="text-slate-500">Temp / pH</span>
            <span className="font-mono text-emerald-300">{Math.round(mekki.temp)}°C · {mekki.power?mekki.pH.toFixed(1):"—"}</span>
          </div>
        </EquipCard>

      </div>
    </div>
  )
}

// ════════════════════════════════════════════════════════════
// MAIN — ProductionLane
// ════════════════════════════════════════════════════════════
const DEFAULT_PAYLOAD: PayloadConfig = {
  partType:"Hex Nut / ナット", surfaceArea:12, targetThickness:5,
  currentEfficiency:95, platingRate:1.5, quantity:100, material:"nickel"
}

export default function ProductionLane() {
  const [phase,        setPhase]       = useState<"setup"|"simulation"|"result">("setup")
  const [plateColor,   setPlateColor]  = useState<PlateColor>("gold")
  const [customColor,  setCustomColor] = useState("#6366f1")
  const [states,       setStates]      = useState<Record<string,StationState>>(
    () => Object.fromEntries(STATIONS.map(s => [s.id, initStation(s)]))
  )
  const [itemPos,      setItemPos]     = useState(-1)
  const [itemLoaded,   setItemLoaded]  = useState(false)
  const [partName,     setPartName]    = useState("PART-001")
  const [logs,         setLogs]        = useState<LogEntry[]>([{ time:"00:00:00", msg:"システム待機 / System standby", type:"info" }])
  const [dialogSt,     setDialogSt]    = useState<string|null>(null)
  const [result,       setResult]      = useState<PlatingResult|null>(null)
  const [finalStates,  setFinalStates] = useState<Record<string,StationState>>(
    () => Object.fromEntries(STATIONS.map(s => [s.id, initStation(s)]))
  )
  // Payload + Calc
  const [payload,        setPayload]       = useState<PayloadConfig>(DEFAULT_PAYLOAD)
  const [calcResult,     setCalcResult]    = useState<CalcOutcome|null>(null)
  const [payloadOpen,    setPayloadOpen]   = useState(true)
  const [supervisorLocked, setSupervisorLocked] = useState(false)
  // Sequential AutoLoad
  const [autoSeqActive,  setAutoSeqActive] = useState(false)
  const [autoSeqIdx,     setAutoSeqIdx]    = useState(-1)
  // Progress monitor
  const [mekkiElapsed, setMekkiElapsed] = useState(0)
  const [thickHistory, setThickHistory] = useState<ThickPt[]>([])
  // Job history
  const [jobHistory,   setJobHistory]  = useState<JobRecord[]>(() => {
    try { return JSON.parse(localStorage.getItem("mekki_jobs")||"[]") } catch { return [] }
  })
  const [historyOpen,  setHistoryOpen] = useState(false)
  // Sim speed (1x / 2x / 5x / 10x)
  const [simSpeed,    setSimSpeed]    = useState<1|2|5|10>(1)
  const simSpeedRef  = useRef<number>(1)
  simSpeedRef.current = simSpeed
  // Process time panel
  const [processTimeOpen, setProcessTimeOpen] = useState(false)
  // Utility equipment monitor
  const [utilEquip, setUtilEquip] = useState<UtilEquip>({
    chiller:    { on:true,  setTemp:18 },
    shower:     { on:true,  pressure:3.0 },
    filtration: { on:true,  flowRate:80 },
  })

  const now = () => new Date().toTimeString().slice(0,8)
  const addLog = useCallback((msg:string, type:LogEntry["type"]="info") => {
    setLogs(l => [{ time:now(), msg, type }, ...l].slice(0,80))
  }, [])
  const update = useCallback((id:string, patch:Partial<StationState>) => {
    setStates(prev => ({ ...prev, [id]:{ ...prev[id], ...patch } }))
  }, [])

  // Auto-calc whenever payload changes
  useEffect(() => {
    try { setCalcResult(calcPayload(payload)) } catch { setCalcResult(null) }
  }, [payload])

  // ── Simulation tick ─────────────────────────────────────
  const statesRef = useRef(states)
  statesRef.current = states
  const payloadRef = useRef(payload)
  payloadRef.current = payload

  useEffect(() => {
    if (phase !== "simulation") return
    const t = setInterval(() => {
      setStates(prev => {
        const next = { ...prev }
        STATIONS.forEach(s => {
          const st = prev[s.id]
          if (!st.power) return
          const sp = simSpeedRef.current
          let temp = st.temp
          if (st.heater && temp < st.targetTemp) temp = Math.min(st.targetTemp, temp + .5*sp)
          else if (!st.heater && temp > 25) temp = Math.max(25, temp - .3*sp)
          let pH = s.basePH < 0 ? -1 : Math.max(0, s.basePH + (Math.random()-.5)*.1)
          let { timeLeft, timerRunning, status, cleaningProgress, usedTime } = st
          let filterDirty = st.filterDirty
          if (!st.filter && st.timerRunning) filterDirty = Math.min(100, filterDirty + .3*sp)
          else if (st.filter) filterDirty = Math.max(0, filterDirty - .1*sp)
          if (status==="cleaning") {
            cleaningProgress = Math.min(100, cleaningProgress + (100/8)*sp)
            if (cleaningProgress >= 100) { cleaningProgress=0; status="completed"; filterDirty=0; addLog(`🧹 ${s.jp} 洗浄完了`,"ok") }
          } else if (timerRunning && timeLeft > 0) {
            timeLeft = Math.max(0, timeLeft - sp); usedTime += sp
            if (timeLeft <= 0) {
              timeLeft=0; timerRunning=false
              if (s.hasFilter) { status="cleaning"; cleaningProgress=0; addLog(`🌊 ${s.jp} 洗浄開始`,"info") }
              else { status="completed"; addLog(`✅ ${s.jp} 完了`,"ok") }
            }
          }
          next[s.id] = { ...st, temp, pH, filterDirty, timeLeft, timerRunning, status, cleaningProgress, usedTime }
        })
        return next
      })

      // Thickness progress tracking for めっき
      setStates(cur => {
        const mekki = cur["mekki"]
        if (mekki.timerRunning) {
          setMekkiElapsed(e => {
            const ne = e + simSpeedRef.current
            const eff = payloadRef.current.currentEfficiency / 100
            const μm  = parseFloat(((mekki.current * ne * eff) / 100).toFixed(4))
            setThickHistory(h => [...h, { t:ne, μm, target:payloadRef.current.targetThickness }].slice(-120))
            return ne
          })
        }
        return cur
      })
    }, 1000)
    return () => clearInterval(t)
  }, [phase, addLog])

  const handleStart = (color:PlateColor, hex:string) => {
    setPlateColor(color); setCustomColor(hex); setPhase("simulation")
    addLog("⚡ シミュレーション開始 / Simulation started","ok")
  }

  // ── Sequential AutoLoad effect ──────────────────────────
  useEffect(() => {
    if (!autoSeqActive || autoSeqIdx < 0 || autoSeqIdx >= STATIONS.length) return
    const currentStation = STATIONS[autoSeqIdx]
    const st = states[currentStation.id]
    if (st.status === "completed") {
      const nextIdx = autoSeqIdx + 1
      if (nextIdx >= STATIONS.length) {
        setAutoSeqActive(false)
        setAutoSeqIdx(-1)
        setItemLoaded(false)
        setItemPos(-1)
        addLog("🏁 AUTO LOAD selesai — semua proses berurutan selesai!", "ok")
      } else {
        setItemPos(nextIdx)
        setAutoSeqIdx(nextIdx)
        update(STATIONS[nextIdx].id, { timerRunning: true, status: "running" })
        addLog(`→ Auto: ${STATIONS[nextIdx].jp} (${STATIONS[nextIdx].en}) dimulai`, "info")
      }
    }
  }, [states, autoSeqActive, autoSeqIdx])

  const handleAutoLoad = () => {
    if (!calcResult) return
    const c = Math.min(Math.max(calcResult.suggestedCurrent, 0.5), 10)
    const v = parseFloat(((calcResult.voltageMin+calcResult.voltageMax)/2).toFixed(1))
    const t = calcResult.estimatedTime

    // Power ON all stations + set parameters — but do NOT start timers yet
    STATIONS.forEach(s => update(s.id, { power:true, heater:true, filter:s.hasFilter, timerRunning:false, status:"idle" }))
    update("mekki",  { current:c, voltage:v, totalTime:t, timeLeft:t, power:true, heater:true, filter:true })
    update("denkai", { current:2, voltage:calcResult.voltageMin>4?calcResult.voltageMin:6, totalTime:180, timeLeft:180, power:true, heater:true, filter:true })

    addLog(`🤖 AUTO LOAD BERURUTAN: ${payload.partType} × ${payload.quantity}pcs | I=${c}A V=${v}V t=${fmtTime(t)}`, "ok")
    addLog(`📦 Barang dimuat — memulai dari ${STATIONS[0].jp} (${STATIONS[0].en})`, "info")

    // Load item and start sequential process
    setTimeout(() => {
      setItemLoaded(true)
      setItemPos(0)
      setAutoSeqActive(true)
      setAutoSeqIdx(0)
      update(STATIONS[0].id, { timerRunning:true, status:"running" })
      addLog(`▶ Proses ${STATIONS[0].jp} dimulai`, "info")
    }, 600)
  }

  const handleFinish = () => {
    const r = calcPlatingResult(states)
    setResult(r)
    setFinalStates({ ...states })
    setPhase("result")
    const job: JobRecord = {
      id:Date.now().toString(), date:new Date().toLocaleDateString(),
      partType:payload.partType, material:payload.material,
      plateColor, targetThickness:payload.targetThickness,
      quantity:payload.quantity, calcResult, qualityResult:r,
    }
    const updated = [job, ...jobHistory].slice(0,20)
    setJobHistory(updated)
    try { localStorage.setItem("mekki_jobs", JSON.stringify(updated)) } catch {}
  }

  const exportJob = (j: JobRecord) => {
    const report = { ...j, exportedAt:new Date().toISOString(), scadaStates:states }
    const blob = new Blob([JSON.stringify(report, null, 2)], { type:"application/json" })
    const url  = URL.createObjectURL(blob)
    const a    = document.createElement("a")
    a.href = url; a.download = `mekki-report-${j.id}.json`; a.click()
    URL.revokeObjectURL(url)
  }

  const exportCurrentReport = () => {
    const report = {
      exportedAt: new Date().toISOString(), payload, calcResult,
      plateColor, thicknessHistory: thickHistory,
      simulationResult: result, stationStates: states,
    }
    const blob = new Blob([JSON.stringify(report, null, 2)], { type:"application/json" })
    const url  = URL.createObjectURL(blob)
    const a    = document.createElement("a")
    a.href = url; a.download = `mekki-session-${Date.now()}.json`; a.click()
    URL.revokeObjectURL(url)
  }

  const handleReset = () => {
    setPhase("setup")
    setStates(Object.fromEntries(STATIONS.map(s => [s.id, initStation(s)])))
    setItemPos(-1); setItemLoaded(false); setResult(null)
    setMekkiElapsed(0); setThickHistory([])
    setAutoSeqActive(false); setAutoSeqIdx(-1)
    setLogs([{ time:now(), msg:"システムリセット / System reset","type":"info" }])
  }

  const powerAllOn  = () => { STATIONS.forEach(s => update(s.id, { power:true, heater:true, filter:s.hasFilter, status:"idle" })); addLog("⚡ 全機器 ON","ok") }
  const powerAllOff = () => { STATIONS.forEach(s => update(s.id, { power:false, heater:false, timerRunning:false, status:"idle" })); addLog("🔴 全機器 OFF","warn") }
  const startAll    = () => { STATIONS.forEach(s => { if (states[s.id].power) update(s.id, { timerRunning:true, status:"running" }) }); addLog("▶ 全タイマー開始","info") }
  const loadItem    = () => { setItemLoaded(true); setItemPos(-1); addLog(`📦 ${partName} ロード完了`,"info") }
  const advanceItem = () => setItemPos(prev => {
    const nx = prev+1
    if (nx >= STATIONS.length) { addLog(`🏁 ${partName} 全工程完了!`,"ok"); setItemLoaded(false); return -1 }
    addLog(`→ ${partName} : ${STATIONS[nx].jp} へ移動`,"info"); return nx
  })

  const anyRunning = STATIONS.some(s => states[s.id].status === "running")
  const runCount   = STATIONS.filter(s => states[s.id].status === "running").length
  const cleanCount = STATIONS.filter(s => states[s.id].status === "cleaning").length
  const doneCount  = STATIONS.filter(s => states[s.id].status === "completed").length
  const allDone    = doneCount === STATIONS.length
  const dialogStation = dialogSt ? STATIONS.find(s => s.id===dialogSt) : null

  // ── Render
  if (phase==="setup") return <ColorSelector onStart={handleStart}/>
  if (phase==="result" && result) return <ResultPanel result={result} plateColor={plateColor} customColor={customColor} onReset={handleReset} payload={payload} calcResult={calcResult} stationStates={finalStates}/>

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col overflow-hidden">

      {/* ── SCADA Header ── */}
      <div className="bg-slate-900 border-b border-slate-800 px-4 py-2.5 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <motion.div className="w-2 h-2 rounded-full bg-green-400"
            animate={{ opacity:[1,.3,1] }} transition={{ duration:2, repeat:Infinity }}/>
          <span className="font-mono font-bold text-green-400 tracking-widest text-sm">ELECTROSIM SCADA v2.0</span>
          <span className="text-slate-500 text-xs font-mono hidden md:inline">めっき生産ライン</span>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-3 text-xs font-mono">
            <span className="text-green-400 flex items-center gap-1"><Activity size={11}/> RUN:{runCount}</span>
            <span className="text-cyan-400">🧹 CLEAN:{cleanCount}</span>
            <span className="text-blue-400 flex items-center gap-1"><CheckCircle2 size={11}/> DONE:{doneCount}</span>
          </div>
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-800 border border-slate-700">
            <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor:plateColor==="custom"?customColor:PLATE_COLORS[plateColor].color }}/>
            <span className="text-slate-300 text-[10px]">{PLATE_COLORS[plateColor].label.split("/")[0].trim()}</span>
          </div>
          <button onClick={exportCurrentReport}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-slate-400 hover:text-white hover:bg-slate-700 text-[10px] font-mono transition-colors">
            <Download size={11}/> Export
          </button>
          <button onClick={() => setHistoryOpen(o=>!o)}
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-[10px] font-mono transition-colors ${historyOpen?"bg-indigo-900/40 border-indigo-700 text-indigo-300":"bg-slate-800 border-slate-700 text-slate-400 hover:text-white hover:bg-slate-700"}`}>
            <History size={11}/> History ({jobHistory.length})
          </button>
        </div>
      </div>

      {/* ── Top Indicator Panel ── */}
      <TopIndicatorPanel stations={STATIONS} states={states}/>

      {/* ── Body ── */}
      <div className="flex-1 flex min-h-0 overflow-hidden">

        {/* ── LEFT: Payload + Decision + Progress ── */}
        <PayloadPanel payload={payload} onChange={setPayload} calcResult={calcResult}
          onAutoLoad={handleAutoLoad} collapsed={!payloadOpen} onToggle={()=>setPayloadOpen(o=>!o)}
          locked={supervisorLocked} onToggleLock={()=>setSupervisorLocked(l=>!l)} autoSeqActive={autoSeqActive}/>

        {/* ── RIGHT: SCADA main area ── */}
        <div className="flex-1 flex flex-col gap-3 p-4 overflow-y-auto scada-scroll min-w-0">

          {/* Master Controls */}
          <div className="flex flex-wrap items-center gap-2.5 bg-slate-900 border border-slate-800 rounded-2xl px-4 py-3 shrink-0">
            <span className="text-[9px] font-mono text-slate-500 uppercase tracking-[.15em] mr-1">MASTER</span>
            <button onClick={powerAllOn}  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-green-600 hover:bg-green-500 text-white text-xs font-bold"><Power size={11}/> ALL ON</button>
            <button onClick={powerAllOff} className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-700 hover:bg-red-600 text-white text-xs font-bold"><Power size={11}/> ALL OFF</button>
            <button onClick={startAll}    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold"><Play size={11}/> START ALL</button>

            {/* Process Time button */}
            <button onClick={() => setProcessTimeOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 border border-slate-700 hover:border-blue-700 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-bold transition-colors">
              <Timer size={11}/> Atur Waktu
            </button>

            {/* Speed controls */}
            <div className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-800 border border-slate-700">
              <FastForward size={10} className={simSpeed>1?"text-amber-400":"text-slate-500"}/>
              {([1,2,5,10] as const).map(sp => (
                <button key={sp} onClick={() => setSimSpeed(sp)}
                  className={`px-2 py-0.5 rounded-lg text-[10px] font-bold transition-all ${simSpeed===sp?"bg-amber-500 text-white shadow-sm shadow-amber-900":"text-slate-500 hover:text-white"}`}>
                  {sp}×
                </button>
              ))}
            </div>

            {allDone && (
              <button onClick={handleFinish}
                className="flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-600 text-white text-xs font-bold animate-pulse">
                <Award size={11}/> Lihat Hasil
              </button>
            )}
            {autoSeqActive && (
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-900/40 border border-emerald-700 text-emerald-300 text-[10px] font-mono">
                <motion.div className="w-2 h-2 rounded-full bg-emerald-400"
                  animate={{ opacity:[1,.3,1] }} transition={{ duration:.6, repeat:Infinity }}/>
                AUTO SEQ: {autoSeqIdx>=0&&autoSeqIdx<STATIONS.length?`${STATIONS[autoSeqIdx].jp} (${autoSeqIdx+1}/${STATIONS.length})`:"selesai"}
              </div>
            )}
            <div className="flex-1"/>
            <div className="flex items-center gap-2 border-l border-slate-700 pl-3">
              <span className="text-[9px] text-slate-500 font-mono">ITEM:</span>
              <input value={partName} onChange={e => setPartName(e.target.value)}
                disabled={autoSeqActive}
                className="bg-slate-800 border border-slate-700 rounded-lg px-2 py-1.5 text-xs font-mono text-green-300 w-24 focus:outline-none focus:border-green-500 disabled:opacity-50"/>
              <button onClick={loadItem} disabled={itemLoaded || autoSeqActive}
                className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold disabled:opacity-40">Load</button>
              {itemLoaded && !autoSeqActive && (
                <button onClick={advanceItem}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold">→ Advance</button>
              )}
            </div>
          </div>

          {/* Production Lane */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 overflow-x-auto scada-scroll shrink-0">
            <p className="text-[9px] font-mono text-slate-500 uppercase tracking-[.15em] mb-4">Production Flow / 生産ライン</p>
            <div className="flex items-end gap-0.5 min-w-max">
              {/* Load bay */}
              <div className="flex-shrink-0 w-24 flex flex-col items-center">
                <div className="w-full rounded-2xl border-2 border-dashed border-slate-700 bg-slate-800/50 h-28 flex items-center justify-center mb-2">
                  <AnimatePresence>
                    {itemLoaded && itemPos===-1 ? (
                      <motion.div key="item" initial={{ scale:0 }} animate={{ y:[0,-5,0], scale:1 }} transition={{ duration:2, repeat:Infinity, scale:{duration:.3} }}
                        className="w-11 h-8 rounded-lg border-2 shadow-lg"
                        style={{ backgroundColor:(plateColor==="custom"?customColor:PLATE_COLORS[plateColor].color)+"80",
                                 borderColor:plateColor==="custom"?customColor:PLATE_COLORS[plateColor].color }}/>
                    ) : <span className="text-3xl">📦</span>}
                  </AnimatePresence>
                </div>
                <p className="text-[9px] text-slate-500 font-mono">LOAD / 入荷</p>
              </div>

              {STATIONS.map((station, idx) => (
                <div key={station.id} className="flex items-end gap-0.5">
                  <AnimatedPipe active={anyRunning || itemPos >= idx} color={station.color} idx={idx}/>
                  <MachineStation station={station} state={states[station.id]}
                    isActive={itemPos===idx} itemHere={itemPos===idx&&itemLoaded}
                    plateColor={plateColor} customColor={customColor}
                    onUpdate={p => update(station.id, p)}
                    onOpenDialog={() => setDialogSt(station.id)}/>
                </div>
              ))}

              <AnimatedPipe active={allDone} color="#10b981" idx={STATIONS.length}/>
              <div className="flex-shrink-0 w-24 flex flex-col items-center">
                <div className="w-full rounded-2xl border-2 border-dashed border-emerald-900 bg-emerald-950/30 h-28 flex items-center justify-center mb-2">
                  {allDone ? <CheckCircle2 size={28} className="text-emerald-400"/> : <span className="text-3xl">🏭</span>}
                </div>
                <p className="text-[9px] text-slate-500 font-mono">UNLOAD / 完成品</p>
              </div>
            </div>
          </div>

          {/* Bottom grid: Status + Log */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 shrink-0">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
              <p className="text-[9px] font-mono text-slate-500 uppercase tracking-[.15em] mb-3">System Status</p>
              <div className="space-y-1.5">
                {STATIONS.map(s => {
                  const st = states[s.id]
                  return (
                    <div key={s.id} className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-slate-800/60">
                      <div className="w-2 h-2 rounded-full" style={{ backgroundColor:st.power?s.color:"#334155" }}/>
                      <span className="text-[11px] font-bold text-slate-300 w-18 shrink-0">{s.jp}</span>
                      <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold shrink-0 ${
                        st.status==="running"?"bg-green-900/60 text-green-300":
                        st.status==="cleaning"?"bg-cyan-900/60 text-cyan-300":
                        st.status==="completed"?"bg-blue-900/60 text-blue-300":"bg-slate-700 text-slate-400"}`}>
                        {st.status.toUpperCase()}
                      </span>
                      <span className="text-[10px] text-slate-500 flex-1 text-right font-mono">
                        {Math.round(st.temp)}°C {s.basePH>0?`· pH ${st.pH.toFixed(1)}`:""} · {fmtTime(st.timeLeft)}
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-col min-h-0">
              <p className="text-[9px] font-mono text-slate-500 uppercase tracking-[.15em] mb-3 flex items-center gap-1.5 shrink-0">
                <Clock size={10}/> Event Log
              </p>
              <div className="flex-1 space-y-1 overflow-y-auto scada-log-scroll max-h-52">
                {logs.map((log,i) => (
                  <div key={i} className={`text-[10px] font-mono flex gap-2 px-2 py-1.5 rounded-lg ${
                    log.type==="warn"?"bg-yellow-950/40 text-yellow-300":
                    log.type==="ok"?"bg-green-950/40 text-green-300":"text-slate-400"}`}>
                    <span className="text-slate-600 shrink-0">{log.time}</span>
                    <span>{log.msg}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Instrument Monitor Panel */}
          <InstrumentMonitorPanel states={states} util={utilEquip} onUtil={setUtilEquip}/>

          {/* Progress Monitor */}
          <ProgressMonitor
            history={thickHistory}
            target={payload.targetThickness}
            current={states["mekki"].current}
            elapsed={mekkiElapsed}
            totalTime={states["mekki"].totalTime}
            state={states["mekki"].status}/>

          {/* Decision Support */}
          <DecisionSupport calcResult={calcResult} states={states} payload={payload}/>

          {/* Job History (collapsible) */}
          <AnimatePresence>
            {historyOpen && (
              <motion.div initial={{ opacity:0, height:0 }} animate={{ opacity:1, height:"auto" }} exit={{ opacity:0, height:0 }} className="overflow-hidden">
                <JobHistoryPanel jobs={jobHistory}
                  onExport={exportJob}
                  onClear={() => { setJobHistory([]); try { localStorage.removeItem("mekki_jobs") } catch {} }}/>
              </motion.div>
            )}
          </AnimatePresence>

          <p className="text-center text-[9px] text-slate-700 font-mono pb-2">
            💡 Click station to expand · ⚙ gear = dialog control · Payload panel → AUTO LOAD to auto-configure SCADA
          </p>
        </div>
      </div>

      {/* ── Process Time Panel ── */}
      {processTimeOpen && (
        <ProcessTimePanel states={states} onUpdate={update} onClose={() => setProcessTimeOpen(false)}/>
      )}

      {/* ── Control Dialog ── */}
      {dialogSt && dialogStation && (
        <ControlDialog station={dialogStation} state={states[dialogSt]}
          onUpdate={p => update(dialogSt, p)} onClose={() => setDialogSt(null)}/>
      )}
    </div>
  )
}
