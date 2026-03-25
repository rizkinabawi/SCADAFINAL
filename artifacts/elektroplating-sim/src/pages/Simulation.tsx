import { useState, useEffect } from "react"
import { motion } from "framer-motion"
import { useCalculateElectroplating } from "@workspace/api-client-react"
import type { SimulationInput, SimulationInputMetalType } from "@workspace/api-client-react/src/generated/api.schemas"
import { Play, Settings2, AlertTriangle, Zap, Droplets, Scale, Timer, Activity } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

// Molar masses and valencies for UI reference (though backend does the real math)
const METAL_PROPERTIES = {
  gold: { color: "#fbbf24", name: "Emas (Au)", ion: "Au³⁺", n: 3 },
  silver: { color: "#94a3b8", name: "Perak (Ag)", ion: "Ag⁺", n: 1 },
  copper: { color: "#d97706", name: "Tembaga (Cu)", ion: "Cu²⁺", n: 2 },
  nickel: { color: "#a8a29e", name: "Nikel (Ni)", ion: "Ni²⁺", n: 2 },
  zinc: { color: "#7dd3fc", name: "Seng (Zn)", ion: "Zn²⁺", n: 2 },
}

export default function Simulation() {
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
    // Artificial delay for animation effect
    setTimeout(() => {
      calculate({ data: params })
      setIsSimulating(false)
    }, 2000)
  }

  const handleParamChange = (key: keyof SimulationInput, value: number | string) => {
    setParams(prev => ({ ...prev, [key]: value }))
  }

  const activeMetal = METAL_PROPERTIES[params.metalType as keyof typeof METAL_PROPERTIES]

  // Render ions for animation
  const renderIons = () => {
    if (!isSimulating) return null;
    const ions = [];
    for (let i = 0; i < 8; i++) {
      ions.push(
        <motion.div
          key={i}
          className="absolute w-6 h-6 rounded-full flex items-center justify-center text-[8px] font-bold text-white shadow-sm"
          style={{ backgroundColor: activeMetal.color, left: '25%', top: `${30 + (i * 8)}%` }}
          initial={{ x: 0, opacity: 0 }}
          animate={{ x: 180, opacity: [0, 1, 1, 0] }}
          transition={{ 
            duration: 1.5, 
            repeat: Infinity, 
            delay: i * 0.2,
            ease: "linear"
          }}
        >
          {activeMetal.ion}
        </motion.div>
      )
    }
    return ions;
  }

  return (
    <div className="min-h-screen bg-slate-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-display font-bold text-slate-900">Simulasi Elektroplating</h1>
          <p className="text-slate-600 mt-2">Atur parameter dan amati proses pelapisan logam secara virtual.</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Controls Panel */}
          <div className="lg:col-span-4 space-y-6">
            <Card className="glass-panel border-slate-200">
              <CardHeader className="pb-4">
                <CardTitle className="text-lg flex items-center gap-2 text-slate-800">
                  <Settings2 size={20} className="text-primary" /> Parameter
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                
                {/* Metal Type */}
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700 block">Jenis Logam (Anoda)</label>
                  <select 
                    className="w-full bg-white border border-slate-300 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
                    value={params.metalType}
                    onChange={(e) => handleParamChange('metalType', e.target.value)}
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
                    <label className="text-sm font-medium text-slate-700 flex items-center gap-1"><Zap size={14} className="text-yellow-500"/> Tegangan</label>
                    <span className="text-sm font-bold text-primary">{params.voltage} V</span>
                  </div>
                  <input 
                    type="range" min="1" max="24" step="0.5"
                    value={params.voltage}
                    onChange={(e) => handleParamChange('voltage', parseFloat(e.target.value))}
                  />
                </div>

                {/* Current */}
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <label className="text-sm font-medium text-slate-700 flex items-center gap-1"><Zap size={14} className="text-red-500"/> Arus Listrik (I)</label>
                    <span className="text-sm font-bold text-primary">{params.current} A</span>
                  </div>
                  <input 
                    type="range" min="0.1" max="10" step="0.1"
                    value={params.current}
                    onChange={(e) => handleParamChange('current', parseFloat(e.target.value))}
                  />
                </div>

                {/* Time */}
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <label className="text-sm font-medium text-slate-700 flex items-center gap-1"><Timer size={14} className="text-blue-500"/> Waktu (t)</label>
                    <span className="text-sm font-bold text-primary">{params.timeSeconds} s</span>
                  </div>
                  <input 
                    type="range" min="10" max="3600" step="10"
                    value={params.timeSeconds}
                    onChange={(e) => handleParamChange('timeSeconds', parseInt(e.target.value))}
                  />
                </div>

                {/* Concentration */}
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <label className="text-sm font-medium text-slate-700 flex items-center gap-1"><Droplets size={14} className="text-teal-500"/> Konsentrasi Elektrolit</label>
                    <span className="text-sm font-bold text-primary">{params.concentration}%</span>
                  </div>
                  <input 
                    type="range" min="10" max="100" step="5"
                    value={params.concentration}
                    onChange={(e) => handleParamChange('concentration', parseInt(e.target.value))}
                  />
                </div>

                <Button 
                  className="w-full mt-4" 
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

          {/* Visualization & Results */}
          <div className="lg:col-span-8 space-y-6">
            
            {/* Simulation Canvas */}
            <Card className="glass-panel overflow-hidden border-slate-200">
              <div className="h-80 bg-slate-900 relative flex items-center justify-center p-8">
                {/* Background Grid */}
                <div className="absolute inset-0 opacity-10" style={{ backgroundImage: 'linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)', backgroundSize: '20px 20px' }}></div>
                
                {/* Power Supply Box */}
                <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-slate-800 border-2 border-slate-700 rounded-lg p-3 px-6 text-center shadow-lg z-10">
                  <div className="text-xs text-slate-400 font-mono mb-1">DC POWER SUPPLY</div>
                  <div className="text-xl font-bold font-mono text-green-400 drop-shadow-[0_0_8px_rgba(74,222,128,0.5)]">{params.voltage.toFixed(1)}V | {params.current.toFixed(1)}A</div>
                </div>

                {/* Wires */}
                <svg className="absolute inset-0 w-full h-full pointer-events-none">
                  {/* Wire to Anode (+) */}
                  <path d="M 50% 80 Q 25% 80 25% 120 L 25% 180" fill="none" stroke="#ef4444" strokeWidth="4" />
                  {/* Wire to Cathode (-) */}
                  <path d="M 50% 80 Q 75% 80 75% 120 L 75% 180" fill="none" stroke="#3b82f6" strokeWidth="4" />
                </svg>

                {/* The Beaker */}
                <div className="relative w-full max-w-md h-48 border-4 border-t-0 border-white/20 rounded-b-3xl mt-20 overflow-hidden">
                  {/* Liquid */}
                  <motion.div 
                    className="absolute bottom-0 w-full bg-blue-500/30 backdrop-blur-sm"
                    animate={{ height: isSimulating ? '95%' : '90%' }}
                    transition={{ duration: 2, yoyo: Infinity }}
                  >
                    {/* Surface waves */}
                    <div className="absolute top-0 left-0 w-full h-2 bg-white/20 blur-[1px]"></div>
                  </motion.div>

                  {/* Anode (Left) - The source metal */}
                  <div className="absolute left-[20%] top-0 w-12 h-[80%] rounded-b-sm shadow-lg flex flex-col items-center border-t-0 border-x border-b border-black/20"
                       style={{ backgroundColor: activeMetal.color }}>
                    <div className="mt-[-20px] bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded-sm shadow-md">+ Anoda</div>
                    <div className="mt-auto mb-2 text-white/80 font-bold text-xs mix-blend-difference">{activeMetal.name.split(' ')[0]}</div>
                  </div>

                  {/* Cathode (Right) - The target object */}
                  <div className="absolute right-[20%] top-0 w-12 h-[80%] bg-slate-400 rounded-b-md shadow-lg flex flex-col items-center border-t-0 border-x border-b border-black/20 overflow-hidden">
                    <div className="mt-[-20px] bg-blue-500 text-white text-xs font-bold px-2 py-0.5 rounded-sm shadow-md z-10">- Katoda</div>
                    
                    {/* Plating Effect Overlay */}
                    <motion.div 
                      className="absolute bottom-0 w-full"
                      style={{ backgroundColor: activeMetal.color }}
                      initial={{ height: 0 }}
                      animate={{ height: result ? `${Math.min(100, result.thicknessMicrons * 5)}%` : isSimulating ? '10%' : 0 }}
                      transition={{ duration: isSimulating ? 2 : 0.5 }}
                    />
                  </div>

                  {/* Moving Ions */}
                  {renderIons()}
                </div>
              </div>
            </Card>

            {/* Results Panel */}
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
                        <span className="font-bold text-primary flex items-center gap-1"><Scale size={16}/> {result.massDeposited.toFixed(4)} g</span>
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
                          <p className="text-xs mt-1 opacity-80">Proses pelapisan berjalan optimal berdasarkan konsentrasi elektrolit.</p>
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
      </div>
    </div>
  )
}
