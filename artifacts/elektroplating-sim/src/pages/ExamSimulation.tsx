import { useState, useEffect, useRef } from "react"
import { motion, AnimatePresence } from "framer-motion"
import {
  Thermometer, Timer, Zap, Droplets,
  ChevronRight, CheckCircle2,
  Trophy, RotateCcw, Star, Target, Gauge as GaugeIcon
} from "lucide-react"

// ─── Types ────────────────────────────────────────────────────────────────────

type StepId = 1 | 2 | 3 | 4 | 5 | 6
type Grade = "A" | "B" | "C" | "D" | "F"

interface ParamResult {
  label: string
  value: number
  unit: string
  optimal: string
  score: number   // 0-100
  status: "perfect" | "good" | "warn" | "fail"
  msg: string
}

interface StepScore {
  stepId: StepId
  name: string
  paramResults: ParamResult[]
  totalScore: number   // 0-100
}

// ─── Step Definitions ─────────────────────────────────────────────────────────

const METALS = [
  { id: "copper", name: "Tembaga (Cu)", maxV: 6, optT: 40, ionColor: "#d97706", bathColor: "#3b82f620" },
  { id: "nickel", name: "Nikel (Ni)", maxV: 8, optT: 55, ionColor: "#9ca3af", bathColor: "#6b728020" },
  { id: "gold",   name: "Emas (Au)",   maxV: 6, optT: 60, ionColor: "#fbbf24", bathColor: "#f59e0b20" },
  { id: "silver", name: "Perak (Ag)",  maxV: 3, optT: 25, ionColor: "#e2e8f0", bathColor: "#94a3b820" },
  { id: "zinc",   name: "Seng (Zn)",   maxV: 5, optT: 30, ionColor: "#7dd3fc", bathColor: "#0ea5e920" },
]

// ─── Scoring helpers ──────────────────────────────────────────────────────────

function scoreInRange(val: number, min: number, max: number, optMin: number, optMax: number): { score: number; status: ParamResult["status"]; msg: string } {
  if (val >= optMin && val <= optMax) return { score: 100, status: "perfect", msg: "✓ Optimal!" }
  if (val >= min && val <= max) return { score: 70, status: "good", msg: "⚠ Dapat diterima, namun kurang optimal." }
  if (val < min) return { score: 20, status: "fail", msg: `✗ Terlalu rendah! Min: ${min}` }
  return { score: 20, status: "fail", msg: `✗ Terlalu tinggi! Max: ${max}` }
}

function statusColor(s: ParamResult["status"]) {
  return { perfect: "#10b981", good: "#f59e0b", warn: "#f97316", fail: "#ef4444" }[s]
}

function gradeFromScore(score: number): { grade: Grade; label: string; color: string } {
  if (score >= 90) return { grade: "A", label: "Sangat Baik — Lulus dengan Pujian!", color: "#10b981" }
  if (score >= 75) return { grade: "B", label: "Baik — Lulus", color: "#3b82f6" }
  if (score >= 60) return { grade: "C", label: "Cukup — Perlu Perbaikan", color: "#f59e0b" }
  if (score >= 45) return { grade: "D", label: "Kurang — Tidak Lulus", color: "#f97316" }
  return { grade: "F", label: "Gagal — Ulangi Simulasi", color: "#ef4444" }
}

// ─── Visual Components ────────────────────────────────────────────────────────

function SpeedMeter({ value, min, max, label, unit, color }: { value: number; min: number; max: number; label: string; unit: string; color: string }) {
  const pct = Math.max(0, Math.min(1, (value - min) / (max - min)))
  const angle = -135 + pct * 270
  return (
    <div className="flex flex-col items-center gap-1">
      <svg width="80" height="55" viewBox="0 0 80 55">
        <path d="M8,50 A34,34 0 0,1 72,50" fill="none" stroke="#1e293b" strokeWidth="8" strokeLinecap="round" />
        <path d="M8,50 A34,34 0 0,1 72,50" fill="none" stroke={color} strokeWidth="8" strokeLinecap="round"
          strokeDasharray={`${pct * 107} 107`} />
        <g transform={`rotate(${angle},40,50)`}>
          <line x1="40" y1="50" x2="40" y2="22" stroke="white" strokeWidth="2.5" strokeLinecap="round" />
        </g>
        <circle cx="40" cy="50" r="4" fill="white" />
      </svg>
      <p className="text-lg font-black font-mono leading-none" style={{ color }}>{value}</p>
      <p className="text-[10px] text-slate-400">{unit}</p>
      <p className="text-[10px] text-slate-500 font-medium">{label}</p>
    </div>
  )
}

function Tank({ bathColor, ionColor, isActive, coating }: { bathColor: string; ionColor: string; isActive: boolean; coating: number }) {
  const ions = Array.from({ length: 6 }, (_, i) => i)
  return (
    <svg viewBox="0 0 240 160" className="w-full max-w-xs mx-auto">
      {/* Tank body */}
      <rect x="20" y="40" width="200" height="110" rx="8" fill="#0f172a" stroke="#334155" strokeWidth="2" />
      {/* Liquid */}
      <rect x="22" y="60" width="196" height="88" rx="6" fill={bathColor || "#1e40af20"} />
      {/* Bubbles when active */}
      {isActive && [30, 60, 90, 120, 150, 180].map((x, i) => (
        <motion.circle key={i} cx={x + 20} r="3" fill="white" fillOpacity="0.4"
          initial={{ cy: 140, opacity: 0 }}
          animate={{ cy: 65, opacity: [0, 0.6, 0] }}
          transition={{ duration: 2, repeat: Infinity, delay: i * 0.35 }} />
      ))}
      {/* Anode */}
      <rect x="50" y="30" width="24" height="90" rx="4" fill={ionColor || "#d97706"} />
      <text x="62" y="26" textAnchor="middle" fontSize="9" fill="#ef4444" fontWeight="bold">+</text>
      <text x="62" y="130" textAnchor="middle" fontSize="7" fill="white" fillOpacity="0.8">Anoda</text>
      {/* Cathode */}
      <rect x="166" y="30" width="24" height="90" rx="4" fill="#64748b" />
      {/* Coating layer grows on cathode */}
      <motion.rect x="166" y={120 - coating * 0.8} width="24" height={coating * 0.8} rx="2"
        fill={ionColor || "#d97706"} fillOpacity="0.7"
        initial={false} animate={{ height: coating * 0.8, y: 120 - coating * 0.8 }}
        transition={{ duration: 1 }} />
      <text x="178" y="26" textAnchor="middle" fontSize="9" fill="#3b82f6" fontWeight="bold">−</text>
      <text x="178" y="130" textAnchor="middle" fontSize="7" fill="white" fillOpacity="0.8">Katoda</text>
      {/* Moving ions */}
      {isActive && ions.map(i => (
        <motion.circle key={i} cy={70 + i * 12} r="5" fill={ionColor || "#d97706"} fillOpacity="0.9"
          stroke="white" strokeWidth="0.8"
          initial={{ cx: 74 }}
          animate={{ cx: [74, 162] }}
          transition={{ duration: 2, repeat: Infinity, delay: i * 0.33, ease: "linear" }}>
          <title>Ion</title>
        </motion.circle>
      ))}
      {/* Wires */}
      <path d="M62,30 Q62,10 120,10 Q178,10 178,30" fill="none" stroke="#475569" strokeWidth="2" />
      {isActive && <motion.circle r="4" fill="#facc15"
        initial={false}
        animate={{ offsetDistance: ["0%", "100%"] } as Record<string, unknown>}
        style={{ offsetPath: "path('M62,30 Q62,10 120,10 Q178,10 178,30')" } as React.CSSProperties} />}
    </svg>
  )
}

function Oven({ temp, isActive }: { temp: number; isActive: boolean }) {
  return (
    <svg viewBox="0 0 200 140" className="w-full max-w-xs mx-auto">
      <rect x="20" y="30" width="160" height="100" rx="10" fill="#1e293b" stroke="#334155" strokeWidth="2" />
      <rect x="35" y="45" width="130" height="70" rx="6" fill="#0f172a" />
      {isActive && (
        <>
          {[0, 1, 2].map(i => (
            <motion.line key={i} x1={60 + i * 40} y1="115" x2={60 + i * 40} y2="55"
              stroke="#f97316" strokeWidth="2" strokeDasharray="4 4"
              animate={{ opacity: [0.3, 1, 0.3], strokeDashoffset: [0, -20] }}
              transition={{ duration: 1.5, repeat: Infinity, delay: i * 0.5 }} />
          ))}
          <motion.text x="100" y="88" textAnchor="middle" fontSize="22" fill="#f97316" fontWeight="black"
            animate={{ opacity: [0.7, 1, 0.7] }} transition={{ duration: 1, repeat: Infinity }}>
            {temp}°C
          </motion.text>
        </>
      )}
      {!isActive && <text x="100" y="88" textAnchor="middle" fontSize="14" fill="#475569">Siap</text>}
      <rect x="160" y="60" width="20" height="8" rx="4" fill={isActive ? "#ef4444" : "#334155"} />
      <rect x="160" y="78" width="20" height="8" rx="4" fill={isActive ? "#10b981" : "#334155"} />
      <text x="100" y="18" textAnchor="middle" fontSize="10" fill="#94a3b8" fontWeight="bold">INDUSTRIAL DRYER</text>
    </svg>
  )
}

function AcidTank({ time, isActive }: { time: number; isActive: boolean }) {
  return (
    <svg viewBox="0 0 200 140" className="w-full max-w-xs mx-auto">
      <rect x="30" y="30" width="140" height="100" rx="8" fill="#0f172a" stroke="#ef444460" strokeWidth="2" />
      <rect x="32" y="50" width="136" height="78" rx="6" fill="#ef444410" />
      {isActive && [40, 70, 100, 130, 160].map((x, i) => (
        <motion.circle key={i} cx={x} r="4" fill="#ef4444" fillOpacity="0.5"
          initial={{ cy: 125 }}
          animate={{ cy: [125, 55], opacity: [0, 0.8, 0] }}
          transition={{ duration: 1.8, repeat: Infinity, delay: i * 0.4 }} />
      ))}
      <text x="100" y="15" textAnchor="middle" fontSize="9" fill="#ef4444" fontWeight="bold">BAK ASAM (PICKLING)</text>
      <text x="100" y="95" textAnchor="middle" fontSize="11" fill="#ef4444" fontWeight="bold">H₂SO₄ / HCl</text>
      {isActive && <motion.text x="100" y="113" textAnchor="middle" fontSize="10" fill="#fca5a5"
        animate={{ opacity: [0.6, 1, 0.6] }} transition={{ duration: 1, repeat: Infinity }}>
        {time}s — mengaktivasi...
      </motion.text>}
    </svg>
  )
}

function DegreaseVat({ temp, isActive }: { temp: number; isActive: boolean }) {
  return (
    <svg viewBox="0 0 200 140" className="w-full max-w-xs mx-auto">
      <rect x="30" y="30" width="140" height="100" rx="8" fill="#0f172a" stroke="#8b5cf660" strokeWidth="2" />
      <rect x="32" y="55" width="136" height="73" rx="6" fill="#8b5cf620" />
      {isActive && [45, 80, 115, 150].map((x, i) => (
        <motion.circle key={i} cx={x} r="5" fill="#8b5cf6" fillOpacity="0.4"
          initial={{ cy: 125 }}
          animate={{ cy: [125, 60], scale: [1, 1.5, 0], opacity: [0, 0.7, 0] }}
          transition={{ duration: 2.2, repeat: Infinity, delay: i * 0.55 }} />
      ))}
      <text x="100" y="15" textAnchor="middle" fontSize="9" fill="#a78bfa" fontWeight="bold">BAK DEGREASING</text>
      <text x="100" y="93" textAnchor="middle" fontSize="11" fill="#a78bfa" fontWeight="bold">NaOH {temp}°C</text>
      {isActive && <motion.text x="100" y="112" textAnchor="middle" fontSize="9" fill="#c4b5fd"
        animate={{ opacity: [0.6, 1, 0.6] }} transition={{ duration: 1, repeat: Infinity }}>
        Melarutkan lemak & minyak...
      </motion.text>}
    </svg>
  )
}

// ─── Slider Input ──────────────────────────────────────────────────────────────

function ParamSlider({
  label, icon, value, min, max, step, unit, optMin, optMax, color,
  onChange
}: {
  label: string; icon: React.ReactNode; value: number; min: number; max: number;
  step: number; unit: string; optMin: number; optMax: number; color: string;
  onChange: (v: number) => void
}) {
  const pct = (value - min) / (max - min) * 100
  const inRange = value >= optMin && value <= optMax

  return (
    <div className="space-y-2">
      <div className="flex justify-between items-center">
        <label className="text-sm font-semibold text-slate-300 flex items-center gap-1.5">
          {icon} {label}
        </label>
        <div className="flex items-center gap-2">
          <span className={`text-lg font-black font-mono ${inRange ? "text-green-400" : "text-red-400"}`}>
            {value}
          </span>
          <span className="text-xs text-slate-500">{unit}</span>
          <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-bold ${inRange ? "bg-green-900/50 text-green-400" : "bg-red-900/50 text-red-400"}`}>
            {inRange ? "✓ OK" : "✗ OFF"}
          </span>
        </div>
      </div>
      <div className="relative">
        {/* Optimal zone highlight */}
        <div className="absolute top-1/2 -translate-y-1/2 h-2 rounded-full pointer-events-none z-10"
          style={{
            left: `${(optMin - min) / (max - min) * 100}%`,
            width: `${(optMax - optMin) / (max - min) * 100}%`,
            backgroundColor: `${color}40`,
            border: `1px solid ${color}60`
          }} />
        <input type="range" min={min} max={max} step={step} value={value}
          onChange={e => onChange(parseFloat(e.target.value))}
          className="w-full h-2 rounded-full appearance-none cursor-pointer relative z-20"
          style={{ background: `linear-gradient(to right, ${color} ${pct}%, #1e293b ${pct}%)` }} />
      </div>
      <div className="flex justify-between text-[10px] text-slate-600">
        <span>{min} {unit}</span>
        <span className="text-slate-500">Optimal: {optMin}–{optMax} {unit}</span>
        <span>{max} {unit}</span>
      </div>
    </div>
  )
}

// ─── Result breakdown ─────────────────────────────────────────────────────────

function ParamResultRow({ r }: { r: ParamResult }) {
  const c = statusColor(r.status)
  return (
    <div className="flex items-center justify-between p-2.5 rounded-lg border"
      style={{ borderColor: `${c}30`, backgroundColor: `${c}08` }}>
      <div>
        <p className="text-sm font-semibold text-slate-200">{r.label}</p>
        <p className="text-xs text-slate-500">{r.msg}</p>
      </div>
      <div className="text-right shrink-0 ml-4">
        <p className="font-mono text-sm font-bold" style={{ color: c }}>
          {r.value} {r.unit}
        </p>
        <p className="text-[10px] text-slate-500">Optimal: {r.optimal}</p>
      </div>
      <div className="w-10 h-10 rounded-full flex items-center justify-center ml-3 text-sm font-black shrink-0"
        style={{ backgroundColor: `${c}20`, color: c }}>
        {r.score}
      </div>
    </div>
  )
}

// ─── Main Component ───────────────────────────────────────────────────────────

const TOTAL_STEPS = 6

export default function ExamSimulation() {
  const [currentStep, setCurrentStep] = useState<StepId>(1)
  const [isRunning, setIsRunning] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const [stepScores, setStepScores] = useState<StepScore[]>([])
  const [isComplete, setIsComplete] = useState(false)
  const [coating, setCoating] = useState(0)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  // ─── Parameters for each step ───────────────────────────────────────────────
  const [metalIdx, setMetalIdx] = useState(0)
  const metal = METALS[metalIdx]

  // Step 1: Larutan
  const [s1, setS1] = useState({ concentration: 50 })
  // Step 2: Degreasing
  const [s2, setS2] = useState({ temp: 65, time: 600 })
  // Step 3: Pickling
  const [s3, setS3] = useState({ time: 120 })
  // Step 4: Elektroplating
  const [s4, setS4] = useState({ voltage: 5, current: 2.5, temp: metal.optT, time: 1800 })
  // Step 5: Drying
  const [s5, setS5] = useState({ temp: 70, time: 900 })

  useEffect(() => {
    setS4(p => ({ ...p, temp: METALS[metalIdx].optT, voltage: METALS[metalIdx].maxV * 0.7 }))
  }, [metalIdx])

  // Step 4 coating animation
  useEffect(() => {
    if (isRunning && currentStep === 4) {
      const i = setInterval(() => setCoating(c => Math.min(100, c + 1.5)), 100)
      return () => clearInterval(i)
    }
  }, [isRunning, currentStep])

  // Timer
  useEffect(() => {
    if (isRunning) {
      timerRef.current = setInterval(() => setElapsed(e => e + 1), 1000)
    } else {
      if (timerRef.current) clearInterval(timerRef.current)
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current) }
  }, [isRunning])

  function calcStepScore(): StepScore {
    const maxV = metal.maxV

    const stepDefs: Record<StepId, StepScore> = {
      1: {
        stepId: 1, name: "Persiapan Larutan Elektrolit",
        paramResults: [
          (() => {
            const r = scoreInRange(s1.concentration, 10, 100, 30, 80)
            return { label: "Konsentrasi Larutan", value: s1.concentration, unit: "%", optimal: "30–80%", ...r }
          })()
        ],
        totalScore: 0
      },
      2: {
        stepId: 2, name: "Degreasing (Pembersihan Kimia)",
        paramResults: [
          (() => { const r = scoreInRange(s2.temp, 40, 95, 60, 80); return { label: "Suhu Larutan", value: s2.temp, unit: "°C", optimal: "60–80°C", ...r } })(),
          (() => { const r = scoreInRange(s2.time, 60, 1200, 300, 900); return { label: "Waktu Degreasing", value: s2.time, unit: "s", optimal: "300–900s", ...r } })(),
        ],
        totalScore: 0
      },
      3: {
        stepId: 3, name: "Aktivasi (Pickling)",
        paramResults: [
          (() => { const r = scoreInRange(s3.time, 10, 600, 60, 300); return { label: "Waktu Aktivasi", value: s3.time, unit: "s", optimal: "60–300s", ...r } })(),
        ],
        totalScore: 0
      },
      4: {
        stepId: 4, name: "Elektroplating",
        paramResults: [
          (() => { const r = scoreInRange(s4.voltage, 0.5, maxV * 1.5, maxV * 0.4, maxV); return { label: "Voltase", value: s4.voltage, unit: "V", optimal: `${(maxV * 0.4).toFixed(1)}–${maxV}V`, ...r } })(),
          (() => { const r = scoreInRange(s4.current, 0.1, 10, 0.5, 5); return { label: "Arus Listrik", value: s4.current, unit: "A", optimal: "0.5–5A", ...r } })(),
          (() => { const r = scoreInRange(s4.temp, 10, 90, metal.optT - 10, metal.optT + 10); return { label: "Suhu Bak Plating", value: s4.temp, unit: "°C", optimal: `${metal.optT - 10}–${metal.optT + 10}°C`, ...r } })(),
          (() => { const r = scoreInRange(s4.time, 60, 7200, 600, 3600); return { label: "Waktu Plating", value: s4.time, unit: "s", optimal: "600–3600s", ...r } })(),
        ],
        totalScore: 0
      },
      5: {
        stepId: 5, name: "Pengeringan",
        paramResults: [
          (() => { const r = scoreInRange(s5.temp, 40, 120, 60, 80); return { label: "Suhu Pengeringan", value: s5.temp, unit: "°C", optimal: "60–80°C", ...r } })(),
          (() => { const r = scoreInRange(s5.time, 120, 3600, 600, 1800); return { label: "Waktu Pengeringan", value: s5.time, unit: "s", optimal: "600–1800s", ...r } })(),
        ],
        totalScore: 0
      },
      6: { stepId: 6, name: "Inspeksi QC", paramResults: [], totalScore: 100 },
    }

    const s = stepDefs[currentStep]
    s.totalScore = s.paramResults.length > 0
      ? Math.round(s.paramResults.reduce((a, r) => a + r.score, 0) / s.paramResults.length)
      : 100

    return s
  }

  function handleRun() {
    setIsRunning(true)
    setElapsed(0)
    if (currentStep === 4) setCoating(0)

    const runTime = currentStep === 2 ? 4000 : currentStep === 4 ? 5000 : currentStep === 5 ? 3000 : 2500
    setTimeout(() => {
      setIsRunning(false)
      const score = calcStepScore()
      setStepScores(prev => {
        const existing = prev.findIndex(s => s.stepId === currentStep)
        if (existing >= 0) { const n = [...prev]; n[existing] = score; return n }
        return [...prev, score]
      })
    }, runTime)
  }

  function handleNext() {
    if (currentStep < TOTAL_STEPS) {
      setCurrentStep(s => (s + 1) as StepId)
      setIsRunning(false)
      setElapsed(0)
    } else {
      setIsComplete(true)
    }
  }

  function handleRestart() {
    setCurrentStep(1); setIsRunning(false); setElapsed(0)
    setStepScores([]); setIsComplete(false); setCoating(0)
    setS1({ concentration: 50 }); setS2({ temp: 65, time: 600 })
    setS3({ time: 120 }); setS4({ voltage: 5, current: 2.5, temp: metal.optT, time: 1800 })
    setS5({ temp: 70, time: 900 })
  }

  const currentStepScore = stepScores.find(s => s.stepId === currentStep)
  const hasRun = !!currentStepScore

  // ─── Final Score ──────────────────────────────────────────────────────────
  if (isComplete) {
    const avg = stepScores.length > 0
      ? Math.round(stepScores.reduce((a, s) => a + s.totalScore, 0) / stepScores.length)
      : 0
    const { grade, label, color } = gradeFromScore(avg)

    return (
      <div className="min-h-screen bg-slate-950 py-10 px-4">
        <div className="max-w-3xl mx-auto">
          <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring" }}>
            {/* Trophy header */}
            <div className="text-center mb-10">
              <motion.div animate={{ rotate: [0, -10, 10, -10, 0] }} transition={{ delay: 0.5, duration: 0.6 }}
                className="text-7xl mb-4">🏆</motion.div>
              <h1 className="text-4xl font-black text-white mb-2">Ujian Selesai!</h1>
              <p className="text-slate-400">Simulasi Elektroplating Lengkap</p>
            </div>

            {/* Score card */}
            <div className="rounded-3xl p-8 mb-8 text-center border"
              style={{ background: `linear-gradient(135deg, ${color}20, #0f172a)`, borderColor: `${color}40` }}>
              <div className="text-9xl font-black mb-2" style={{ color }}>{grade}</div>
              <div className="text-5xl font-black text-white mb-3">{avg}<span className="text-2xl text-slate-400">/100</span></div>
              <p className="text-xl font-semibold" style={{ color }}>{label}</p>

              {/* Stars */}
              <div className="flex justify-center gap-2 mt-4">
                {[1, 2, 3, 4, 5].map(i => (
                  <Star key={i} size={28}
                    fill={avg >= i * 20 ? color : "none"}
                    stroke={avg >= i * 20 ? color : "#334155"}
                    strokeWidth={1.5} />
                ))}
              </div>
            </div>

            {/* Per-step breakdown */}
            <div className="space-y-3 mb-8">
              <h2 className="text-slate-300 font-semibold text-lg mb-4 flex items-center gap-2"><Target size={20} /> Rincian Per Tahap</h2>
              {stepScores.map(ss => {
                const c = gradeFromScore(ss.totalScore).color
                return (
                  <div key={ss.stepId} className="flex items-center gap-4 p-4 rounded-2xl border border-slate-800 bg-slate-900">
                    <div className="w-10 h-10 rounded-full flex items-center justify-center font-black text-sm shrink-0"
                      style={{ backgroundColor: `${c}20`, color: c }}>
                      {ss.stepId}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-slate-200 truncate">{ss.name}</p>
                      <div className="w-full h-1.5 bg-slate-800 rounded-full mt-1.5 overflow-hidden">
                        <motion.div className="h-full rounded-full" style={{ backgroundColor: c }}
                          initial={{ width: 0 }} animate={{ width: `${ss.totalScore}%` }}
                          transition={{ duration: 0.8, delay: ss.stepId * 0.1 }} />
                      </div>
                    </div>
                    <div className="font-black text-xl shrink-0" style={{ color: c }}>{ss.totalScore}</div>
                  </div>
                )
              })}
            </div>

            {/* All param details */}
            <div className="mb-8 space-y-4">
              <h2 className="text-slate-300 font-semibold text-lg flex items-center gap-2"><GaugeIcon size={20} /> Detail Parameter</h2>
              {stepScores.filter(s => s.paramResults.length > 0).map(ss => (
                <div key={ss.stepId} className="bg-slate-900 rounded-2xl p-4 border border-slate-800">
                  <h3 className="text-sm font-bold text-slate-400 mb-3">{ss.name}</h3>
                  <div className="space-y-2">
                    {ss.paramResults.map((r, i) => <ParamResultRow key={i} r={r} />)}
                  </div>
                </div>
              ))}
            </div>

            <button onClick={handleRestart}
              className="w-full flex items-center justify-center gap-3 py-4 rounded-2xl text-white font-bold text-lg transition-all"
              style={{ background: "linear-gradient(135deg, #0ea5e9, #6366f1)" }}>
              <RotateCcw size={22} /> Ulangi Ujian Simulasi
            </button>
          </motion.div>
        </div>
      </div>
    )
  }

  // ─── Step definitions for UI ───────────────────────────────────────────────
  const steps = [
    { id: 1, label: "Persiapan Larutan", icon: "🧪", color: "#8b5cf6" },
    { id: 2, label: "Degreasing", icon: "🫧", color: "#6366f1" },
    { id: 3, label: "Aktivasi", icon: "⚗️", color: "#ef4444" },
    { id: 4, label: "Elektroplating", icon: "⚡", color: "#10b981" },
    { id: 5, label: "Pengeringan", icon: "🌡️", color: "#f97316" },
    { id: 6, label: "Inspeksi QC", icon: "🔬", color: "#3b82f6" },
  ]

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      {/* Header */}
      <div className="bg-slate-900 border-b border-slate-800 sticky top-16 z-30">
        <div className="max-w-6xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h1 className="text-xl font-black text-white">🎓 Ujian Akhir Simulasi Elektroplating</h1>
              <p className="text-xs text-slate-500">Lengkapi setiap tahap dengan parameter yang tepat</p>
            </div>
            <div className="text-right">
              <p className="text-xs text-slate-500">Tahap</p>
              <p className="text-2xl font-black text-white">{currentStep}<span className="text-slate-600">/{TOTAL_STEPS}</span></p>
            </div>
          </div>

          {/* Progress lane */}
          <div className="flex items-center gap-1">
            {steps.map((s, i) => {
              const done = stepScores.find(ss => ss.stepId === s.id as StepId)
              const active = s.id === currentStep
              return (
                <div key={s.id} className="flex items-center flex-1">
                  <div className={`flex flex-col items-center flex-1 transition-all`}>
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm border-2 transition-all ${active ? "scale-110" : ""}`}
                      style={{
                        backgroundColor: done ? `${s.color}30` : active ? `${s.color}20` : "#1e293b",
                        borderColor: done || active ? s.color : "#334155",
                        boxShadow: active ? `0 0 12px ${s.color}60` : "none"
                      }}>
                      {done ? <CheckCircle2 size={16} style={{ color: s.color }} /> : <span className="text-xs">{s.icon}</span>}
                    </div>
                    <span className={`text-[9px] mt-1 font-medium hidden sm:block ${active ? "text-white" : "text-slate-600"}`}>{s.label}</span>
                  </div>
                  {i < steps.length - 1 && (
                    <div className="h-0.5 flex-shrink-0 w-2 sm:w-4 transition-all"
                      style={{ backgroundColor: done ? s.color : "#334155" }} />
                  )}
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Main content */}
      <div className="max-w-6xl mx-auto px-4 py-8">
        <AnimatePresence mode="wait">
          <motion.div key={currentStep}
            initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.3 }}>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* LEFT: Visual */}
              <div className="bg-slate-900 rounded-3xl border border-slate-800 p-6 flex flex-col items-center justify-center min-h-64">
                <h2 className="text-lg font-bold text-slate-300 mb-6 text-center">
                  {steps[currentStep - 1].icon} {steps[currentStep - 1].label}
                </h2>

                {currentStep === 1 && (
                  <div className="w-full space-y-4">
                    <svg viewBox="0 0 200 140" className="w-full max-w-xs mx-auto">
                      <rect x="60" y="20" width="80" height="110" rx="4" fill="none" stroke="#334155" strokeWidth="2" />
                      <rect x="62" y={130 - (s1.concentration / 100) * 100} width="76" height={(s1.concentration / 100) * 100} rx="2" fill="#8b5cf630" />
                      <line x1="60" y1="80" x2="80" y2="80" stroke="#475569" strokeWidth="1" strokeDasharray="2" />
                      <text x="52" y="83" fontSize="8" fill="#6b7280" textAnchor="end">50%</text>
                      <text x="100" y={(130 - (s1.concentration / 100) * 95)} textAnchor="middle" fontSize="12" fill="#a78bfa" fontWeight="bold">{s1.concentration}%</text>
                      <text x="100" y="145" textAnchor="middle" fontSize="9" fill="#64748b">Larutan Elektrolit</text>
                    </svg>
                    <div className="text-center">
                      <select className="bg-slate-800 border border-slate-700 text-white rounded-xl px-4 py-2 text-sm w-full max-w-xs"
                        value={metalIdx} onChange={e => setMetalIdx(parseInt(e.target.value))}>
                        {METALS.map((m, i) => <option key={i} value={i}>{m.name}</option>)}
                      </select>
                      <p className="text-xs text-slate-500 mt-2">Jenis logam yang akan digunakan</p>
                    </div>
                  </div>
                )}

                {currentStep === 2 && <DegreaseVat temp={s2.temp} isActive={isRunning} />}
                {currentStep === 3 && <AcidTank time={elapsed} isActive={isRunning} />}
                {currentStep === 4 && (
                  <Tank bathColor={metal.bathColor} ionColor={metal.ionColor}
                    isActive={isRunning} coating={coating} />
                )}
                {currentStep === 5 && <Oven temp={s5.temp} isActive={isRunning} />}
                {currentStep === 6 && (
                  <div className="flex flex-col items-center gap-4 py-4">
                    <div className="text-6xl">🔬</div>
                    <div className="grid grid-cols-2 gap-3 w-full max-w-xs">
                      {[
                        { label: "Ketebalan Lapisan", val: coating > 0 ? `${(coating / 100 * 25).toFixed(1)} µm` : "—" },
                        { label: "Logam", val: metal.name.split(" ")[0] },
                        { label: "Waktu Plating", val: `${s4.time}s` },
                        { label: "Konsentrasi", val: `${s1.concentration}%` },
                      ].map(({ label, val }, i) => (
                        <div key={i} className="bg-slate-800 rounded-xl p-3 text-center">
                          <p className="text-[10px] text-slate-500">{label}</p>
                          <p className="text-sm font-bold text-slate-200 mt-1">{val}</p>
                        </div>
                      ))}
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full bg-green-500 animate-pulse"></div>
                      <p className="text-sm text-green-400 font-medium">Siap untuk diperiksa</p>
                    </div>
                  </div>
                )}

                {/* Live gauges during run (step 4) */}
                {currentStep === 4 && isRunning && (
                  <div className="flex gap-4 mt-4">
                    <SpeedMeter value={s4.voltage} min={0} max={metal.maxV * 1.5} label="Voltase" unit="V" color="#facc15" />
                    <SpeedMeter value={s4.current} min={0} max={10} label="Arus" unit="A" color="#f97316" />
                    <SpeedMeter value={s4.temp} min={0} max={90} label="Suhu" unit="°C" color="#ef4444" />
                  </div>
                )}

                {/* Timer */}
                {isRunning && (
                  <div className="mt-4 flex items-center gap-2 text-slate-400 text-sm">
                    <motion.div animate={{ scale: [1, 1.3, 1] }} transition={{ repeat: Infinity, duration: 1 }}
                      className="w-2 h-2 rounded-full bg-green-400" />
                    Berjalan... {elapsed}s
                  </div>
                )}
              </div>

              {/* RIGHT: Controls */}
              <div className="space-y-5">
                <div className="bg-slate-900 rounded-3xl border border-slate-800 p-6 space-y-5">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-slate-200 text-sm uppercase tracking-wider">Pengaturan Parameter</h3>
                    {hasRun && (
                      <div className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold"
                        style={{ backgroundColor: `${gradeFromScore(currentStepScore!.totalScore).color}20`, color: gradeFromScore(currentStepScore!.totalScore).color }}>
                        Skor: {currentStepScore!.totalScore}/100
                      </div>
                    )}
                  </div>

                  {currentStep === 1 && (
                    <ParamSlider label="Konsentrasi Larutan" icon={<Droplets size={14} className="text-violet-400" />}
                      value={s1.concentration} min={10} max={100} step={5} unit="%" optMin={30} optMax={80}
                      color="#8b5cf6" onChange={v => setS1({ concentration: v })} />
                  )}

                  {currentStep === 2 && (<>
                    <ParamSlider label="Suhu Larutan Alkali" icon={<Thermometer size={14} className="text-violet-400" />}
                      value={s2.temp} min={30} max={95} step={1} unit="°C" optMin={60} optMax={80}
                      color="#8b5cf6" onChange={v => setS2(p => ({ ...p, temp: v }))} />
                    <ParamSlider label="Waktu Degreasing" icon={<Timer size={14} className="text-violet-400" />}
                      value={s2.time} min={60} max={1200} step={30} unit="s" optMin={300} optMax={900}
                      color="#6366f1" onChange={v => setS2(p => ({ ...p, time: v }))} />
                  </>)}

                  {currentStep === 3 && (
                    <ParamSlider label="Waktu Aktivasi (Pickling)" icon={<Timer size={14} className="text-red-400" />}
                      value={s3.time} min={10} max={600} step={10} unit="s" optMin={60} optMax={300}
                      color="#ef4444" onChange={v => setS3({ time: v })} />
                  )}

                  {currentStep === 4 && (<>
                    <ParamSlider label="Voltase" icon={<Zap size={14} className="text-yellow-400" />}
                      value={s4.voltage} min={0.5} max={metal.maxV * 1.5} step={0.1} unit="V"
                      optMin={metal.maxV * 0.4} optMax={metal.maxV} color="#facc15"
                      onChange={v => setS4(p => ({ ...p, voltage: Math.round(v * 10) / 10 }))} />
                    <ParamSlider label="Arus Listrik" icon={<Zap size={14} className="text-orange-400" />}
                      value={s4.current} min={0.1} max={10} step={0.1} unit="A" optMin={0.5} optMax={5}
                      color="#f97316" onChange={v => setS4(p => ({ ...p, current: Math.round(v * 10) / 10 }))} />
                    <ParamSlider label="Suhu Bak Plating" icon={<Thermometer size={14} className="text-red-400" />}
                      value={s4.temp} min={10} max={90} step={1} unit="°C"
                      optMin={metal.optT - 10} optMax={metal.optT + 10} color="#ef4444"
                      onChange={v => setS4(p => ({ ...p, temp: v }))} />
                    <ParamSlider label="Waktu Plating" icon={<Timer size={14} className="text-emerald-400" />}
                      value={s4.time} min={60} max={7200} step={60} unit="s" optMin={600} optMax={3600}
                      color="#10b981" onChange={v => setS4(p => ({ ...p, time: v }))} />
                    <div className="p-3 bg-slate-800 rounded-xl text-xs text-slate-400 border border-slate-700">
                      <p className="font-semibold text-slate-300 mb-1">Info {metal.name}</p>
                      <p>Voltase optimal: {(metal.maxV * 0.4).toFixed(1)}–{metal.maxV} V</p>
                      <p>Suhu optimal: {metal.optT - 10}–{metal.optT + 10} °C</p>
                    </div>
                  </>)}

                  {currentStep === 5 && (<>
                    <ParamSlider label="Suhu Pengeringan" icon={<Thermometer size={14} className="text-orange-400" />}
                      value={s5.temp} min={40} max={120} step={5} unit="°C" optMin={60} optMax={80}
                      color="#f97316" onChange={v => setS5(p => ({ ...p, temp: v }))} />
                    <ParamSlider label="Waktu Pengeringan" icon={<Timer size={14} className="text-orange-400" />}
                      value={s5.time} min={120} max={3600} step={60} unit="s" optMin={600} optMax={1800}
                      color="#f97316" onChange={v => setS5(p => ({ ...p, time: v }))} />
                  </>)}

                  {currentStep === 6 && (
                    <div className="py-4 text-center space-y-3">
                      <CheckCircle2 size={48} className="text-green-400 mx-auto" />
                      <p className="text-slate-300 font-semibold">Semua tahap selesai!</p>
                      <p className="text-sm text-slate-500">Klik "Lihat Hasil Ujian" untuk melihat penilaian lengkap.</p>
                    </div>
                  )}
                </div>

                {/* Result detail for current step */}
                {hasRun && currentStepScore && currentStepScore.paramResults.length > 0 && (
                  <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                    className="bg-slate-900 rounded-3xl border border-slate-800 p-5 space-y-2">
                    <h4 className="text-sm font-bold text-slate-400 mb-3 flex items-center gap-2">
                      <Target size={14} /> Hasil Evaluasi Tahap Ini
                    </h4>
                    {currentStepScore.paramResults.map((r, i) => <ParamResultRow key={i} r={r} />)}
                  </motion.div>
                )}

                {/* Action buttons */}
                <div className="flex gap-3">
                  {currentStep < 6 && !hasRun && (
                    <button onClick={handleRun} disabled={isRunning}
                      className="flex-1 py-3.5 rounded-2xl font-bold text-white flex items-center justify-center gap-2 disabled:opacity-50 transition-all"
                      style={{ background: `linear-gradient(135deg, ${steps[currentStep - 1].color}, ${steps[currentStep - 1].color}99)`, boxShadow: `0 4px 20px ${steps[currentStep - 1].color}40` }}>
                      {isRunning ? (
                        <><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Memproses...</>
                      ) : (
                        <>{steps[currentStep - 1].icon} Jalankan Tahap {currentStep}</>
                      )}
                    </button>
                  )}

                  {(hasRun || currentStep === 6) && (
                    <button onClick={handleNext}
                      className="flex-1 py-3.5 rounded-2xl font-bold text-white flex items-center justify-center gap-2 transition-all"
                      style={{ background: "linear-gradient(135deg, #0ea5e9, #6366f1)", boxShadow: "0 4px 20px #0ea5e940" }}>
                      {currentStep < TOTAL_STEPS ? (
                        <>Lanjut Tahap {currentStep + 1} <ChevronRight size={18} /></>
                      ) : (
                        <><Trophy size={18} /> Lihat Hasil Ujian</>
                      )}
                    </button>
                  )}

                  {hasRun && currentStep < 6 && (
                    <button onClick={() => { setStepScores(prev => prev.filter(s => s.stepId !== currentStep)); setIsRunning(false); setElapsed(0); setCoating(0) }}
                      className="px-4 py-3.5 rounded-2xl border border-slate-700 text-slate-400 hover:text-white hover:border-slate-500 transition-all text-sm">
                      <RotateCcw size={16} />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  )
}
