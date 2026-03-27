import { useState, useEffect, useRef, useCallback } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Eye, CheckCircle2, XCircle, Clock, RotateCcw, Award, AlertTriangle, ChevronRight } from "lucide-react"

// ═══════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════
type PartShape  = "washer" | "hex" | "plate" | "ring"
type PlateType  = "gold" | "chrome" | "zinc" | "black"
type DefectKind = "dot" | "scratch" | "cluster"
type Phase      = "intro" | "ready" | "testing" | "feedback" | "result"

interface Defect {
  kind: DefectKind
  x: number; y: number          // 0–1 relative to 200×200 box
  x2?: number; y2?: number      // for scratches
  r?: number                    // dot radius px
  opacity: number               // 0.28–0.55
}

interface TestItem {
  id: number
  isNG: boolean
  shape: PartShape
  plate: PlateType
  defects: Defect[]
  timeLimit: number  // 5–7 s
}

interface Answer {
  item: TestItem
  userAnswer: "OK" | "NG" | "timeout"
  correct: boolean
  msLeft: number
}

// ═══════════════════════════════════════════
// PLATE COLORS
// ═══════════════════════════════════════════
const PLATE_META: Record<PlateType, {
  base: string; hi: string; lo: string; defect: string; label: string
}> = {
  gold:   { base:"#c8920a", hi:"#f7d060", lo:"#7a5400", defect:"#3d2800", label:"Gold / 金めっき" },
  chrome: { base:"#8090a0", hi:"#d0dae4", lo:"#404c58", defect:"#1a2028", label:"Chrome / クロムめっき" },
  zinc:   { base:"#808878", hi:"#c0c8b8", lo:"#404840", defect:"#181e16", label:"Zinc / 亜鉛めっき" },
  black:  { base:"#303840", hi:"#606870", lo:"#141820", defect:"#000408", label:"Black Ni / 黒ニッケル" },
}

const ITEMS_PER_PACK = 20

// ═══════════════════════════════════════════
// PACK DEFINITIONS (10 packs)
// ═══════════════════════════════════════════
interface PackConfig {
  id: number
  name: string
  nameJp: string
  desc: string
  shapes: PartShape[]
  plates: PlateType[]
  timeLo: number
  timeHi: number
  ngRatio: number  // 0–1 probability of NG
  difficulty: "Easy" | "Normal" | "Hard" | "Expert"
  color: string
}

const PACKS: PackConfig[] = [
  { id:1,  name:"Sesi Dasar",      nameJp:"基礎セッション",    desc:"Semua bentuk & plating, waktu santai (8s)", shapes:["washer","hex","plate","ring"], plates:["gold","chrome","zinc","black"], timeLo:7,  timeHi:9,  ngRatio:0.4, difficulty:"Easy",   color:"#10b981" },
  { id:2,  name:"Gold & Chrome",   nameJp:"金・クロムめっき",  desc:"Fokus Gold dan Chrome, cacat tipis",          shapes:["washer","hex","plate","ring"], plates:["gold","chrome"],                timeLo:6,  timeHi:8,  ngRatio:0.45,difficulty:"Easy",   color:"#f59e0b" },
  { id:3,  name:"Zinc & Black Ni", nameJp:"亜鉛・黒ニッケル", desc:"Zinc dan Black Nickel, warna lebih gelap",    shapes:["washer","hex","plate","ring"], plates:["zinc","black"],                 timeLo:6,  timeHi:7,  ngRatio:0.5, difficulty:"Normal", color:"#7dd3fc" },
  { id:4,  name:"Washer Focus",    nameJp:"ワッシャー専門",    desc:"Hanya washer — lihat baret di lingkaran",    shapes:["washer"],                       plates:["gold","chrome","zinc","black"], timeLo:5,  timeHi:7,  ngRatio:0.5, difficulty:"Normal", color:"#a78bfa" },
  { id:5,  name:"Hex Nut Focus",   nameJp:"六角ナット専門",   desc:"Hanya hex nut — perhatikan facet",            shapes:["hex"],                          plates:["gold","chrome","zinc","black"], timeLo:5,  timeHi:7,  ngRatio:0.5, difficulty:"Normal", color:"#fb923c" },
  { id:6,  name:"Fast Track",      nameJp:"スピードコース",    desc:"Waktu singkat! (4–5s) semua bentuk",          shapes:["washer","hex","plate","ring"], plates:["gold","chrome","zinc","black"], timeLo:4,  timeHi:5,  ngRatio:0.5, difficulty:"Hard",   color:"#ef4444" },
  { id:7,  name:"High Density",    nameJp:"高密度欠陥",        desc:"NG ratio tinggi (60%), cacat lebih banyak",   shapes:["washer","hex","plate","ring"], plates:["gold","chrome","zinc","black"], timeLo:5,  timeHi:7,  ngRatio:0.6, difficulty:"Hard",   color:"#f43f5e" },
  { id:8,  name:"Plate & Ring",    nameJp:"板・リング専門",    desc:"Bracket dan O-ring saja",                     shapes:["plate","ring"],                 plates:["gold","chrome","zinc","black"], timeLo:6,  timeHi:7,  ngRatio:0.5, difficulty:"Normal", color:"#38bdf8" },
  { id:9,  name:"Multi-Defect",    nameJp:"複合欠陥",          desc:"Cacat majemuk, sulit terdeteksi",             shapes:["washer","hex","plate","ring"], plates:["gold","chrome","zinc","black"], timeLo:5,  timeHi:6,  ngRatio:0.55,difficulty:"Hard",   color:"#c084fc" },
  { id:10, name:"Expert Mode",     nameJp:"エキスパート",      desc:"Waktu 3–4s, semua jenis, batas tertinggi",    shapes:["washer","hex","plate","ring"], plates:["gold","chrome","zinc","black"], timeLo:3,  timeHi:4,  ngRatio:0.5, difficulty:"Expert", color:"#dc2626" },
]

const DIFF_COLOR: Record<string, string> = {
  Easy:"text-green-400", Normal:"text-blue-400", Hard:"text-orange-400", Expert:"text-red-400"
}

// ═══════════════════════════════════════════
// RANDOM HELPERS
// ═══════════════════════════════════════════
const rnd   = (lo: number, hi: number) => lo + Math.random() * (hi - lo)
const rndI  = (lo: number, hi: number) => Math.floor(rnd(lo, hi + 1))
const pick  = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)]

function makeScratch(): Defect {
  const x  = rnd(0.1, 0.85), y  = rnd(0.1, 0.85)
  const len = rnd(0.06, 0.22)
  const ang = rnd(0, Math.PI)
  return {
    kind: "scratch", x, y,
    x2: x + Math.cos(ang) * len,
    y2: y + Math.sin(ang) * len,
    opacity: rnd(0.32, 0.52),
  }
}

function makeDot(inside: (x: number, y: number) => boolean): Defect {
  let x: number, y: number, tries = 0
  do { x = rnd(0.08, 0.92); y = rnd(0.08, 0.92); tries++ } while (!inside(x, y) && tries < 30)
  return { kind: "dot", x, y, r: rnd(1.5, 3.5), opacity: rnd(0.34, 0.56) }
}

function makeDefects(shape: PartShape, isNG: boolean): Defect[] {
  if (!isNG) return []
  const inside = shapeInside(shape)
  const kind: DefectKind = pick(["dot", "dot", "scratch", "cluster"])
  if (kind === "scratch") {
    const n = rndI(1, 2)
    return Array.from({ length: n }, makeScratch)
  }
  if (kind === "cluster") {
    const cx = rnd(0.2, 0.8), cy = rnd(0.2, 0.8)
    return Array.from({ length: rndI(2, 4) }, () => ({
      kind: "dot" as DefectKind,
      x: cx + rnd(-0.08, 0.08),
      y: cy + rnd(-0.08, 0.08),
      r: rnd(1.2, 2.5),
      opacity: rnd(0.30, 0.50),
    }))
  }
  return Array.from({ length: rndI(1, 3) }, () => makeDot(inside))
}

function shapeInside(shape: PartShape) {
  // Returns true if (x,y) in [0,1]×[0,1] is inside the part surface
  return (x: number, y: number): boolean => {
    const cx = 0.5, cy = 0.5
    const dx = x - cx, dy = y - cy
    const d  = Math.sqrt(dx * dx + dy * dy)
    if (shape === "washer" || shape === "ring") return d < 0.44 && d > 0.18
    if (shape === "hex") {
      // approx hex
      return d < 0.42 && d > 0.14
    }
    // plate — full rect with margin
    return x > 0.08 && x < 0.92 && y > 0.08 && y < 0.92
  }
}

function generateItem(id: number, pack?: PackConfig): TestItem {
  const cfg     = pack ?? PACKS[0]
  const isNG    = Math.random() < cfg.ngRatio
  const shape   = pick<PartShape>(cfg.shapes)
  const plate   = pick<PlateType>(cfg.plates)
  return {
    id, isNG, shape, plate,
    defects: makeDefects(shape, isNG),
    timeLimit: rnd(cfg.timeLo, cfg.timeHi),
  }
}

function generatePackItems(pack: PackConfig): TestItem[] {
  return Array.from({ length: ITEMS_PER_PACK }, (_, i) => generateItem(i + 1, pack))
}

// ═══════════════════════════════════════════
// SVG PART RENDERER
// ═══════════════════════════════════════════
const SIZE = 220  // SVG viewBox size

function PartSVG({ item, frozen }: { item: TestItem; frozen: boolean }) {
  const m  = PLATE_META[item.plate]
  const id = `p${item.id}`

  // Defect color - slightly darker than base, not pure black
  const defectFill = m.defect

  const renderDefect = (d: Defect, i: number) => {
    const x  = d.x  * SIZE
    const y  = d.y  * SIZE
    if (d.kind === "scratch") {
      const x2 = (d.x2 ?? d.x + 0.1) * SIZE
      const y2 = (d.y2 ?? d.y) * SIZE
      // Slightly wavy path
      const mx = (x + x2) / 2 + (Math.random() - 0.5) * 4
      const my = (y + y2) / 2 + (Math.random() - 0.5) * 4
      return (
        <path key={i}
          d={`M ${x} ${y} Q ${mx} ${my} ${x2} ${y2}`}
          stroke={defectFill} strokeWidth={rnd(0.5, 1.2)}
          strokeLinecap="round" fill="none" opacity={d.opacity}
          clipPath={`url(#clip-${id})`}/>
      )
    }
    return (
      <circle key={i} cx={x} cy={y} r={d.r ?? 2.5}
        fill={defectFill} opacity={d.opacity}
        clipPath={`url(#clip-${id})`}/>
    )
  }

  // ── Washer ──────────────────────────────
  if (item.shape === "washer") {
    return (
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} width={SIZE} height={SIZE}>
        <defs>
          <radialGradient id={`rg-${id}`} cx="38%" cy="30%">
            <stop offset="0%"   stopColor={m.hi}/>
            <stop offset="60%"  stopColor={m.base}/>
            <stop offset="100%" stopColor={m.lo}/>
          </radialGradient>
          <clipPath id={`clip-${id}`}>
            <path d={`M ${SIZE/2} ${SIZE/2} m -${SIZE*0.44} 0 a ${SIZE*0.44} ${SIZE*0.44} 0 1 0 ${SIZE*0.88} 0 a ${SIZE*0.44} ${SIZE*0.44} 0 1 0 -${SIZE*0.88} 0 M ${SIZE/2} ${SIZE/2} m -${SIZE*0.18} 0 a ${SIZE*0.18} ${SIZE*0.18} 0 1 1 ${SIZE*0.36} 0 a ${SIZE*0.18} ${SIZE*0.18} 0 1 1 -${SIZE*0.36} 0`} fillRule="evenodd"/>
          </clipPath>
        </defs>
        {/* Surface grain lines (subtle texture) */}
        {Array.from({length:12},(_,i) => (
          <circle key={i} cx={SIZE/2} cy={SIZE/2} r={SIZE*0.22 + i*5.5}
            fill="none" stroke={m.hi} strokeWidth={0.3} opacity={0.12} clipPath={`url(#clip-${id})`}/>
        ))}
        {/* Main ring */}
        <path d={`M ${SIZE/2} ${SIZE/2} m -${SIZE*0.44} 0 a ${SIZE*0.44} ${SIZE*0.44} 0 1 0 ${SIZE*0.88} 0 a ${SIZE*0.44} ${SIZE*0.44} 0 1 0 -${SIZE*0.88} 0 M ${SIZE/2} ${SIZE/2} m -${SIZE*0.18} 0 a ${SIZE*0.18} ${SIZE*0.18} 0 1 1 ${SIZE*0.36} 0 a ${SIZE*0.18} ${SIZE*0.18} 0 1 1 -${SIZE*0.36} 0`}
          fillRule="evenodd" fill={`url(#rg-${id})`}/>
        {/* Edge highlight */}
        <circle cx={SIZE/2} cy={SIZE/2} r={SIZE*0.44} fill="none" stroke={m.hi} strokeWidth={1.5} opacity={0.5}/>
        <circle cx={SIZE/2} cy={SIZE/2} r={SIZE*0.18} fill="none" stroke={m.lo} strokeWidth={1} opacity={0.5}/>
        {/* Defects */}
        {item.defects.map(renderDefect)}
      </svg>
    )
  }

  // ── Hex Nut ──────────────────────────────
  if (item.shape === "hex") {
    const cx = SIZE/2, cy = SIZE/2, R = SIZE*0.42, r = SIZE*0.16
    const pts = Array.from({length:6},(_,i) => {
      const a = (i/6)*Math.PI*2 - Math.PI/6
      return `${cx+R*Math.cos(a)},${cy+R*Math.sin(a)}`
    }).join(" ")
    const hexPath = `M ${pts.split(" ").join(" L ")} Z`
    const holePath = `M ${cx+r} ${cy} A ${r} ${r} 0 1 0 ${cx-r} ${cy} A ${r} ${r} 0 1 0 ${cx+r} ${cy} Z`
    return (
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} width={SIZE} height={SIZE}>
        <defs>
          <linearGradient id={`lg-${id}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%"   stopColor={m.hi}/>
            <stop offset="50%"  stopColor={m.base}/>
            <stop offset="100%" stopColor={m.lo}/>
          </linearGradient>
          <clipPath id={`clip-${id}`}>
            <path d={`${hexPath} ${holePath}`} fillRule="evenodd"/>
          </clipPath>
        </defs>
        {/* Face fill */}
        <path d={`${hexPath} ${holePath}`} fillRule="evenodd" fill={`url(#lg-${id})`}/>
        {/* Facet shading lines */}
        {Array.from({length:6},(_,i) => {
          const a1 = (i/6)*Math.PI*2 - Math.PI/6
          const a2 = ((i+1)/6)*Math.PI*2 - Math.PI/6
          return <line key={i}
            x1={cx+R*Math.cos(a1)} y1={cy+R*Math.sin(a1)}
            x2={cx+R*Math.cos(a2)} y2={cy+R*Math.sin(a2)}
            stroke={i%2===0?m.hi:m.lo} strokeWidth={1} opacity={0.3}/>
        })}
        <polygon points={pts} fill="none" stroke={m.hi} strokeWidth={1.5} opacity={0.5}/>
        <circle cx={cx} cy={cy} r={r} fill={m.lo} stroke={m.lo} strokeWidth={1.2}/>
        {item.defects.map(renderDefect)}
      </svg>
    )
  }

  // ── Ring ──────────────────────────────────
  if (item.shape === "ring") {
    return (
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} width={SIZE} height={SIZE}>
        <defs>
          <radialGradient id={`rg2-${id}`} cx="30%" cy="25%">
            <stop offset="0%"   stopColor={m.hi}/>
            <stop offset="70%"  stopColor={m.base}/>
            <stop offset="100%" stopColor={m.lo}/>
          </radialGradient>
          <clipPath id={`clip-${id}`}>
            <path d={`M ${SIZE/2} ${SIZE/2} m -${SIZE*0.44} 0 a ${SIZE*0.44} ${SIZE*0.44} 0 1 0 ${SIZE*0.88} 0 a ${SIZE*0.44} ${SIZE*0.44} 0 1 0 -${SIZE*0.88} 0 M ${SIZE/2} ${SIZE/2} m -${SIZE*0.28} 0 a ${SIZE*0.28} ${SIZE*0.28} 0 1 1 ${SIZE*0.56} 0 a ${SIZE*0.28} ${SIZE*0.28} 0 1 1 -${SIZE*0.56} 0`} fillRule="evenodd"/>
          </clipPath>
        </defs>
        <path d={`M ${SIZE/2} ${SIZE/2} m -${SIZE*0.44} 0 a ${SIZE*0.44} ${SIZE*0.44} 0 1 0 ${SIZE*0.88} 0 a ${SIZE*0.44} ${SIZE*0.44} 0 1 0 -${SIZE*0.88} 0 M ${SIZE/2} ${SIZE/2} m -${SIZE*0.28} 0 a ${SIZE*0.28} ${SIZE*0.28} 0 1 1 ${SIZE*0.56} 0 a ${SIZE*0.28} ${SIZE*0.28} 0 1 1 -${SIZE*0.56} 0`}
          fillRule="evenodd" fill={`url(#rg2-${id})`}/>
        {/* Cross-section shading */}
        {Array.from({length:8},(_,i) => {
          const a = (i/8)*Math.PI*2
          const r1 = SIZE*0.28, r2 = SIZE*0.44
          return <line key={i}
            x1={SIZE/2+r1*Math.cos(a)} y1={SIZE/2+r1*Math.sin(a)}
            x2={SIZE/2+r2*Math.cos(a)} y2={SIZE/2+r2*Math.sin(a)}
            stroke={m.lo} strokeWidth={0.5} opacity={0.2}/>
        })}
        <circle cx={SIZE/2} cy={SIZE/2} r={SIZE*0.44} fill="none" stroke={m.hi} strokeWidth={1.5} opacity={0.5}/>
        <circle cx={SIZE/2} cy={SIZE/2} r={SIZE*0.28} fill={m.lo} stroke={m.lo} strokeWidth={1}/>
        {item.defects.map(renderDefect)}
      </svg>
    )
  }

  // ── Plate / Bracket ───────────────────────
  const pw = SIZE*0.82, ph = SIZE*0.60
  const px = (SIZE-pw)/2,   py = (SIZE-ph)/2
  return (
    <svg viewBox={`0 0 ${SIZE} ${SIZE}`} width={SIZE} height={SIZE}>
      <defs>
        <linearGradient id={`plg-${id}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%"   stopColor={m.hi}/>
          <stop offset="40%"  stopColor={m.base}/>
          <stop offset="100%" stopColor={m.lo}/>
        </linearGradient>
        <clipPath id={`clip-${id}`}>
          <rect x={px} y={py} width={pw} height={ph} rx={10}/>
        </clipPath>
      </defs>
      {/* Surface grain */}
      {Array.from({length:14},(_,i) => (
        <line key={i} x1={px} y1={py+i*(ph/14)} x2={px+pw} y2={py+i*(ph/14)}
          stroke={m.hi} strokeWidth={0.5} opacity={0.1} clipPath={`url(#clip-${id})`}/>
      ))}
      <rect x={px} y={py} width={pw} height={ph} rx={10} fill={`url(#plg-${id})`}/>
      {/* Corner holes */}
      {[[px+18,py+18],[px+pw-18,py+18],[px+18,py+ph-18],[px+pw-18,py+ph-18]].map(([hx,hy],i) => (
        <circle key={i} cx={hx} cy={hy} r={7} fill={m.lo} stroke={m.lo} strokeWidth={1}/>
      ))}
      <rect x={px} y={py} width={pw} height={ph} rx={10} fill="none" stroke={m.hi} strokeWidth={1.5} opacity={0.5}/>
      {item.defects.map(renderDefect)}
    </svg>
  )
}

// ═══════════════════════════════════════════
// COUNTDOWN RING
// ═══════════════════════════════════════════
function CountdownRing({ pct, seconds }: { pct: number; seconds: number }) {
  const R = 22, C = 2 * Math.PI * R
  const color = pct > 0.5 ? "#10b981" : pct > 0.25 ? "#f59e0b" : "#ef4444"
  return (
    <div className="relative w-16 h-16 flex items-center justify-center">
      <svg width={52} height={52} viewBox="-26 -26 52 52" className="absolute -rotate-90">
        <circle r={R} fill="none" stroke="#1e293b" strokeWidth={4}/>
        <motion.circle r={R} fill="none" stroke={color} strokeWidth={4}
          strokeDasharray={C} strokeLinecap="round"
          animate={{ strokeDashoffset: C*(1-pct) }}
          transition={{ duration:.1 }}/>
      </svg>
      <span className="relative z-10 text-sm font-black font-mono" style={{ color }}>
        {Math.ceil(seconds)}
      </span>
    </div>
  )
}

// ═══════════════════════════════════════════
// MAIN — QCCheck
// ═══════════════════════════════════════════
export default function QCCheck() {
  const [selectedPack, setSelectedPack] = useState<PackConfig>(PACKS[0])
  const [items,        setItems]        = useState<TestItem[]>(() => generatePackItems(PACKS[0]))
  const [phase,        setPhase]        = useState<Phase>("intro")
  const [idx,          setIdx]          = useState(0)
  const [answers,      setAnswers]      = useState<Answer[]>([])
  const [timeLeft,     setTimeLeft]     = useState(0)
  const [feedbackOK,   setFeedback]     = useState<boolean|null>(null)
  const [frozen,       setFrozen]       = useState(false)
  const [userName,     setUserName]     = useState("")

  const tickRef    = useRef<number>()
  const startedAt  = useRef<number>(0)
  const currentMax = useRef<number>(0)

  const item = items[idx]

  // ── Start a new test item ──────────────────
  const startItem = useCallback((i: number, packItems: TestItem[]) => {
    if (i >= ITEMS_PER_PACK) { setPhase("result"); return }
    setIdx(i)
    setFrozen(false)
    setPhase("ready")
    const limit = packItems[i].timeLimit
    currentMax.current = limit
    setTimeLeft(limit)
    setTimeout(() => {
      setPhase("testing")
      startedAt.current = Date.now()
      clearInterval(tickRef.current)
      tickRef.current = window.setInterval(() => {
        const elapsed = (Date.now() - startedAt.current) / 1000
        const left    = Math.max(0, limit - elapsed)
        setTimeLeft(left)
        if (left <= 0) {
          clearInterval(tickRef.current)
          handleAnswer("timeout", packItems[i], packItems)
        }
      }, 80)
    }, 600)
  }, []) // eslint-disable-line

  const handleAnswer = useCallback((ans: "OK" | "NG" | "timeout", forcedItem?: TestItem, packItems?: TestItem[]) => {
    clearInterval(tickRef.current)
    const resolvedItems = packItems ?? items
    const it = forcedItem ?? resolvedItems[idx]
    const correct = ans === "timeout" ? false : (ans === "OK") === !it.isNG
    setFrozen(true)
    setFeedback(correct)
    setAnswers(prev => [...prev, { item:it, userAnswer:ans, correct, msLeft: timeLeft }])
    setPhase("feedback")
    setTimeout(() => {
      setFeedback(null)
      startItem(idx + 1, resolvedItems)
    }, 900)
  }, [idx, items, timeLeft, startItem]) // eslint-disable-line

  useEffect(() => () => clearInterval(tickRef.current), [])

  // Keyboard: O = OK, N = NG
  useEffect(() => {
    if (phase !== "testing") return
    const fn = (e: KeyboardEvent) => {
      if (e.key === "o" || e.key === "O") handleAnswer("OK")
      if (e.key === "n" || e.key === "N") handleAnswer("NG")
    }
    window.addEventListener("keydown", fn)
    return () => window.removeEventListener("keydown", fn)
  }, [phase, handleAnswer])

  // ── Score ──────────────────────────────────
  const correct = answers.filter(a => a.correct).length
  const total   = answers.length
  const pct     = total > 0 ? Math.round((correct/total)*100) : 0
  const grade   = pct >= 90 ? { label:"優秀 / Excellent", color:"text-green-400", pass:true }
                : pct >= 75 ? { label:"合格 / Pass",       color:"text-blue-400",  pass:true }
                : pct >= 60 ? { label:"要訓練 / Needs Training", color:"text-yellow-400", pass:false }
                :             { label:"不合格 / Fail",      color:"text-red-400",   pass:false }

  // ── INTRO + PACK SELECTION ──────────────────
  if (phase === "intro") return (
    <div className="min-h-screen bg-slate-950 p-4 overflow-y-auto">
      <motion.div className="max-w-2xl mx-auto py-6 space-y-6" initial={{ opacity:0, y:20 }} animate={{ opacity:1, y:0 }}>
        {/* Header */}
        <div className="text-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-indigo-400/10 border border-indigo-400/30 mb-4">
            <Eye size={13} className="text-indigo-400"/>
            <span className="text-indigo-400 text-xs font-mono tracking-widest">QC EYE TEST · 目視検査</span>
          </div>
          <h1 className="text-2xl font-bold text-white mb-1">QC Visual Inspection</h1>
          <p className="text-slate-400 text-sm">10 Pack · 20 soal per sesi · Uji ketajaman mata QC</p>
        </div>

        {/* Instructions */}
        <div className="grid grid-cols-2 gap-2 text-sm">
          {[
            { icon:"👁️", text:"Periksa cacat permukaan: baret, kotoran, lubang" },
            { icon:"⏱️", text:"Setiap part punya batas waktu sesuai pack" },
            { icon:"🖱️", text:"Klik OK jika bersih, NG jika ada cacat" },
            { icon:"⌨️", text:"Keyboard: O = OK · N = NG" },
          ].map((r,i) => (
            <div key={i} className="flex items-start gap-2 p-2.5 bg-slate-800/50 rounded-xl">
              <span className="text-base shrink-0">{r.icon}</span>
              <p className="text-xs text-slate-300">{r.text}</p>
            </div>
          ))}
        </div>

        {/* Pack selection grid */}
        <div>
          <p className="text-[10px] font-mono text-slate-500 uppercase tracking-widest mb-3">Pilih Pack Sesi (10 pack tersedia)</p>
          <div className="grid grid-cols-2 gap-2">
            {PACKS.map(pack => (
              <button key={pack.id} onClick={() => setSelectedPack(pack)}
                className={`text-left p-3 rounded-xl border-2 transition-all ${selectedPack.id === pack.id ? "border-2" : "border-slate-800 bg-slate-900 hover:border-slate-600"}`}
                style={selectedPack.id === pack.id ? {
                  borderColor: pack.color,
                  background: `${pack.color}18`,
                } : {}}>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] font-mono text-slate-500">Pack {pack.id}</span>
                  <span className={`text-[9px] font-bold ${DIFF_COLOR[pack.difficulty]}`}>{pack.difficulty}</span>
                </div>
                <p className="text-sm font-bold text-white">{pack.name}</p>
                <p className="text-[9px] text-slate-400 font-mono">{pack.nameJp}</p>
                <p className="text-[10px] text-slate-500 mt-1 leading-tight">{pack.desc}</p>
                <div className="flex gap-2 mt-1.5 text-[9px] text-slate-600 font-mono">
                  <span>⏱ {pack.timeLo}–{pack.timeHi}s</span>
                  <span>·</span>
                  <span>NG ~{Math.round(pack.ngRatio*100)}%</span>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Name + Start */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-3 p-3 rounded-xl border"
            style={{ borderColor: selectedPack.color + "60", background: selectedPack.color + "10" }}>
            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: selectedPack.color }} />
            <div>
              <p className="text-white font-bold text-sm">Pack {selectedPack.id}: {selectedPack.name}</p>
              <p className="text-slate-400 text-xs">{selectedPack.desc} · 20 soal</p>
            </div>
            <span className={`ml-auto text-[10px] font-bold ${DIFF_COLOR[selectedPack.difficulty]}`}>{selectedPack.difficulty}</span>
          </div>

          <div>
            <label className="text-[10px] text-slate-500 uppercase tracking-wider font-mono">Your Name / 名前</label>
            <input value={userName} onChange={e => setUserName(e.target.value)}
              placeholder="Enter your name..."
              className="w-full mt-1.5 bg-slate-800 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500 placeholder-slate-600"/>
          </div>

          <button onClick={() => {
            const newItems = generatePackItems(selectedPack)
            setItems(newItems)
            setAnswers([])
            setIdx(0)
            startItem(0, newItems)
          }}
            className="w-full py-3.5 rounded-xl text-white font-bold text-sm hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
            style={{ background: `linear-gradient(135deg, ${selectedPack.color}cc, ${selectedPack.color}88)` }}>
            <Eye size={16}/> Mulai Pack {selectedPack.id}: {selectedPack.name}
            <ChevronRight size={16}/>
          </button>
        </div>
      </motion.div>
    </div>
  )

  // ── RESULT ─────────────────────────────────
  if (phase === "result") {
    const ngMissed  = answers.filter(a => a.item.isNG  && a.userAnswer !== "NG").length
    const okWrong   = answers.filter(a => !a.item.isNG && a.userAnswer === "NG").length
    const timeouts  = answers.filter(a => a.userAnswer === "timeout").length
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
        <motion.div className="max-w-lg w-full space-y-4" initial={{ opacity:0, y:20 }} animate={{ opacity:1, y:0 }}>
          <div className="text-center">
            {/* Pack badge */}
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full mb-3 border text-[10px] font-mono"
              style={{ borderColor: selectedPack.color + "60", color: selectedPack.color, background: selectedPack.color + "15" }}>
              Pack {selectedPack.id}: {selectedPack.name}
            </div>
            <div className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full mb-3 border ml-2 ${grade.pass?"border-green-700 bg-green-900/30":"border-red-700 bg-red-900/20"}`}>
              <Award size={13} className={grade.color}/>
              <span className={`text-xs font-mono font-bold ${grade.color}`}>{grade.label}</span>
            </div>
            {userName && <p className="text-slate-400 text-sm mb-1">{userName}</p>}
            <p className="text-slate-500 text-xs font-mono">QC Eye Precision Test · {ITEMS_PER_PACK} soal</p>
          </div>

          {/* Score */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 text-center">
            <div className="text-6xl font-black mb-1" style={{
              color: pct>=90?"#10b981":pct>=75?"#60a5fa":pct>=60?"#f59e0b":"#ef4444"
            }}>{pct}<span className="text-2xl text-slate-500">%</span></div>
            <p className="text-slate-400 text-sm">{correct} / {ITEMS_PER_PACK} correct</p>
            <div className="mt-4 h-2.5 bg-slate-800 rounded-full overflow-hidden">
              <motion.div className="h-full rounded-full"
                initial={{ width:0 }} animate={{ width:`${pct}%`}} transition={{ duration:1, delay:.3 }}
                style={{ backgroundColor:pct>=90?"#10b981":pct>=75?"#60a5fa":pct>=60?"#f59e0b":"#ef4444" }}/>
            </div>
          </div>

          {/* Breakdown */}
          <div className="grid grid-cols-2 gap-3">
            {[
              { label:"NG Missed", val:ngMissed, color:"text-red-400", bg:"bg-red-900/30", desc:"Defect not detected" },
              { label:"OK mis-called NG", val:okWrong, color:"text-yellow-400", bg:"bg-yellow-900/20", desc:"False alarm" },
              { label:"Timed Out", val:timeouts, color:"text-slate-400", bg:"bg-slate-800", desc:"No answer given" },
              { label:"Correct", val:correct, color:"text-green-400", bg:"bg-green-900/30", desc:"Right decisions" },
            ].map(s => (
              <div key={s.label} className={`${s.bg} border border-slate-800 rounded-2xl p-4`}>
                <p className={`text-2xl font-black ${s.color}`}>{s.val}</p>
                <p className="text-[10px] text-slate-400 font-mono">{s.label}</p>
                <p className="text-[9px] text-slate-600">{s.desc}</p>
              </div>
            ))}
          </div>

          {/* Per-item replay */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-800">
              <p className="text-[9px] font-mono text-slate-500 uppercase tracking-widest">Item Breakdown (20 soal)</p>
            </div>
            <div className="max-h-56 overflow-y-auto scada-log-scroll divide-y divide-slate-800/60">
              {answers.map((a, i) => (
                <div key={i} className={`flex items-center gap-3 px-4 py-2.5 ${a.correct?"":"bg-red-950/10"}`}>
                  <span className="text-[10px] font-mono text-slate-600 w-6">{i+1}</span>
                  <div className="w-8 h-8 shrink-0">
                    <PartSVG item={a.item} frozen/>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[10px] font-mono text-slate-300">
                      {PLATE_META[a.item.plate].label.split("/")[0].trim()} · {a.item.shape}
                    </p>
                    <p className="text-[9px] text-slate-500">
                      Actual: <span className={a.item.isNG?"text-red-400":"text-green-400"}>{a.item.isNG?"NG":"OK"}</span>
                      {a.item.defects[0] && ` · ${a.item.defects[0].kind}`}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className={`text-[10px] font-mono font-bold ${a.userAnswer==="timeout"?"text-slate-500":a.userAnswer==="OK"?"text-green-400":"text-red-400"}`}>
                      {a.userAnswer==="timeout"?"—":a.userAnswer}
                    </p>
                    {a.correct
                      ? <CheckCircle2 size={12} className="text-green-500 ml-auto"/>
                      : <XCircle size={12} className="text-red-500 ml-auto"/>}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex gap-3">
            <button onClick={() => {
              const newItems = generatePackItems(selectedPack)
              setItems(newItems)
              setAnswers([])
              setIdx(0)
              startItem(0, newItems)
            }}
              className="flex-1 py-3 rounded-xl text-white text-sm font-bold flex items-center justify-center gap-2"
              style={{ background: `linear-gradient(135deg, ${selectedPack.color}cc, ${selectedPack.color}66)` }}>
              <RotateCcw size={14}/> Ulang Pack Ini
            </button>
            <button onClick={() => setPhase("intro")}
              className="flex-1 py-3 rounded-xl border border-slate-700 text-slate-300 hover:bg-slate-800 text-sm font-medium flex items-center justify-center gap-2">
              <Eye size={14}/> Ganti Pack
            </button>
          </div>
        </motion.div>
      </div>
    )
  }

  // ── TESTING + READY + FEEDBACK ─────────────
  const timePct = currentMax.current > 0 ? timeLeft / currentMax.current : 1

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4 select-none">

      {/* Header strip */}
      <div className="w-full max-w-xl mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full" style={{ backgroundColor: selectedPack.color }} />
          <span className="text-[10px] font-mono text-slate-400 uppercase tracking-widest">
            Pack {selectedPack.id}: {selectedPack.name}
          </span>
          {userName && <span className="text-[10px] font-mono text-slate-600">· {userName}</span>}
        </div>
        <div className="flex items-center gap-2 text-[10px] font-mono">
          <span className="text-slate-500">{idx+1}/{ITEMS_PER_PACK}</span>
          <span className="text-green-400">✓{correct}</span>
          <span className="text-red-400">✗{total - correct}</span>
        </div>
      </div>

      {/* Progress bar (items) */}
      <div className="w-full max-w-xl mb-5 h-1.5 bg-slate-800 rounded-full overflow-hidden">
        <motion.div className="h-full rounded-full"
          animate={{ width:`${(idx/ITEMS_PER_PACK)*100}%`}} transition={{ duration:.3 }}
          style={{ backgroundColor: selectedPack.color }} />
      </div>

      {/* Part plate label */}
      <p className="text-[11px] font-mono text-slate-500 mb-3 uppercase tracking-widest">
        {PLATE_META[item.plate].label} · Part #{idx+1} of {ITEMS_PER_PACK}
      </p>

      {/* MAIN CARD */}
      <div className="relative">

        {/* Feedback overlay */}
        <AnimatePresence>
          {phase === "feedback" && feedbackOK !== null && (
            <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }}
              className="absolute inset-0 z-30 rounded-3xl flex items-center justify-center"
              style={{ backgroundColor: feedbackOK ? "#022c2290" : "#450a0a90" }}>
              {feedbackOK
                ? <motion.div initial={{ scale:.5 }} animate={{ scale:1 }} transition={{ type:"spring", stiffness:300 }}>
                    <CheckCircle2 size={64} className="text-green-400 drop-shadow-lg"/>
                  </motion.div>
                : <motion.div initial={{ scale:.5 }} animate={{ scale:1 }} transition={{ type:"spring", stiffness:300 }}>
                    <XCircle size={64} className="text-red-400 drop-shadow-lg"/>
                  </motion.div>
              }
            </motion.div>
          )}
        </AnimatePresence>

        {/* Ready flash */}
        <AnimatePresence>
          {phase === "ready" && (
            <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }}
              className="absolute inset-0 z-30 rounded-3xl flex items-center justify-center bg-slate-900/90">
              <motion.span className="text-2xl font-black text-indigo-300 font-mono"
                animate={{ scale:[1,1.1,1] }} transition={{ duration:.4, repeat:Infinity }}>
                READY…
              </motion.span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Part display box */}
        <div className="bg-slate-900 border-2 rounded-3xl p-6 relative"
          style={{
            borderColor: phase==="testing" ? (timePct > 0.5 ? "#1e3a2e" : timePct > 0.25 ? "#3b2a00" : "#3b0a0a") : "#1e293b",
            boxShadow: phase==="testing" ? `0 0 40px 4px ${timePct > 0.5 ? "#10b98115" : timePct > 0.25 ? "#f59e0b15" : "#ef444415"}` : "none",
            transition: "border-color .5s, box-shadow .5s"
          }}>
          {/* Part SVG */}
          <motion.div
            key={item.id}
            initial={{ opacity:0, scale:.9 }}
            animate={{ opacity: phase==="testing"||phase==="feedback" ? 1 : 0.3, scale:1 }}
            transition={{ duration:.35 }}>
            <PartSVG item={item} frozen={frozen}/>
          </motion.div>

          {/* Countdown ring — top right */}
          {phase === "testing" && (
            <div className="absolute top-3 right-3">
              <CountdownRing pct={timePct} seconds={timeLeft}/>
            </div>
          )}

          {/* Scan line effect while testing */}
          {phase === "testing" && (
            <motion.div className="absolute left-6 right-6 h-px pointer-events-none"
              style={{ background:"linear-gradient(90deg,transparent,#818cf855,#818cf8,#818cf855,transparent)" }}
              animate={{ top:["20%","85%","20%"] }}
              transition={{ duration: 3, repeat:Infinity, ease:"easeInOut" }}/>
          )}
        </div>
      </div>

      {/* Defect types legend */}
      <div className="flex items-center gap-3 mt-4 text-[9px] font-mono text-slate-700">
        <span>Look for:</span>
        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-slate-600 inline-block"/>dots</span>
        <span className="flex items-center gap-1"><span className="w-4 h-px bg-slate-600 inline-block"/>scratches</span>
        <span className="flex items-center gap-1"><span className="flex gap-0.5">{[0,1,2].map(i=><span key={i} className="w-1 h-1 rounded-full bg-slate-600 inline-block"/>)}</span>clusters</span>
      </div>

      {/* Answer buttons */}
      <div className="flex gap-4 mt-6">
        <motion.button
          whileHover={{ scale:1.04 }} whileTap={{ scale:.97 }}
          disabled={phase !== "testing"}
          onClick={() => handleAnswer("OK")}
          className="flex items-center gap-2.5 px-10 py-4 rounded-2xl font-black text-lg transition-all disabled:opacity-30"
          style={{
            backgroundColor:"#022c22", border:"2px solid #10b981",
            color:"#10b981", boxShadow:"0 0 20px #10b98140"
          }}>
          <CheckCircle2 size={22}/> OK
        </motion.button>

        <motion.button
          whileHover={{ scale:1.04 }} whileTap={{ scale:.97 }}
          disabled={phase !== "testing"}
          onClick={() => handleAnswer("NG")}
          className="flex items-center gap-2.5 px-10 py-4 rounded-2xl font-black text-lg transition-all disabled:opacity-30"
          style={{
            backgroundColor:"#450a0a", border:"2px solid #ef4444",
            color:"#ef4444", boxShadow:"0 0 20px #ef444440"
          }}>
          <XCircle size={22}/> NG
        </motion.button>
      </div>

      {/* Keyboard hint */}
      <p className="mt-3 text-[9px] text-slate-700 font-mono">
        keyboard: <kbd className="px-1 py-0.5 bg-slate-800 rounded text-slate-500">O</kbd> OK &nbsp;
        <kbd className="px-1 py-0.5 bg-slate-800 rounded text-slate-500">N</kbd> NG
      </p>

      {/* NG warning hint on current item (only when time nearly out) */}
      {phase === "testing" && timePct < 0.25 && (
        <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }}
          className="mt-3 flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-red-950/50 border border-red-900">
          <AlertTriangle size={11} className="text-red-400"/>
          <span className="text-[10px] font-mono text-red-400">Time running out! / 時間切れ間近!</span>
        </motion.div>
      )}
    </div>
  )
}
