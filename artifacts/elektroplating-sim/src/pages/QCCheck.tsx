import { useState, useEffect, useRef, useCallback, useMemo } from "react"
import { motion, AnimatePresence } from "framer-motion"
import {
  CheckCircle2, XCircle, Play, Square, RotateCcw, Zap,
  AlertTriangle, Activity, Clock, Download, ChevronDown, ChevronUp,
  Search, Filter, SkipForward
} from "lucide-react"

// ════════════════════════════════════════════════════════════
// TYPES
// ════════════════════════════════════════════════════════════
type QCResult  = "OK" | "NG"
type RunMode   = "idle" | "running" | "paused" | "done"
type PartPhase = "waiting" | "entering" | "scanning" | "sorting" | "cleared"

interface QCRecord {
  id: number
  partNo: string
  timestamp: string
  result: QCResult
  defectType?: string
  kotoran: number      // 0–5  contamination level
  scanDuration: number // ms
  thickness: number    // μm
}

interface DefectType { code: string; jp: string; id: string }

// ════════════════════════════════════════════════════════════
// CONSTANTS
// ════════════════════════════════════════════════════════════
const DEFECTS: DefectType[] = [
  { code:"N5",  jp:"表面汚れ",   id:"Kotoran permukaan" },
  { code:"S2",  jp:"傷",         id:"Goresan" },
  { code:"U3",  jp:"ムラ",       id:"Tidak merata" },
  { code:"T4",  jp:"膜厚不足",   id:"Ketebalan kurang" },
  { code:"B1",  jp:"焼け",       id:"Terbakar" },
  { code:"P6",  jp:"ピット",     id:"Pori/pit" },
]

const NG_RATE = 0.22 // 22% defect rate

function makePart(id: number): QCRecord {
  const isNG    = Math.random() < NG_RATE
  const defect  = isNG ? DEFECTS[Math.floor(Math.random() * DEFECTS.length)] : undefined
  const kotoran = isNG ? Math.floor(Math.random() * 4) + 2 : Math.floor(Math.random() * 2)
  const now     = new Date()
  const mm = String(now.getMinutes()).padStart(2,"0")
  const ss = String(now.getSeconds()).padStart(2,"0")
  const ms = String(id * 3 % 60).padStart(2,"0")
  return {
    id,
    partNo:  `P-${String(id).padStart(3,"0")}`,
    timestamp: `${String(now.getHours()).padStart(2,"0")}:${mm}:${ms}`,
    result:    isNG ? "NG" : "OK",
    defectType: defect ? `${defect.code} · ${defect.jp}` : undefined,
    kotoran,
    scanDuration: 800 + Math.floor(Math.random()*400),
    thickness: parseFloat((3 + Math.random()*4).toFixed(2)),
  }
}

// ════════════════════════════════════════════════════════════
// BELT ANIMATION
// ════════════════════════════════════════════════════════════
function ConveyorBelt({ running }:{ running:boolean }) {
  return (
    <div className="absolute inset-x-0 bottom-0 h-4 overflow-hidden rounded-b-xl">
      <div className="h-full flex">
        {Array.from({length:30},(_,i) => (
          <motion.div key={i} className="w-6 h-full border-r border-slate-700/60 shrink-0"
            style={{ backgroundColor: i%2===0?"#1e293b":"#0f172a" }}
            animate={running?{ x:[0,-24] }:{ x:0 }}
            transition={{ duration:.4, repeat:running?Infinity:0, ease:"linear", delay:0 }}/>
        ))}
      </div>
      {/* Roller */}
      <div className="absolute right-0 top-0 w-4 h-full bg-slate-600 rounded-r" />
      <div className="absolute left-0 top-0 w-4 h-full bg-slate-600 rounded-l" />
    </div>
  )
}

// ════════════════════════════════════════════════════════════
// PART VISUAL
// ════════════════════════════════════════════════════════════
function PartBox({ result, phase, kotoran, partNo }:
  { result?:QCResult; phase:PartPhase; kotoran:number; partNo:string }) {
  const isNG = result === "NG"
  const borderColor = phase==="scanning" ? "#818cf8" : isNG ? "#ef4444" : result==="OK" ? "#10b981" : "#475569"
  const bgColor     = phase==="scanning" ? "#1e1b4b80" : isNG ? "#450a0a60" : result==="OK" ? "#022c2260" : "#1e293b"

  return (
    <div className="relative w-14 h-16 rounded-xl border-2 flex flex-col items-center justify-center shadow-xl overflow-hidden"
      style={{ borderColor, backgroundColor:bgColor, boxShadow:`0 0 12px ${borderColor}55` }}>
      {/* Part surface */}
      <div className="absolute inset-1 rounded-lg" style={{ background:"linear-gradient(135deg,#33415520,#1e293b)" }} />
      {/* Kotoran dots — contamination visualization */}
      {kotoran > 1 && Array.from({length:Math.min(kotoran,5)},(_,i) => (
        <div key={i} className="absolute w-1 h-1 rounded-full bg-amber-700/80"
          style={{ top:`${15+i*13}%`, left:`${20+i*12}%` }} />
      ))}
      {/* Shine */}
      {result==="OK" && (
        <motion.div className="absolute inset-0 bg-green-400/10"
          animate={{ opacity:[0,0.3,0] }} transition={{ duration:1.5, repeat:Infinity }}/>
      )}
      <span className="relative z-10 text-[8px] font-mono font-bold" style={{ color:borderColor }}>{partNo}</span>
      {result && (
        <div className="relative z-10 mt-0.5">
          {result==="OK"
            ? <CheckCircle2 size={14} className="text-green-400"/>
            : <XCircle size={14} className="text-red-400"/>}
        </div>
      )}
    </div>
  )
}

// ════════════════════════════════════════════════════════════
// SCANNER CHAMBER
// ════════════════════════════════════════════════════════════
function ScannerChamber({ phase, result, kotoran }:
  { phase:PartPhase; result?:QCResult; kotoran:number }) {
  const scanning = phase === "scanning"
  return (
    <div className="relative w-36 h-28 rounded-2xl border-2 border-indigo-800 bg-slate-950/80 overflow-hidden flex items-center justify-center"
      style={{ boxShadow:scanning?"0 0 30px #4f46e580":"none", transition:"box-shadow .3s" }}>
      {/* Chamber glass effect */}
      <div className="absolute inset-0 bg-gradient-to-b from-indigo-950/30 to-transparent" />
      {/* Grid lines */}
      {[0,1,2,3].map(i => (
        <div key={i} className="absolute w-full h-px bg-indigo-900/30" style={{ top:`${25+i*18}%` }} />
      ))}
      {[0,1,2,3].map(i => (
        <div key={i} className="absolute h-full w-px bg-indigo-900/30" style={{ left:`${20+i*20}%` }} />
      ))}

      {/* Scanning beam */}
      <AnimatePresence>
        {scanning && (
          <motion.div className="absolute top-0 bottom-0 w-1 rounded-full z-10"
            style={{ background:"linear-gradient(180deg,transparent,#818cf8,#a78bfa,#818cf8,transparent)", boxShadow:"0 0 16px #818cf8" }}
            initial={{ left:"5%" }} animate={{ left:["5%","90%","5%"] }}
            transition={{ duration:1.1, repeat:Infinity, ease:"easeInOut" }}/>
        )}
      </AnimatePresence>

      {/* UV light overlay */}
      <AnimatePresence>
        {scanning && (
          <motion.div className="absolute inset-0 rounded-2xl bg-indigo-500/5"
            animate={{ opacity:[0,.15,0] }} transition={{ duration:.6, repeat:Infinity }}/>
        )}
      </AnimatePresence>

      {/* Kotoran N5 warning */}
      <AnimatePresence>
        {phase==="sorting" && result==="NG" && (
          <motion.div initial={{ opacity:0, scale:.6 }} animate={{ opacity:1, scale:1 }} exit={{ opacity:0 }}
            className="absolute top-2 right-2 flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-950 border border-red-800">
            <AlertTriangle size={8} className="text-red-400"/>
            <span className="text-[8px] font-mono font-bold text-red-400">Kotoran N{kotoran}</span>
          </motion.div>
        )}
        {phase==="sorting" && result==="OK" && (
          <motion.div initial={{ opacity:0, scale:.6 }} animate={{ opacity:1, scale:1 }} exit={{ opacity:0 }}
            className="absolute top-2 right-2 flex items-center gap-1 px-2 py-0.5 rounded-full bg-green-950 border border-green-800">
            <CheckCircle2 size={8} className="text-green-400"/>
            <span className="text-[8px] font-mono font-bold text-green-400">PASS</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* SCAN label */}
      <div className="absolute bottom-2 left-2 text-[8px] font-mono text-indigo-500 flex items-center gap-1">
        <motion.div className="w-1.5 h-1.5 rounded-full bg-indigo-500"
          animate={{ opacity: scanning?[1,.2,1]:1 }}
          transition={{ duration:.5, repeat:scanning?Infinity:0 }}/>
        {scanning?"SCANNING…":"STANDBY"}
      </div>

      {/* Corner brackets */}
      {[["top-1 left-1","border-t-2 border-l-2"],["top-1 right-1","border-t-2 border-r-2"],
        ["bottom-1 left-1","border-b-2 border-l-2"],["bottom-1 right-1","border-b-2 border-r-2"]].map(([pos,cls],i) => (
        <div key={i} className={`absolute w-3 h-3 ${pos} ${cls}`}
          style={{ borderColor:scanning?"#818cf8":"#334155", transition:"border-color .3s" }}/>
      ))}
    </div>
  )
}

// ════════════════════════════════════════════════════════════
// SORT BINS
// ════════════════════════════════════════════════════════════
function SortBin({ type, count, flash }:{ type:"OK"|"NG"; count:number; flash:boolean }) {
  const isOK = type==="OK"
  return (
    <motion.div className="flex flex-col items-center gap-1"
      animate={flash?{ scale:[1,1.08,1] }:{ scale:1 }}
      transition={{ duration:.25 }}>
      <div className={`w-20 h-16 rounded-2xl border-2 flex flex-col items-center justify-center gap-1 relative overflow-hidden`}
        style={{
          borderColor:isOK?"#10b981":"#ef4444",
          backgroundColor:isOK?"#022c2220":"#450a0a20",
          boxShadow:flash?(isOK?"0 0 20px #10b98155":"0 0 20px #ef444455"):"none",
          transition:"box-shadow .2s"
        }}>
        {/* Fill level */}
        <motion.div className="absolute bottom-0 left-0 right-0 rounded-b-2xl"
          style={{ backgroundColor:isOK?"#10b98115":"#ef444415" }}
          animate={{ height:`${Math.min(count,10)*8}%` }}
          transition={{ duration:.5 }}/>
        {isOK ? <CheckCircle2 size={18} className="text-green-400 relative z-10"/>
               : <XCircle size={18} className="text-red-400 relative z-10"/>}
        <span className={`text-lg font-black relative z-10 ${isOK?"text-green-400":"text-red-400"}`}>{count}</span>
      </div>
      <span className={`text-[9px] font-mono font-bold ${isOK?"text-green-500":"text-red-500"}`}>{type}</span>
    </motion.div>
  )
}

// ════════════════════════════════════════════════════════════
// INSPECTION LINE VISUAL
// ════════════════════════════════════════════════════════════
function InspectionLine({ phase, activeRecord, okCount, ngCount, running }:
  { phase:PartPhase; activeRecord:QCRecord|null; okCount:number; ngCount:number; running:boolean }) {
  return (
    <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5">
      <p className="text-[9px] font-mono text-slate-500 uppercase tracking-widest mb-4 flex items-center gap-1.5">
        <Activity size={9}/> Live Inspection Line / 検査ライン
      </p>
      <div className="flex items-center gap-3 relative">

        {/* BARANG JADI — input queue */}
        <div className="flex flex-col items-center gap-2 shrink-0">
          <div className="w-20 h-28 rounded-2xl border-2 border-dashed border-slate-700 bg-slate-900/60 flex flex-col items-center justify-center gap-1 relative">
            {/* Stacked parts */}
            {[0,1,2].map(i => (
              <div key={i} className="w-9 h-3.5 rounded bg-slate-700 border border-slate-600"
                style={{ opacity:1-i*.25, transform:`translateY(${-i*4}px)` }} />
            ))}
            <div className="absolute -top-2 px-2 py-0.5 rounded-full bg-slate-800 border border-slate-700">
              <span className="text-[8px] font-mono text-slate-400">IN</span>
            </div>
          </div>
          <p className="text-[8px] text-slate-500 font-mono text-center">Barang<br/>Jadi</p>
        </div>

        {/* Belt segment 1 */}
        <div className="flex-1 h-8 relative rounded-lg overflow-hidden border border-slate-800">
          <ConveyorBelt running={running && phase==="entering"}/>
          <AnimatePresence>
            {phase==="entering" && activeRecord && (
              <motion.div className="absolute top-1 left-1" initial={{ x:-60 }} animate={{ x:0 }} exit={{ x:60 }}>
                <PartBox result={undefined} phase="entering" kotoran={activeRecord.kotoran} partNo={activeRecord.partNo}/>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* SCANNER */}
        <div className="flex flex-col items-center gap-1.5 shrink-0">
          {/* Kotoran N5 arrow from above */}
          {phase==="scanning" && activeRecord?.result==="NG" && (
            <motion.div initial={{ opacity:0, y:-12 }} animate={{ opacity:1, y:0 }}
              className="flex flex-col items-center gap-0.5">
              <span className="text-[8px] font-mono text-amber-400 font-bold">Kotoran N{activeRecord.kotoran}</span>
              <motion.div className="text-amber-500" animate={{ y:[0,4,0] }} transition={{ duration:.6, repeat:Infinity }}>▼</motion.div>
            </motion.div>
          )}
          {!(phase==="scanning" && activeRecord?.result==="NG") && <div className="h-8"/>}

          <ScannerChamber phase={phase} result={activeRecord?.result} kotoran={activeRecord?.kotoran??0}/>
          <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-950/60 border border-indigo-900/50">
            <Search size={8} className="text-indigo-400"/>
            <span className="text-[8px] font-mono text-indigo-400">UV/XRF SCANNER</span>
          </div>
        </div>

        {/* Belt segment 2 */}
        <div className="flex-1 h-8 relative rounded-lg overflow-hidden border border-slate-800">
          <ConveyorBelt running={running && phase==="sorting"}/>
          <AnimatePresence>
            {phase==="sorting" && activeRecord?.result==="OK" && (
              <motion.div className="absolute top-1 right-1" initial={{ x:-60, opacity:0 }} animate={{ x:0, opacity:1 }} exit={{ x:60 }}>
                <PartBox result="OK" phase="sorting" kotoran={activeRecord.kotoran} partNo={activeRecord.partNo}/>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Sort bins */}
        <div className="flex flex-col gap-2 shrink-0">
          <SortBin type="OK" count={okCount} flash={phase==="sorting" && activeRecord?.result==="OK"}/>
          {/* NG chute from scanner */}
          <AnimatePresence>
            {phase==="sorting" && activeRecord?.result==="NG" && (
              <motion.div initial={{ opacity:0, scale:.5, y:-20 }} animate={{ opacity:1, scale:1, y:0 }} exit={{ opacity:0 }}
                className="absolute -right-2 top-1/2 -translate-y-1/2">
                <PartBox result="NG" phase="sorting" kotoran={activeRecord.kotoran} partNo={activeRecord.partNo}/>
              </motion.div>
            )}
          </AnimatePresence>
          <SortBin type="NG" count={ngCount} flash={phase==="sorting" && activeRecord?.result==="NG"}/>
        </div>
      </div>

      {/* Active part info bar */}
      <div className="mt-4 h-8 flex items-center gap-3 px-3 rounded-xl bg-slate-900 border border-slate-800">
        {activeRecord ? (
          <>
            <motion.div className="w-1.5 h-1.5 rounded-full bg-indigo-400"
              animate={{ opacity:[1,.2,1] }} transition={{ duration:.6, repeat:Infinity }}/>
            <span className="text-[10px] font-mono text-slate-300">{activeRecord.partNo}</span>
            <span className="text-[9px] text-slate-500">|</span>
            <span className="text-[10px] font-mono text-slate-400">t={activeRecord.timestamp}</span>
            <span className="text-[9px] text-slate-500">|</span>
            <span className="text-[10px] font-mono text-slate-400">{activeRecord.thickness}μm</span>
            {activeRecord.defectType && <>
              <span className="text-[9px] text-slate-500">|</span>
              <span className="text-[10px] font-mono text-amber-400">{activeRecord.defectType}</span>
            </>}
            <div className={`ml-auto text-[10px] font-bold font-mono px-2 py-0.5 rounded-full ${
              activeRecord.result==="OK"?"bg-green-900/60 text-green-400":"bg-red-900/60 text-red-400"}`}>
              {activeRecord.result}
            </div>
          </>
        ) : (
          <span className="text-[10px] font-mono text-slate-700">— Standby — 待機中 —</span>
        )}
      </div>
    </div>
  )
}

// ════════════════════════════════════════════════════════════
// RECORD TABLE
// ════════════════════════════════════════════════════════════
function RecordTable({ records, processedCount }:{ records:QCRecord[]; processedCount:number }) {
  const [filter, setFilter] = useState<"all"|"OK"|"NG">("all")
  const [tableOpen, setTableOpen] = useState(true)

  const displayed = useMemo(() =>
    records.slice(0, processedCount).filter(r => filter==="all" || r.result===filter).reverse(),
    [records, processedCount, filter]
  )

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
      <button onClick={() => setTableOpen(o=>!o)}
        className="w-full flex items-center justify-between px-5 py-3 hover:bg-slate-800/50 transition-colors">
        <p className="text-[9px] font-mono text-slate-500 uppercase tracking-widest flex items-center gap-1.5">
          <Filter size={9}/> Task Records / タスク記録 ({processedCount}/100)
        </p>
        {tableOpen ? <ChevronUp size={13} className="text-slate-600"/> : <ChevronDown size={13} className="text-slate-600"/>}
      </button>

      {tableOpen && (
        <>
          <div className="flex gap-2 px-5 pb-3">
            {(["all","OK","NG"] as const).map(f => (
              <button key={f} onClick={() => setFilter(f)}
                className={`px-3 py-1 rounded-lg text-[10px] font-mono font-bold transition-colors ${
                  filter===f ? f==="NG"?"bg-red-900/50 text-red-300 border border-red-800":f==="OK"?"bg-green-900/50 text-green-300 border border-green-800":"bg-slate-700 text-slate-200 border border-slate-600"
                  : "bg-slate-800 text-slate-500 hover:bg-slate-700 border border-transparent"}`}>
                {f==="all"?`ALL (${processedCount})`:`${f} (${records.slice(0,processedCount).filter(r=>r.result===f).length})`}
              </button>
            ))}
          </div>

          <div className="overflow-auto max-h-64 scada-log-scroll">
            <table className="w-full text-[10px] font-mono">
              <thead className="sticky top-0 bg-slate-900 z-10">
                <tr className="border-b border-slate-800">
                  {["#","Part No","Time","Result","Defect","Kotoran","Thickness"].map(h => (
                    <th key={h} className="px-3 py-2 text-left text-[8px] font-bold text-slate-600 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <AnimatePresence>
                  {displayed.map((r, i) => (
                    <motion.tr key={r.id}
                      initial={{ opacity:0, x:-10 }} animate={{ opacity:1, x:0 }}
                      transition={{ delay: i < 5 ? i*.04 : 0 }}
                      className={`border-b border-slate-800/60 hover:bg-slate-800/30 transition-colors ${i===0&&processedCount>0?"bg-slate-800/40":""}`}>
                      <td className="px-3 py-2 text-slate-600">{r.id}</td>
                      <td className="px-3 py-2 text-slate-300 font-bold">{r.partNo}</td>
                      <td className="px-3 py-2 text-slate-500">{r.timestamp}</td>
                      <td className="px-3 py-2">
                        <span className={`px-1.5 py-0.5 rounded font-bold ${r.result==="OK"?"bg-green-900/50 text-green-400":"bg-red-900/50 text-red-400"}`}>
                          {r.result}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-amber-400">{r.defectType ?? "—"}</td>
                      <td className="px-3 py-2">
                        <div className="flex items-center gap-1">
                          {Array.from({length:5},(_,j) => (
                            <div key={j} className="w-1 h-1 rounded-full"
                              style={{ backgroundColor: j < r.kotoran ? "#f59e0b" : "#1e293b" }}/>
                          ))}
                        </div>
                      </td>
                      <td className="px-3 py-2 text-slate-400">{r.thickness}μm</td>
                    </motion.tr>
                  ))}
                </AnimatePresence>
              </tbody>
            </table>
            {displayed.length===0 && (
              <div className="text-center py-8 text-slate-700 font-mono text-[10px]">
                {processedCount===0 ? "No records yet — start simulation" : `No ${filter} records found`}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}

// ════════════════════════════════════════════════════════════
// MAIN — QCCheck
// ════════════════════════════════════════════════════════════
export default function QCCheck() {
  const [records]       = useState<QCRecord[]>(() => Array.from({length:100},(_,i) => makePart(i+1)))
  const [mode,          setMode]         = useState<RunMode>("idle")
  const [currentIdx,    setCurrentIdx]   = useState(0)
  const [partPhase,     setPartPhase]    = useState<PartPhase>("waiting")
  const [activeRecord,  setActiveRecord] = useState<QCRecord|null>(null)
  const [okCount,       setOkCount]      = useState(0)
  const [ngCount,       setNgCount]      = useState(0)
  const [logs,          setLogs]         = useState<string[]>([])
  const [speed,         setSpeed]        = useState<1|2|3>(1)

  const speedMs = { 1:2600, 2:1400, 3:600 }
  const timers  = useRef<number[]>([])

  const clearTimers = () => { timers.current.forEach(clearTimeout); timers.current = [] }

  const addLog = useCallback((msg: string) => {
    setLogs(l => [msg, ...l].slice(0, 50))
  }, [])

  const processNext = useCallback((idx: number, ok: number, ng: number, recs: QCRecord[]) => {
    if (idx >= recs.length) {
      setMode("done")
      setPartPhase("waiting")
      setActiveRecord(null)
      addLog(`✅ All 100 parts inspected — OK:${ok} NG:${ng} Rate:${Math.round(ok/recs.length*100)}%`)
      return
    }
    const rec = recs[idx]
    const total = speedMs[speed]

    setActiveRecord(rec)
    setPartPhase("entering")

    const t1 = window.setTimeout(() => setPartPhase("scanning"), total * 0.3)
    const t2 = window.setTimeout(() => {
      setPartPhase("sorting")
      if (rec.result==="OK") setOkCount(o => o+1)
      else setNgCount(n => n+1)
      addLog(`${rec.result==="OK"?"✓":"✗"} ${rec.partNo} → ${rec.result}${rec.defectType?" | "+rec.defectType:""}`)
    }, total * 0.65)
    const t3 = window.setTimeout(() => {
      setPartPhase("waiting")
      setCurrentIdx(idx+1)
    }, total * 0.95)

    timers.current = [t1, t2, t3]
  }, [speed, addLog]) // eslint-disable-line

  // Advance to next part
  useEffect(() => {
    if (mode !== "running") return
    processNext(currentIdx, okCount, ngCount, records)
  }, [mode, currentIdx]) // eslint-disable-line

  const start = () => {
    clearTimers()
    if (currentIdx >= records.length) {
      // Restart
      setCurrentIdx(0); setOkCount(0); setNgCount(0)
      setLogs([]); setPartPhase("waiting"); setActiveRecord(null)
      setTimeout(() => setMode("running"), 80)
    } else {
      setMode("running")
    }
  }
  const pause  = () => { clearTimers(); setMode("paused") }
  const reset  = () => {
    clearTimers(); setMode("idle"); setCurrentIdx(0); setOkCount(0); setNgCount(0)
    setPartPhase("waiting"); setActiveRecord(null); setLogs([])
  }
  const skipAll = () => {
    clearTimers(); setPartPhase("waiting"); setActiveRecord(null)
    const okC = records.filter(r=>r.result==="OK").length
    const ngC = records.filter(r=>r.result==="NG").length
    setOkCount(okC); setNgCount(ngC); setCurrentIdx(100); setMode("done")
    addLog(`⚡ Fast-completed: OK:${okC} NG:${ngC}`)
  }

  const exportJSON = () => {
    const out = { exportedAt:new Date().toISOString(), total:100, ok:okCount, ng:ngCount, passRate:`${Math.round(okCount/Math.max(1,currentIdx)*100)}%`, records }
    const b = new Blob([JSON.stringify(out,null,2)],{type:"application/json"})
    const a = document.createElement("a"); a.href=URL.createObjectURL(b); a.download=`qc-report-${Date.now()}.json`; a.click()
  }

  const processedCount = currentIdx
  const passRate       = processedCount > 0 ? Math.round(okCount/processedCount*100) : 0
  const rateColor      = passRate>=90?"text-green-400":passRate>=75?"text-yellow-400":"text-red-400"

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col">

      {/* ── SCADA Header ── */}
      <div className="bg-slate-900 border-b border-slate-800 px-5 py-3 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <motion.div className="w-2 h-2 rounded-full"
              style={{ backgroundColor: mode==="running"?"#10b981":mode==="paused"?"#f59e0b":"#475569" }}
              animate={{ opacity: mode==="running"?[1,.3,1]:1 }} transition={{ duration:1.2, repeat:Infinity }}/>
            <span className="font-mono font-bold text-sm tracking-widest"
              style={{ color: mode==="running"?"#10b981":mode==="paused"?"#f59e0b":"#94a3b8" }}>
              QC SCADA
            </span>
          </div>
          <span className="text-slate-600 text-xs font-mono hidden md:inline">品質検査シミュレーション / QC Inspection Simulation</span>
        </div>

        {/* Live stats */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-3 text-xs font-mono">
            <span className="text-slate-500">{processedCount}/100</span>
            <span className="text-green-400 flex items-center gap-1"><CheckCircle2 size={11}/> OK:{okCount}</span>
            <span className="text-red-400 flex items-center gap-1"><XCircle size={11}/> NG:{ngCount}</span>
            {processedCount > 0 && <span className={`font-bold ${rateColor}`}>PASS {passRate}%</span>}
          </div>
          <button onClick={exportJSON} disabled={processedCount===0}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-[10px] font-mono text-slate-400 hover:text-white disabled:opacity-30 transition-colors">
            <Download size={10}/> Export
          </button>
        </div>
      </div>

      <div className="flex-1 flex flex-col lg:flex-row gap-0 min-h-0">

        {/* ── MAIN AREA ── */}
        <div className="flex-1 flex flex-col gap-4 p-4 min-w-0">

          {/* Controls */}
          <div className="flex items-center gap-2.5 bg-slate-900 border border-slate-800 rounded-2xl px-4 py-3">
            <span className="text-[9px] font-mono text-slate-500 uppercase tracking-widest mr-1">Control</span>

            {mode==="idle"||mode==="paused"||mode==="done" ? (
              <button onClick={start}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-green-600 hover:bg-green-500 text-white text-xs font-bold transition-colors">
                <Play size={12}/>{mode==="done"?"Restart":"Start"} / {mode==="done"?"再開始":"開始"}
              </button>
            ) : (
              <button onClick={pause}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold transition-colors">
                <Square size={12}/> Pause / 一時停止
              </button>
            )}
            <button onClick={reset}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-700 hover:bg-slate-600 text-slate-200 text-xs font-bold transition-colors">
              <RotateCcw size={12}/> Reset
            </button>
            <button onClick={skipAll} disabled={mode==="idle"}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-700 hover:bg-indigo-600 text-white text-xs font-bold disabled:opacity-40 transition-colors">
              <SkipForward size={12}/> Complete All
            </button>

            <div className="flex-1"/>

            {/* Speed */}
            <div className="flex items-center gap-1.5 border-l border-slate-700 pl-3">
              <Zap size={11} className="text-slate-500"/>
              <span className="text-[9px] text-slate-500 font-mono">Speed:</span>
              {([1,2,3] as const).map(s => (
                <button key={s} onClick={() => setSpeed(s)}
                  className={`w-7 h-6 rounded-lg text-[10px] font-bold transition-colors ${speed===s?"bg-indigo-600 text-white":"bg-slate-800 text-slate-400 hover:bg-slate-700"}`}>
                  {s}x
                </button>
              ))}
            </div>
          </div>

          {/* Inspection Line */}
          <InspectionLine
            phase={partPhase}
            activeRecord={activeRecord}
            okCount={okCount}
            ngCount={ngCount}
            running={mode==="running"}/>

          {/* Stats row */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { label:"Total Inspected", val:processedCount, unit:"pcs", color:"text-slate-200" },
              { label:"Pass (OK)", val:okCount, unit:`${passRate}%`, color:"text-green-400" },
              { label:"Fail (NG)", val:ngCount, unit:`${processedCount>0?Math.round(ngCount/processedCount*100):0}%`, color:"text-red-400" },
              { label:"Avg Thickness", val:processedCount>0?parseFloat((records.slice(0,processedCount).reduce((s,r)=>s+r.thickness,0)/processedCount).toFixed(2)):"—", unit:"μm", color:"text-indigo-300" },
            ].map(s => (
              <div key={s.label} className="bg-slate-900 border border-slate-800 rounded-2xl p-4 text-center">
                <p className="text-[8px] text-slate-500 uppercase tracking-wider mb-1">{s.label}</p>
                <p className={`text-2xl font-black ${s.color}`}>{s.val}</p>
                <p className="text-[10px] text-slate-500">{s.unit}</p>
              </div>
            ))}
          </div>

          {/* Progress bar */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
            <div className="flex justify-between text-[9px] text-slate-500 font-mono mb-2">
              <span>Inspection Progress / 検査進捗</span>
              <span>{processedCount}/100 parts</span>
            </div>
            <div className="h-3 bg-slate-800 rounded-full overflow-hidden flex gap-0.5">
              <motion.div className="h-full bg-gradient-to-r from-green-600 to-green-400 rounded-full"
                animate={{ width:`${okCount}%` }} transition={{ duration:.3 }}/>
              <motion.div className="h-full bg-gradient-to-r from-red-600 to-red-400 rounded-full"
                animate={{ width:`${ngCount}%` }} transition={{ duration:.3 }}/>
            </div>
            <div className="flex justify-between text-[8px] mt-1">
              <span className="text-green-500">OK: {okCount}</span>
              <span className="text-red-500">NG: {ngCount}</span>
            </div>
          </div>

          {/* Record table */}
          <RecordTable records={records} processedCount={processedCount}/>
        </div>

        {/* ── RIGHT: Log ── */}
        <div className="w-full lg:w-64 shrink-0 p-4 lg:pl-0 flex flex-col gap-3">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-col flex-1 min-h-0">
            <p className="text-[9px] font-mono text-slate-500 uppercase tracking-widest flex items-center gap-1.5 mb-3 shrink-0">
              <Clock size={9}/> Live Log / ログ
            </p>
            <div className="flex-1 space-y-1 overflow-y-auto scada-log-scroll">
              {logs.length===0 && (
                <div className="text-center py-6 text-slate-700 text-[10px] font-mono">No events yet</div>
              )}
              {logs.map((l,i) => (
                <motion.div key={i} initial={{ opacity:0, x:8 }} animate={{ opacity:1, x:0 }}
                  className={`text-[9px] font-mono px-2 py-1.5 rounded-lg ${
                    l.includes("✗")||l.includes("NG") ? "bg-red-950/30 text-red-300" :
                    l.includes("✅") ? "bg-blue-950/30 text-blue-300" : "bg-green-950/30 text-green-300"}`}>
                  {l}
                </motion.div>
              ))}
            </div>
          </div>

          {/* Defect breakdown */}
          {processedCount > 0 && (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
              <p className="text-[9px] font-mono text-slate-500 uppercase tracking-widest mb-3">Defect Breakdown</p>
              <div className="space-y-1.5">
                {DEFECTS.map(d => {
                  const cnt = records.slice(0,processedCount).filter(r => r.defectType?.startsWith(d.code)).length
                  if (cnt===0) return null
                  return (
                    <div key={d.code} className="flex items-center gap-2">
                      <span className="text-[9px] font-mono text-amber-400 w-6">{d.code}</span>
                      <div className="flex-1 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                        <div className="h-full bg-amber-600 rounded-full"
                          style={{ width:`${(cnt/ngCount)*100}%` }}/>
                      </div>
                      <span className="text-[9px] text-slate-400 w-4 text-right">{cnt}</span>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* Kotoran legend */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
            <p className="text-[9px] font-mono text-slate-500 uppercase tracking-widest mb-3">Kotoran Level / 汚染度</p>
            <div className="space-y-2">
              {[
                { n:0, label:"None / なし",         color:"text-slate-500" },
                { n:1, label:"Trace / 痕跡",         color:"text-slate-400" },
                { n:2, label:"Slight N2 / 軽微",     color:"text-yellow-500" },
                { n:3, label:"Moderate N3 / 中程度", color:"text-amber-500" },
                { n:4, label:"Heavy N4 / 重度",      color:"text-orange-500" },
                { n:5, label:"Severe N5 / 深刻",     color:"text-red-500" },
              ].map(l => (
                <div key={l.n} className="flex items-center gap-2">
                  <div className="flex gap-0.5 w-10">
                    {Array.from({length:5},(_,j) => (
                      <div key={j} className="w-1.5 h-1.5 rounded-full"
                        style={{ backgroundColor: j < l.n ? "#f59e0b" : "#1e293b" }}/>
                    ))}
                  </div>
                  <span className={`text-[9px] font-mono ${l.color}`}>{l.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Completion toast */}
      <AnimatePresence>
        {mode==="done" && (
          <motion.div initial={{ opacity:0, y:40 }} animate={{ opacity:1, y:0 }} exit={{ opacity:0, y:40 }}
            className="fixed bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-3 px-6 py-4 rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl z-50">
            <CheckCircle2 size={20} className="text-green-400"/>
            <div>
              <p className="text-sm font-bold text-white">Simulation Complete / 検査完了</p>
              <p className="text-[10px] text-slate-400 font-mono">100 parts · OK:{okCount} NG:{ngCount} · Pass rate: {passRate}%</p>
            </div>
            <button onClick={exportJSON}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold">
              <Download size={12}/> Export JSON
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
