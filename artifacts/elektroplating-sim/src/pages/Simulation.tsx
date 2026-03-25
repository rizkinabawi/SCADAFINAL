import { useState, useRef } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { useCalculateElectroplating } from "@workspace/api-client-react"
import type { SimulationInput, SimulationInputMetalType } from "@workspace/api-client-react/src/generated/api.schemas"
import { Play, Settings2, AlertTriangle, Zap, Droplets, Scale, Timer, Activity, Microscope, BarChart3, CheckCircle2, XCircle, ScanLine } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from "recharts"

const METAL_PROPERTIES = {
  gold:   { color: "#fbbf24", name: "Emas (Au)",     ion: "Au³⁺", n: 3 },
  silver: { color: "#94a3b8", name: "Perak (Ag)",    ion: "Ag⁺",  n: 1 },
  copper: { color: "#d97706", name: "Tembaga (Cu)",  ion: "Cu²⁺", n: 2 },
  nickel: { color: "#a8a29e", name: "Nikel (Ni)",    ion: "Ni²⁺", n: 2 },
  zinc:   { color: "#7dd3fc", name: "Seng (Zn)",     ion: "Zn²⁺", n: 2 },
}

// ---- UV Scanner Component ----
function UVScanner() {
  const [scanning, setScanning] = useState(false)
  const [results, setResults] = useState<{ point: string; thickness: number; pass: boolean }[] | null>(null)
  const [progress, setProgress] = useState(0)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const PASS_MIN = 3
  const PASS_MAX = 12

  const startScan = () => {
    setScanning(true)
    setResults(null)
    setProgress(0)
    let prog = 0
    timerRef.current = setInterval(() => {
      prog += 4
      setProgress(prog)
      if (prog >= 100) {
        clearInterval(timerRef.current!)
        const pts = ["P1", "P2", "P3", "P4", "P5", "P6", "P7", "P8"].map(p => {
          const t = parseFloat((Math.random() * 15 + 1).toFixed(2))
          return { point: p, thickness: t, pass: t >= PASS_MIN && t <= PASS_MAX }
        })
        setResults(pts)
        setScanning(false)
      }
    }, 60)
  }

  const avgThickness = results ? results.reduce((s, r) => s + r.thickness, 0) / results.length : 0
  const passCount = results ? results.filter(r => r.pass).length : 0
  const overallPass = results ? passCount === results.length : false

  return (
    <div className="space-y-6">
      <Card className="glass-panel border-slate-200 overflow-hidden">
        <CardHeader className="pb-3 bg-indigo-50 border-b border-indigo-100">
          <CardTitle className="text-lg flex items-center gap-2 text-indigo-900">
            <Microscope size={20} className="text-indigo-600" />
            UV蛍光膜厚測定 — UV Fluorescence Thickness Scanner
          </CardTitle>
          <p className="text-sm text-indigo-700 opacity-80">蛍光X線法による皮膜厚さ測定シミュレーション / Simulates XRF thickness measurement</p>
        </CardHeader>
        <CardContent className="p-6">
          {/* Metal surface preview */}
          <div className="relative rounded-2xl overflow-hidden bg-slate-900 h-36 mb-6 border border-slate-700">
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-64 h-20 rounded-xl bg-gradient-to-r from-yellow-400 via-amber-300 to-yellow-500 shadow-lg opacity-80" style={{ boxShadow: '0 0 30px #fbbf2460' }}>
                <div className="h-full flex items-center justify-center text-amber-900 font-bold text-sm opacity-70">
                  金属表面 / Metal Surface
                </div>
              </div>
            </div>

            {/* Scan line animation */}
            {scanning && (
              <motion.div
                className="absolute left-0 right-0 h-0.5 bg-purple-400 shadow-[0_0_12px_4px_rgba(167,139,250,0.8)]"
                initial={{ top: "0%" }}
                animate={{ top: "100%" }}
                transition={{ duration: 1.8, repeat: Infinity, ease: "linear" }}
              />
            )}
            {scanning && (
              <div className="absolute top-2 left-3 text-purple-300 text-xs font-mono animate-pulse">
                🔬 UV スキャン中... Scanning...
              </div>
            )}
            {results && !scanning && (
              <div className="absolute top-2 left-3 flex items-center gap-2">
                {overallPass
                  ? <span className="flex items-center gap-1 text-green-400 text-xs font-bold bg-green-900/40 px-2 py-1 rounded-full"><CheckCircle2 size={12} /> PASS — 合格</span>
                  : <span className="flex items-center gap-1 text-red-400 text-xs font-bold bg-red-900/40 px-2 py-1 rounded-full"><XCircle size={12} /> FAIL — 不合格</span>
                }
              </div>
            )}
          </div>

          {/* Progress bar */}
          {scanning && (
            <div className="mb-4">
              <div className="flex justify-between text-xs text-slate-500 mb-1">
                <span className="flex items-center gap-1"><ScanLine size={12} /> スキャン進捗 / Scan Progress</span>
                <span>{progress}%</span>
              </div>
              <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                <motion.div
                  className="h-full bg-gradient-to-r from-purple-500 to-indigo-400"
                  style={{ width: `${progress}%` }}
                  transition={{ duration: 0.1 }}
                />
              </div>
            </div>
          )}

          <Button
            onClick={startScan}
            disabled={scanning}
            className="w-full gap-2 bg-indigo-600 hover:bg-indigo-700"
            size="lg"
          >
            {scanning
              ? <><span className="animate-spin rounded-full h-4 w-4 border-b-2 border-white inline-block" /> スキャン中... Scanning...</>
              : <><Microscope size={18} /> UV スキャン開始 (Start UV Scan)</>
            }
          </Button>
        </CardContent>
      </Card>

      {/* Results */}
      <AnimatePresence>
        {results && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="space-y-4"
          >
            {/* Summary */}
            <div className="grid grid-cols-3 gap-4">
              <Card className="border-0 bg-indigo-50 shadow-sm">
                <CardContent className="p-4 text-center">
                  <p className="text-xs text-indigo-600 font-medium mb-1">平均膜厚 / Avg</p>
                  <p className="text-2xl font-black text-indigo-900">{avgThickness.toFixed(2)}</p>
                  <p className="text-xs text-indigo-700">μm</p>
                </CardContent>
              </Card>
              <Card className="border-0 bg-green-50 shadow-sm">
                <CardContent className="p-4 text-center">
                  <p className="text-xs text-green-600 font-medium mb-1">合格点 / Pass</p>
                  <p className="text-2xl font-black text-green-900">{passCount}/{results.length}</p>
                  <p className="text-xs text-green-700">測定点</p>
                </CardContent>
              </Card>
              <Card className={`border-0 shadow-sm ${overallPass ? 'bg-green-100' : 'bg-red-100'}`}>
                <CardContent className="p-4 text-center">
                  <p className={`text-xs font-medium mb-1 ${overallPass ? 'text-green-700' : 'text-red-700'}`}>判定 / Result</p>
                  <p className={`text-2xl font-black ${overallPass ? 'text-green-900' : 'text-red-900'}`}>
                    {overallPass ? "PASS" : "FAIL"}
                  </p>
                  <p className={`text-xs ${overallPass ? 'text-green-700' : 'text-red-700'}`}>{overallPass ? "合格" : "不合格"}</p>
                </CardContent>
              </Card>
            </div>

            {/* Chart */}
            <Card className="glass-panel border-slate-200">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2 text-slate-700">
                  <BarChart3 size={16} className="text-indigo-500" /> 膜厚分布グラフ / Thickness Distribution (μm)
                </CardTitle>
              </CardHeader>
              <CardContent className="pb-4">
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={results} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="point" tick={{ fontSize: 11 }} />
                    <YAxis unit="μm" tick={{ fontSize: 11 }} domain={[0, 18]} />
                    <Tooltip formatter={(v: number) => [`${v} μm`, "膜厚"]} />
                    <ReferenceLine y={PASS_MIN} stroke="#22c55e" strokeDasharray="4 2" label={{ value: `Min ${PASS_MIN}μm`, position: "right", fontSize: 10, fill: "#22c55e" }} />
                    <ReferenceLine y={PASS_MAX} stroke="#ef4444" strokeDasharray="4 2" label={{ value: `Max ${PASS_MAX}μm`, position: "right", fontSize: 10, fill: "#ef4444" }} />
                    <Bar dataKey="thickness" radius={[6, 6, 0, 0]}
                      fill="#6366f1"
                      label={{ position: "top", fontSize: 9, formatter: (v: number) => `${v}μm` }}
                    />
                  </BarChart>
                </ResponsiveContainer>
                <p className="text-xs text-slate-500 text-center mt-2">合格範囲: {PASS_MIN}–{PASS_MAX} μm / Pass range: {PASS_MIN}–{PASS_MAX} μm</p>
              </CardContent>
            </Card>

            {/* Individual points */}
            <div className="grid grid-cols-4 gap-2">
              {results.map(r => (
                <div key={r.point} className={`p-3 rounded-xl border text-center ${r.pass ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
                  <p className="text-xs font-bold text-slate-600 mb-1">{r.point}</p>
                  <p className={`text-sm font-black ${r.pass ? 'text-green-700' : 'text-red-700'}`}>{r.thickness}μm</p>
                  {r.pass
                    ? <CheckCircle2 size={14} className="mx-auto mt-1 text-green-500" />
                    : <XCircle size={14} className="mx-auto mt-1 text-red-500" />
                  }
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

// ---- Main Simulation Page ----
export default function Simulation() {
  const [activeTab, setActiveTab] = useState<"sim" | "uv">("sim")
  const [params, setParams] = useState<SimulationInput>({
    voltage: 12,
    current: 2.5,
    timeSeconds: 600,
    metalType: "copper" as SimulationInputMetalType,
    concentration: 50,
  })

  const [isSimulating, setIsSimulating] = useState(false)
  const { mutate: calculate, data: result, isPending } = useCalculateElectroplating()

  const handleSimulate = () => {
    setIsSimulating(true)
    setTimeout(() => {
      calculate({ data: params })
      setIsSimulating(false)
    }, 2000)
  }

  const handleParamChange = (key: keyof SimulationInput, value: number | string) => {
    setParams(prev => ({ ...prev, [key]: value }))
  }

  const activeMetal = METAL_PROPERTIES[params.metalType as keyof typeof METAL_PROPERTIES]

  const unsafeVoltage = params.voltage > 20
  const unsafeConc = params.concentration < 15 || params.concentration > 90

  const renderIons = () => {
    if (!isSimulating) return null
    return Array.from({ length: 8 }, (_, i) => (
      <motion.div
        key={i}
        className="absolute w-6 h-6 rounded-full flex items-center justify-center text-[8px] font-bold text-white shadow-sm"
        style={{ backgroundColor: activeMetal.color, left: "25%", top: `${30 + i * 8}%` }}
        initial={{ x: 0, opacity: 0 }}
        animate={{ x: 180, opacity: [0, 1, 1, 0] }}
        transition={{ duration: 1.5, repeat: Infinity, delay: i * 0.2, ease: "linear" }}
      >
        {activeMetal.ion}
      </motion.div>
    ))
  }

  return (
    <div className="min-h-screen bg-slate-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-6">
          <h1 className="text-3xl font-display font-bold text-slate-900">Simulasi Elektroplating</h1>
          <p className="text-slate-600 mt-1">Atur parameter dan amati proses pelapisan logam secara virtual.</p>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-6">
          <button
            onClick={() => setActiveTab("sim")}
            className={`px-5 py-2.5 rounded-xl text-sm font-semibold transition-all flex items-center gap-2 ${
              activeTab === "sim"
                ? "bg-primary text-white shadow"
                : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
            }`}
          >
            <Activity size={15} /> Simulasi Elektrolisis
          </button>
          <button
            onClick={() => setActiveTab("uv")}
            className={`px-5 py-2.5 rounded-xl text-sm font-semibold transition-all flex items-center gap-2 ${
              activeTab === "uv"
                ? "bg-indigo-600 text-white shadow"
                : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
            }`}
          >
            <Microscope size={15} /> UV 膜厚測定
          </button>
        </div>

        <AnimatePresence mode="wait">
          {activeTab === "sim" ? (
            <motion.div key="sim" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                {/* Controls Panel */}
                <div className="lg:col-span-4 space-y-4">
                  <Card className="glass-panel border-slate-200">
                    <CardHeader className="pb-4">
                      <CardTitle className="text-lg flex items-center gap-2 text-slate-800">
                        <Settings2 size={20} className="text-primary" /> Parameter
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-5">
                      {/* Metal Type */}
                      <div className="space-y-2">
                        <label className="text-sm font-medium text-slate-700 block">Jenis Logam (Anoda)</label>
                        <select
                          className="w-full bg-white border border-slate-300 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
                          value={params.metalType}
                          onChange={(e) => handleParamChange("metalType", e.target.value)}
                        >
                          <option value="copper">Tembaga (Cu)</option>
                          <option value="gold">Emas (Au)</option>
                          <option value="silver">Perak (Ag)</option>
                          <option value="nickel">Nikel (Ni)</option>
                          <option value="zinc">Seng (Zn)</option>
                        </select>
                      </div>

                      {/* Voltage */}
                      <div className="space-y-2">
                        <div className="flex justify-between">
                          <label className="text-sm font-medium text-slate-700 flex items-center gap-1"><Zap size={14} className="text-yellow-500" /> Tegangan</label>
                          <span className={`text-sm font-bold ${unsafeVoltage ? "text-red-500" : "text-primary"}`}>{params.voltage} V</span>
                        </div>
                        <input type="range" min="1" max="24" step="0.5" value={params.voltage}
                          onChange={(e) => handleParamChange("voltage", parseFloat(e.target.value))}
                          className="w-full accent-primary" />
                        {unsafeVoltage && (
                          <p className="text-xs text-red-500 flex items-center gap-1"><AlertTriangle size={11} /> Tegangan terlalu tinggi! Risiko korosi berlebih.</p>
                        )}
                      </div>

                      {/* Current */}
                      <div className="space-y-2">
                        <div className="flex justify-between">
                          <label className="text-sm font-medium text-slate-700 flex items-center gap-1"><Zap size={14} className="text-red-500" /> Arus Listrik (I)</label>
                          <span className="text-sm font-bold text-primary">{params.current} A</span>
                        </div>
                        <input type="range" min="0.1" max="10" step="0.1" value={params.current}
                          onChange={(e) => handleParamChange("current", parseFloat(e.target.value))}
                          className="w-full accent-primary" />
                      </div>

                      {/* Time */}
                      <div className="space-y-2">
                        <div className="flex justify-between">
                          <label className="text-sm font-medium text-slate-700 flex items-center gap-1"><Timer size={14} className="text-blue-500" /> Waktu (t)</label>
                          <span className="text-sm font-bold text-primary">{params.timeSeconds} s</span>
                        </div>
                        <input type="range" min="10" max="3600" step="10" value={params.timeSeconds}
                          onChange={(e) => handleParamChange("timeSeconds", parseInt(e.target.value))}
                          className="w-full accent-primary" />
                      </div>

                      {/* Concentration */}
                      <div className="space-y-2">
                        <div className="flex justify-between">
                          <label className="text-sm font-medium text-slate-700 flex items-center gap-1"><Droplets size={14} className="text-teal-500" /> Konsentrasi Elektrolit</label>
                          <span className={`text-sm font-bold ${unsafeConc ? "text-orange-500" : "text-primary"}`}>{params.concentration}%</span>
                        </div>
                        <input type="range" min="10" max="100" step="5" value={params.concentration}
                          onChange={(e) => handleParamChange("concentration", parseInt(e.target.value))}
                          className="w-full accent-primary" />
                        {unsafeConc && (
                          <p className="text-xs text-orange-500 flex items-center gap-1"><AlertTriangle size={11} /> Konsentrasi di luar batas optimal.</p>
                        )}
                      </div>

                      <Button
                        className="w-full mt-2"
                        variant="gradient"
                        size="lg"
                        onClick={handleSimulate}
                        disabled={isSimulating || isPending}
                      >
                        {isSimulating || isPending ? (
                          <span className="flex items-center gap-2">
                            <span className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></span>
                            Memproses...
                          </span>
                        ) : (
                          <span className="flex items-center gap-2"><Play size={18} fill="currentColor" /> Mulai Simulasi</span>
                        )}
                      </Button>
                    </CardContent>
                  </Card>
                </div>

                {/* Visualization */}
                <div className="lg:col-span-8 space-y-6">
                  <Card className="glass-panel overflow-hidden border-slate-200">
                    <div className="h-80 bg-slate-900 relative flex items-center justify-center p-8">
                      <div className="absolute inset-0 opacity-10" style={{ backgroundImage: "linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)", backgroundSize: "20px 20px" }}></div>

                      <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-slate-800 border-2 border-slate-700 rounded-lg p-3 px-6 text-center shadow-lg z-10">
                        <div className="text-xs text-slate-400 font-mono mb-1">DC POWER SUPPLY</div>
                        <div className="text-xl font-bold font-mono text-green-400 drop-shadow-[0_0_8px_rgba(74,222,128,0.5)]">{params.voltage.toFixed(1)}V | {params.current.toFixed(1)}A</div>
                      </div>

                      <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 400 320" preserveAspectRatio="none">
                        <path d="M 200 80 Q 100 80 100 120 L 100 180" fill="none" stroke="#ef4444" strokeWidth="3" />
                        <path d="M 200 80 Q 300 80 300 120 L 300 180" fill="none" stroke="#3b82f6" strokeWidth="3" />
                      </svg>

                      <div className="relative w-full max-w-md h-48 border-4 border-t-0 border-white/20 rounded-b-3xl mt-20 overflow-hidden">
                        <motion.div
                          className="absolute bottom-0 w-full bg-blue-500/30 backdrop-blur-sm"
                          animate={{ height: isSimulating ? "95%" : "90%" }}
                          transition={{ duration: 2 }}
                        >
                          <div className="absolute top-0 left-0 w-full h-2 bg-white/20 blur-[1px]"></div>
                        </motion.div>

                        <div className="absolute left-[20%] top-0 w-12 h-[80%] rounded-b-sm shadow-lg flex flex-col items-center border-t-0 border-x border-b border-black/20"
                          style={{ backgroundColor: activeMetal.color }}>
                          <div className="mt-[-20px] bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded-sm shadow-md">+ Anoda</div>
                          <div className="mt-auto mb-2 text-white/80 font-bold text-xs mix-blend-difference">{activeMetal.name.split(" ")[0]}</div>
                        </div>

                        <div className="absolute right-[20%] top-0 w-12 h-[80%] bg-slate-400 rounded-b-md shadow-lg flex flex-col items-center border-t-0 border-x border-b border-black/20 overflow-hidden">
                          <div className="mt-[-20px] bg-blue-500 text-white text-xs font-bold px-2 py-0.5 rounded-sm shadow-md z-10">- Katoda</div>
                          <motion.div
                            className="absolute bottom-0 w-full"
                            style={{ backgroundColor: activeMetal.color }}
                            initial={{ height: 0 }}
                            animate={{ height: result ? `${Math.min(100, result.thicknessMicrons * 5)}%` : isSimulating ? "10%" : 0 }}
                            transition={{ duration: isSimulating ? 2 : 0.5 }}
                          />
                        </div>

                        {renderIons()}
                      </div>
                    </div>
                  </Card>

                  {/* Results */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <Card className="glass-panel border-slate-200">
                      <CardHeader className="pb-2">
                        <CardTitle className="text-lg text-slate-800">Hasil Perhitungan</CardTitle>
                      </CardHeader>
                      <CardContent>
                        {result ? (
                          <div className="space-y-4">
                            <div className="flex justify-between items-center p-3 bg-slate-50 rounded-lg border border-slate-100">
                              <span className="text-sm text-slate-600">Massa Endapan (m)</span>
                              <span className="font-bold text-primary flex items-center gap-1"><Scale size={16} /> {result.massDeposited.toFixed(4)} g</span>
                            </div>
                            <div className="flex justify-between items-center p-3 bg-slate-50 rounded-lg border border-slate-100">
                              <span className="text-sm text-slate-600">Estimasi Ketebalan</span>
                              <span className="font-bold text-accent">{result.thicknessMicrons.toFixed(2)} µm</span>
                            </div>
                            <div className="flex justify-between items-center p-3 bg-slate-50 rounded-lg border border-slate-100">
                              <span className="text-sm text-slate-600">Energi Digunakan</span>
                              <span className="font-bold text-secondary">{(result.energyUsedJoules / 1000).toFixed(2)} kJ</span>
                            </div>
                          </div>
                        ) : (
                          <div className="h-40 flex flex-col items-center justify-center text-slate-400 bg-slate-50/50 rounded-xl border border-dashed border-slate-200">
                            <Scale size={32} className="mb-2 opacity-50" />
                            <p className="text-sm">Jalankan simulasi untuk melihat hasil</p>
                          </div>
                        )}
                      </CardContent>
                    </Card>

                    <Card className="glass-panel border-slate-200">
                      <CardHeader className="pb-2">
                        <CardTitle className="text-lg text-slate-800">Analisis & Peringatan</CardTitle>
                      </CardHeader>
                      <CardContent>
                        {result ? (
                          <div className="space-y-4">
                            <div className="p-4 bg-green-50 text-green-800 rounded-xl border border-green-200 flex items-start gap-3">
                              <div className="bg-green-100 p-1.5 rounded-full shrink-0">
                                <Zap size={16} className="text-green-600" />
                              </div>
                              <div>
                                <p className="font-semibold text-sm">Efisiensi Arus: {result.efficiency}%</p>
                                <p className="text-xs mt-1 opacity-80">Proses pelapisan berjalan optimal.</p>
                              </div>
                            </div>
                            {result.warnings && result.warnings.length > 0 && (
                              <div className="space-y-2">
                                {result.warnings.map((warning, idx) => (
                                  <div key={idx} className="p-3 bg-amber-50 text-amber-800 rounded-xl border border-amber-200 flex items-start gap-3">
                                    <AlertTriangle size={16} className="text-amber-600 shrink-0 mt-0.5" />
                                    <p className="text-sm">{warning}</p>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="h-40 flex flex-col items-center justify-center text-slate-400 bg-slate-50/50 rounded-xl border border-dashed border-slate-200">
                            <Activity size={32} className="mb-2 opacity-50" />
                            <p className="text-sm">Analisis akan muncul di sini</p>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </div>
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div key="uv" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              <div className="max-w-3xl mx-auto">
                <UVScanner />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
