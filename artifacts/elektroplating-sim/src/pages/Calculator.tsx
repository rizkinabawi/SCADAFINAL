import { useState, useMemo } from "react"
import { Calculator as CalcIcon, Scale, ArrowRight } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"

export default function Calculator() {
  const [inputs, setInputs] = useState({
    M: 63.5,    // Molar mass default (Copper)
    I: 2.0,     // Current (A)
    t: 600,     // Time (s)
    n: 2,       // Valency
  })

  const F = 96485 // Faraday constant

  // Real-time calculation
  const result = useMemo(() => {
    const { M, I, t, n } = inputs
    if (!M || !I || !t || !n) return 0
    return (M * I * t) / (n * F)
  }, [inputs])

  const handleInputChange = (key: keyof typeof inputs, value: string) => {
    const num = parseFloat(value)
    setInputs(prev => ({ ...prev, [key]: isNaN(num) ? 0 : num }))
  }

  return (
    <div className="min-h-screen bg-slate-50 py-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-10">
          <div className="inline-flex justify-center items-center w-16 h-16 rounded-full bg-secondary/10 text-secondary mb-4">
            <CalcIcon size={32} />
          </div>
          <h1 className="text-3xl md:text-4xl font-display font-bold text-slate-900 mb-4">Kalkulator Hukum Faraday</h1>
          <p className="text-slate-600 max-w-2xl mx-auto">
            Hitung massa zat yang mengendap pada elektroda selama proses elektrolisis secara real-time.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Input Panel */}
          <Card className="border-0 shadow-xl shadow-slate-200/50">
            <CardHeader className="bg-slate-900 text-white rounded-t-2xl">
              <CardTitle className="text-xl">Parameter Input</CardTitle>
              <CardDescription className="text-slate-400">Masukkan nilai untuk menghitung</CardDescription>
            </CardHeader>
            <CardContent className="p-6 space-y-6">
              
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700 flex justify-between">
                  <span>Massa Molar (M)</span>
                  <span className="text-slate-400 font-normal">g/mol</span>
                </label>
                <input 
                  type="number" 
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-lg font-mono focus:ring-2 focus:ring-secondary/20 focus:border-secondary transition-all"
                  value={inputs.M || ''}
                  onChange={(e) => handleInputChange('M', e.target.value)}
                  placeholder="Contoh: 63.5 (Cu)"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700 flex justify-between">
                  <span>Kuat Arus (I)</span>
                  <span className="text-slate-400 font-normal">Ampere (A)</span>
                </label>
                <input 
                  type="number" 
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-lg font-mono focus:ring-2 focus:ring-secondary/20 focus:border-secondary transition-all"
                  value={inputs.I || ''}
                  onChange={(e) => handleInputChange('I', e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700 flex justify-between">
                  <span>Waktu (t)</span>
                  <span className="text-slate-400 font-normal">Sekon (s)</span>
                </label>
                <input 
                  type="number" 
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-lg font-mono focus:ring-2 focus:ring-secondary/20 focus:border-secondary transition-all"
                  value={inputs.t || ''}
                  onChange={(e) => handleInputChange('t', e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700 flex justify-between">
                  <span>Jumlah Elektron (n)</span>
                  <span className="text-slate-400 font-normal">Valensi ion</span>
                </label>
                <input 
                  type="number" 
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-lg font-mono focus:ring-2 focus:ring-secondary/20 focus:border-secondary transition-all"
                  value={inputs.n || ''}
                  onChange={(e) => handleInputChange('n', e.target.value)}
                  placeholder="Contoh: 2 (untuk Cu²⁺)"
                />
              </div>

              <div className="p-4 bg-slate-100 rounded-xl border border-slate-200">
                <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1 block">Konstanta Tetap</label>
                <div className="flex justify-between items-center">
                  <span className="text-slate-700">Tetapan Faraday (F)</span>
                  <span className="font-mono font-bold text-slate-900">96,485 C/mol</span>
                </div>
              </div>

            </CardContent>
          </Card>

          {/* Result Panel */}
          <div className="space-y-6 flex flex-col">
            <Card className="border-0 shadow-xl shadow-secondary/10 bg-gradient-to-br from-secondary to-blue-700 text-white flex-grow">
              <CardContent className="p-8 flex flex-col items-center justify-center h-full text-center relative overflow-hidden">
                {/* Background decorative circle */}
                <div className="absolute -right-10 -top-10 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
                <div className="absolute -left-10 -bottom-10 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
                
                <Scale size={48} className="mb-6 opacity-80" />
                <h3 className="text-xl font-medium text-blue-100 mb-2">Massa Endapan (m)</h3>
                
                <div className="text-5xl md:text-6xl font-bold font-mono tracking-tight mb-2 drop-shadow-lg">
                  {result.toFixed(4)}
                  <span className="text-2xl ml-2 text-blue-200 font-sans">gram</span>
                </div>
                
                <div className="mt-8 pt-6 border-t border-white/20 w-full">
                  <p className="font-mono text-sm text-blue-100 bg-black/20 py-2 px-4 rounded-lg inline-block">
                    m = ({inputs.M} × {inputs.I} × {inputs.t}) / ({inputs.n} × 96485)
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card className="border border-amber-200 bg-amber-50">
              <CardContent className="p-5 flex items-start gap-4">
                <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center shrink-0">
                  <ArrowRight className="text-amber-600 rotate-45" size={20} />
                </div>
                <div>
                  <h4 className="font-semibold text-amber-900 mb-1">Molaritas Logam Umum</h4>
                  <p className="text-sm text-amber-800/80 leading-relaxed">
                    Tembaga (Cu): 63.5 g/mol, n=2<br/>
                    Emas (Au): 197.0 g/mol, n=3<br/>
                    Perak (Ag): 107.9 g/mol, n=1<br/>
                    Nikel (Ni): 58.7 g/mol, n=2
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}
