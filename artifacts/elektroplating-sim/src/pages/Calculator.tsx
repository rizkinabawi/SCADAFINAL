import { useState, useMemo } from "react"
import { Calculator as CalcIcon, Scale, ArrowRight, Droplets, FlaskConical, Percent } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"

type Tab = "faraday" | "konsentrasi"

function FaradayCalculator() {
  const [inputs, setInputs] = useState({ M: 63.5, I: 2.0, t: 600, n: 2 })
  const F = 96485

  const result = useMemo(() => {
    const { M, I, t, n } = inputs
    if (!M || !I || !t || !n) return 0
    return (M * I * t) / (n * F)
  }, [inputs])

  const handleChange = (key: keyof typeof inputs, value: string) => {
    const num = parseFloat(value)
    setInputs(prev => ({ ...prev, [key]: isNaN(num) ? 0 : num }))
  }

  const METALS = [
    { name: "Tembaga (Cu)", M: 63.5, n: 2 },
    { name: "Emas (Au)", M: 196.97, n: 3 },
    { name: "Perak (Ag)", M: 107.87, n: 1 },
    { name: "Nikel (Ni)", M: 58.69, n: 2 },
    { name: "Seng (Zn)", M: 65.38, n: 2 },
  ]

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
      <Card className="border-0 shadow-xl shadow-slate-200/50">
        <CardHeader className="bg-slate-900 text-white rounded-t-2xl">
          <CardTitle className="text-xl">Parameter Input</CardTitle>
          <CardDescription className="text-slate-400">Masukkan nilai untuk menghitung massa endapan</CardDescription>
        </CardHeader>
        <CardContent className="p-6 space-y-5">
          <div className="space-y-1.5">
            <label className="text-sm font-semibold text-slate-700 flex justify-between">
              <span>Preset Logam</span>
            </label>
            <select
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-secondary/20 focus:border-secondary transition-all"
              onChange={(e) => {
                const metal = METALS[parseInt(e.target.value)]
                if (metal) setInputs(prev => ({ ...prev, M: metal.M, n: metal.n }))
              }}
              defaultValue=""
            >
              <option value="" disabled>-- Pilih logam untuk isi otomatis --</option>
              {METALS.map((m, i) => (
                <option key={i} value={i}>{m.name} — M={m.M}, n={m.n}</option>
              ))}
            </select>
          </div>

          {[
            { key: "M", label: "Massa Molar (M)", unit: "g/mol", placeholder: "63.5 (Cu)" },
            { key: "I", label: "Kuat Arus (I)", unit: "Ampere (A)", placeholder: "2.0" },
            { key: "t", label: "Waktu (t)", unit: "Sekon (s)", placeholder: "600" },
            { key: "n", label: "Jumlah Elektron (n)", unit: "Valensi ion", placeholder: "2 (Cu²⁺)" },
          ].map(({ key, label, unit, placeholder }) => (
            <div className="space-y-1.5" key={key}>
              <label className="text-sm font-semibold text-slate-700 flex justify-between">
                <span>{label}</span>
                <span className="text-slate-400 font-normal">{unit}</span>
              </label>
              <input
                type="number"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-lg font-mono focus:ring-2 focus:ring-secondary/20 focus:border-secondary transition-all"
                value={inputs[key as keyof typeof inputs] || ""}
                onChange={(e) => handleChange(key as keyof typeof inputs, e.target.value)}
                placeholder={placeholder}
              />
            </div>
          ))}

          <div className="p-4 bg-slate-100 rounded-xl border border-slate-200">
            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1 block">Konstanta Tetap</label>
            <div className="flex justify-between items-center">
              <span className="text-slate-700">Tetapan Faraday (F)</span>
              <span className="font-mono font-bold text-slate-900">96,485 C/mol</span>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="space-y-6 flex flex-col">
        <Card className="border-0 shadow-xl shadow-secondary/10 bg-gradient-to-br from-secondary to-blue-700 text-white flex-grow">
          <CardContent className="p-8 flex flex-col items-center justify-center h-full text-center relative overflow-hidden">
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
              <h4 className="font-semibold text-amber-900 mb-1">Referensi Data Logam</h4>
              <p className="text-sm text-amber-800/80 leading-relaxed">
                Cu: M=63.5, n=2 &nbsp;|&nbsp; Au: M=197.0, n=3<br />
                Ag: M=107.9, n=1 &nbsp;|&nbsp; Ni: M=58.7, n=2<br />
                Zn: M=65.4, n=2
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

function KonsentrasiCalculator() {
  const [mode, setMode] = useState<"molaritas" | "persen" | "konversi">("molaritas")

  const [mol, setMol] = useState({ massa: 10, Mm: 63.5, volume: 0.5 })
  const molaritas = useMemo(() => {
    if (!mol.Mm || !mol.volume) return 0
    return mol.massa / mol.Mm / mol.volume
  }, [mol])

  const [persen, setPersen] = useState({ massaZat: 20, massaLarutan: 200 })
  const persenMassa = useMemo(() => {
    if (!persen.massaLarutan) return 0
    return (persen.massaZat / persen.massaLarutan) * 100
  }, [persen])

  const [konv, setKonv] = useState({ persen: 37, densitas: 1.19, Mm: 36.46 })
  const molaritasDarPersen = useMemo(() => {
    return (konv.persen * konv.densitas * 10) / konv.Mm
  }, [konv])

  const MODES = [
    { key: "molaritas", label: "Molaritas", icon: <FlaskConical size={16} />, color: "bg-teal-600" },
    { key: "persen", label: "% Massa", icon: <Percent size={16} />, color: "bg-purple-600" },
    { key: "konversi", label: "% → Molaritas", icon: <Droplets size={16} />, color: "bg-orange-600" },
  ] as const

  return (
    <div className="space-y-6">
      {/* Mode selector */}
      <div className="grid grid-cols-3 gap-3">
        {MODES.map((m) => (
          <button
            key={m.key}
            onClick={() => setMode(m.key)}
            className={`flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-semibold transition-all border-2 ${
              mode === m.key
                ? `${m.color} text-white border-transparent shadow-lg`
                : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
            }`}
          >
            {m.icon} {m.label}
          </button>
        ))}
      </div>

      {/* Molaritas */}
      {mode === "molaritas" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="border-0 shadow-lg">
            <CardHeader className="bg-teal-700 text-white rounded-t-2xl pb-4">
              <CardTitle className="text-lg">Kalkulator Molaritas</CardTitle>
              <CardDescription className="text-teal-100 text-sm">
                Menghitung konsentrasi larutan dalam mol/L
              </CardDescription>
            </CardHeader>
            <CardContent className="p-6 space-y-5">
              <div className="p-3 bg-teal-50 rounded-xl border border-teal-200 text-center font-mono text-sm text-teal-800 font-semibold">
                M = (massa / Mm) / V
              </div>
              {[
                { key: "massa", label: "Massa Zat Terlarut", unit: "gram (g)", val: mol.massa },
                { key: "Mm", label: "Massa Molar Zat (Mm)", unit: "g/mol", val: mol.Mm },
                { key: "volume", label: "Volume Larutan (V)", unit: "Liter (L)", val: mol.volume },
              ].map(({ key, label, unit, val }) => (
                <div key={key} className="space-y-1.5">
                  <label className="text-sm font-semibold text-slate-700 flex justify-between">
                    <span>{label}</span>
                    <span className="text-slate-400 font-normal">{unit}</span>
                  </label>
                  <input
                    type="number"
                    step="any"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 font-mono focus:ring-2 focus:ring-teal-300 transition-all"
                    value={val}
                    onChange={(e) => setMol(prev => ({ ...prev, [key]: parseFloat(e.target.value) || 0 }))}
                  />
                </div>
              ))}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-500">
                <strong>Contoh:</strong> Larutkan 10 gram CuSO₄ (Mm=159.6) dalam 0.5 L air → M = 0.125 mol/L
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-xl bg-gradient-to-br from-teal-600 to-emerald-700 text-white">
            <CardContent className="p-8 flex flex-col items-center justify-center h-full text-center">
              <FlaskConical size={48} className="mb-4 opacity-80" />
              <p className="text-teal-100 mb-2 text-lg font-medium">Molaritas (M)</p>
              <div className="text-6xl font-black font-mono mb-2">{molaritas.toFixed(4)}</div>
              <p className="text-teal-200 text-xl">mol/L (M)</p>
              <div className="mt-8 pt-4 border-t border-white/20 w-full text-center">
                <p className="text-xs font-mono text-teal-100 bg-black/20 py-2 px-3 rounded-lg">
                  = ({mol.massa} / {mol.Mm}) / {mol.volume}
                </p>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3 w-full text-sm">
                <div className="bg-white/10 rounded-lg p-2">
                  <p className="text-teal-200 text-xs">Jumlah mol</p>
                  <p className="font-bold">{mol.Mm ? (mol.massa / mol.Mm).toFixed(4) : "-"} mol</p>
                </div>
                <div className="bg-white/10 rounded-lg p-2">
                  <p className="text-teal-200 text-xs">Konsentrasi</p>
                  <p className="font-bold">{molaritas.toFixed(3)} M</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* % Massa */}
      {mode === "persen" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="border-0 shadow-lg">
            <CardHeader className="bg-purple-700 text-white rounded-t-2xl pb-4">
              <CardTitle className="text-lg">Kalkulator % Massa</CardTitle>
              <CardDescription className="text-purple-100 text-sm">
                Persentase massa zat terlarut dalam larutan
              </CardDescription>
            </CardHeader>
            <CardContent className="p-6 space-y-5">
              <div className="p-3 bg-purple-50 rounded-xl border border-purple-200 text-center font-mono text-sm text-purple-800 font-semibold">
                % massa = (massa zat / massa larutan) × 100%
              </div>
              {[
                { key: "massaZat", label: "Massa Zat Terlarut", unit: "gram (g)", val: persen.massaZat },
                { key: "massaLarutan", label: "Massa Larutan Total", unit: "gram (g)", val: persen.massaLarutan },
              ].map(({ key, label, unit, val }) => (
                <div key={key} className="space-y-1.5">
                  <label className="text-sm font-semibold text-slate-700 flex justify-between">
                    <span>{label}</span>
                    <span className="text-slate-400 font-normal">{unit}</span>
                  </label>
                  <input
                    type="number"
                    step="any"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 font-mono focus:ring-2 focus:ring-purple-300 transition-all"
                    value={val}
                    onChange={(e) => setPersen(prev => ({ ...prev, [key]: parseFloat(e.target.value) || 0 }))}
                  />
                </div>
              ))}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-500">
                <strong>Catatan:</strong> Massa larutan = massa zat terlarut + massa pelarut (air). Contoh: 20g NaOH + 180g air = 200g larutan → 10%
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-xl bg-gradient-to-br from-purple-600 to-violet-800 text-white">
            <CardContent className="p-8 flex flex-col items-center justify-center h-full text-center">
              <Percent size={48} className="mb-4 opacity-80" />
              <p className="text-purple-100 mb-2 text-lg font-medium">Persentase Massa</p>
              <div className="text-6xl font-black font-mono mb-2">{persenMassa.toFixed(2)}</div>
              <p className="text-purple-200 text-xl">%</p>
              <div className="mt-8 pt-4 border-t border-white/20 w-full text-center">
                <p className="text-xs font-mono text-purple-100 bg-black/20 py-2 px-3 rounded-lg">
                  = ({persen.massaZat} / {persen.massaLarutan}) × 100
                </p>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3 w-full text-sm">
                <div className="bg-white/10 rounded-lg p-2">
                  <p className="text-purple-200 text-xs">Massa pelarut</p>
                  <p className="font-bold">{(persen.massaLarutan - persen.massaZat).toFixed(1)} g</p>
                </div>
                <div className="bg-white/10 rounded-lg p-2">
                  <p className="text-purple-200 text-xs">Fraksi massa</p>
                  <p className="font-bold">{persen.massaLarutan ? (persen.massaZat / persen.massaLarutan).toFixed(4) : "-"}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* % → Molaritas */}
      {mode === "konversi" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="border-0 shadow-lg">
            <CardHeader className="bg-orange-600 text-white rounded-t-2xl pb-4">
              <CardTitle className="text-lg">Konversi % ke Molaritas</CardTitle>
              <CardDescription className="text-orange-100 text-sm">
                Digunakan ketika diketahui % kadar dari label kemasan
              </CardDescription>
            </CardHeader>
            <CardContent className="p-6 space-y-5">
              <div className="p-3 bg-orange-50 rounded-xl border border-orange-200 text-center font-mono text-sm text-orange-800 font-semibold">
                M = (% × ρ × 10) / Mm
              </div>
              {[
                { key: "persen", label: "Kadar / % Massa", unit: "%", val: konv.persen, step: "1" },
                { key: "densitas", label: "Densitas Larutan (ρ)", unit: "g/mL", val: konv.densitas, step: "0.01" },
                { key: "Mm", label: "Massa Molar Zat (Mm)", unit: "g/mol", val: konv.Mm, step: "0.01" },
              ].map(({ key, label, unit, val, step }) => (
                <div key={key} className="space-y-1.5">
                  <label className="text-sm font-semibold text-slate-700 flex justify-between">
                    <span>{label}</span>
                    <span className="text-slate-400 font-normal">{unit}</span>
                  </label>
                  <input
                    type="number"
                    step={step}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 font-mono focus:ring-2 focus:ring-orange-300 transition-all"
                    value={val}
                    onChange={(e) => setKonv(prev => ({ ...prev, [key]: parseFloat(e.target.value) || 0 }))}
                  />
                </div>
              ))}
              <div className="p-3 bg-orange-50 rounded-xl border border-orange-100 text-xs text-slate-600 space-y-0.5">
                <p className="font-semibold text-slate-700 mb-1">Contoh Referensi Larutan Umum:</p>
                <p>HCl pekat: 37%, ρ=1.19 g/mL, Mm=36.46 → 12.1 M</p>
                <p>H₂SO₄ pekat: 98%, ρ=1.84 g/mL, Mm=98.08 → 18.4 M</p>
                <p>HNO₃ pekat: 65%, ρ=1.39 g/mL, Mm=63.01 → 14.3 M</p>
                <p>NaOH 10%: ρ≈1.11 g/mL, Mm=40 → 2.77 M</p>
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-xl bg-gradient-to-br from-orange-500 to-red-600 text-white">
            <CardContent className="p-8 flex flex-col items-center justify-center h-full text-center">
              <Droplets size={48} className="mb-4 opacity-80" />
              <p className="text-orange-100 mb-2 text-lg font-medium">Molaritas dari % kadar</p>
              <div className="text-6xl font-black font-mono mb-2">{molaritasDarPersen.toFixed(3)}</div>
              <p className="text-orange-200 text-xl">mol/L (M)</p>
              <div className="mt-8 pt-4 border-t border-white/20 w-full text-center">
                <p className="text-xs font-mono text-orange-100 bg-black/20 py-2 px-3 rounded-lg">
                  = ({konv.persen} × {konv.densitas} × 10) / {konv.Mm}
                </p>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3 w-full text-sm">
                <div className="bg-white/10 rounded-lg p-2">
                  <p className="text-orange-200 text-xs">Normalitas (est.)</p>
                  <p className="font-bold">{(molaritasDarPersen).toFixed(2)} N</p>
                </div>
                <div className="bg-white/10 rounded-lg p-2">
                  <p className="text-orange-200 text-xs">g/L larutan</p>
                  <p className="font-bold">{(konv.persen * konv.densitas * 10).toFixed(1)} g/L</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}

export default function Calculator() {
  const [tab, setTab] = useState<Tab>("faraday")

  return (
    <div className="min-h-screen bg-slate-50 py-12">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-10">
          <div className="inline-flex justify-center items-center w-16 h-16 rounded-full bg-secondary/10 text-secondary mb-4">
            <CalcIcon size={32} />
          </div>
          <h1 className="text-3xl md:text-4xl font-display font-bold text-slate-900 mb-4">Kalkulator Elektroplating</h1>
          <p className="text-slate-600 max-w-2xl mx-auto">
            Hitung massa endapan dengan Hukum Faraday, atau hitung konsentrasi larutan elektrolit.
          </p>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-8 p-1.5 bg-slate-200 rounded-2xl w-fit mx-auto">
          <button
            onClick={() => setTab("faraday")}
            className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-semibold transition-all ${
              tab === "faraday" ? "bg-white text-slate-900 shadow-md" : "text-slate-500 hover:text-slate-700"
            }`}
          >
            <Scale size={16} /> Hukum Faraday
          </button>
          <button
            onClick={() => setTab("konsentrasi")}
            className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-semibold transition-all ${
              tab === "konsentrasi" ? "bg-white text-slate-900 shadow-md" : "text-slate-500 hover:text-slate-700"
            }`}
          >
            <Droplets size={16} /> Konsentrasi Larutan
          </button>
        </div>

        {tab === "faraday" ? <FaradayCalculator /> : <KonsentrasiCalculator />}
      </div>
    </div>
  )
}
