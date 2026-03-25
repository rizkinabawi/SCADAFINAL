import { useState, useEffect, useRef } from "react"
import { Link } from "wouter"
import { motion, AnimatePresence } from "framer-motion"
import { ArrowRight, BookOpen, Activity, Calculator, ShieldCheck, Play, Pause, RotateCcw, ChevronRight, FlaskConical, ShieldAlert, Microscope } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

const MEKKI_STEPS = [
  {
    id: 1, jp: "脱脂", romaji: "Dasshi", en: "Degreasing",
    desc: "アルカリ液で油・脂を除去 / Remove oil and grease with alkaline solution",
    chemical: "NaOH 50–80 g/L", temp: "60–80°C", icon: "🧴", color: "#8b5cf6",
    animType: "bubbles",
  },
  {
    id: 2, jp: "電解脱脂", romaji: "Denkai Dasshi", en: "Electrolytic Degreasing",
    desc: "電流により油脂を電解除去 / Electrolytic removal of remaining oil",
    chemical: "NaOH + 電流 / DC current", temp: "50–70°C", icon: "⚡", color: "#6366f1",
    animType: "electric",
  },
  {
    id: 3, jp: "酸洗い", romaji: "Sansen", en: "Acid Pickling",
    desc: "酸で酸化膜を除去 / Remove oxide film with acid solution",
    chemical: "H₂SO₄ / HCl 5–15%", temp: "常温 / Room Temp", icon: "⚗️", color: "#ef4444",
    animType: "acid",
  },
  {
    id: 4, jp: "活性化", romaji: "Kasseika", en: "Activation",
    desc: "めっき密着性を向上させる表面活性化 / Surface activation for adhesion",
    chemical: "希酸 / Dilute acid", temp: "常温 / Room Temp", icon: "✨", color: "#f59e0b",
    animType: "glow",
  },
  {
    id: 5, jp: "色付け", romaji: "Irodzuke", en: "Plating / Coloring",
    desc: "電気めっきにより金属皮膜を析出 / Deposit metal film by electroplating",
    chemical: "めっき液 / Plating bath", temp: "40–65°C", icon: "🌈", color: "#10b981",
    animType: "color",
  },
  {
    id: 6, jp: "仕上げ", romaji: "Shiage", en: "Finishing",
    desc: "光沢仕上げ・表面保護処理 / Bright finishing and surface protection",
    chemical: "光沢剤 / Brightener", temp: "常温 / Room Temp", icon: "💎", color: "#0ea5e9",
    animType: "shine",
  },
  {
    id: 7, jp: "乾燥", romaji: "Kanso", en: "Drying",
    desc: "熱風乾燥で水分を除去 / Remove moisture with hot air drying",
    chemical: "熱風 / Hot air", temp: "60–80°C", icon: "🌡️", color: "#f97316",
    animType: "heat",
  },
]

function MekkiProcessSection() {
  const [activeStep, setActiveStep] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const step = MEKKI_STEPS[activeStep]

  useEffect(() => {
    if (isPlaying) {
      intervalRef.current = setInterval(() => {
        setActiveStep(prev => {
          if (prev >= MEKKI_STEPS.length - 1) { setIsPlaying(false); return prev }
          return prev + 1
        })
      }, 2500)
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current) }
  }, [isPlaying])

  return (
    <section className="py-20 bg-gradient-to-b from-slate-800 to-slate-900 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-500/30 text-indigo-300 text-sm font-medium mb-4">
            <FlaskConical size={14} /> めっき工程 — Mekki Process Flow
          </div>
          <h2 className="text-3xl font-bold text-white mb-3">めっき作業工程 (Mekki Process Steps)</h2>
          <p className="text-slate-400 max-w-2xl mx-auto text-sm">
            日本のめっき工場で使われる標準工程。各工程の薬品・温度・役割を学習しましょう。<br />
            Standard steps used in Japanese mekki (plating) factories. Learn chemical, temperature and role for each step.
          </p>
        </div>

        {/* Steps Row */}
        <div className="relative mb-8 overflow-x-auto pb-4">
          <div className="flex items-center min-w-max mx-auto px-4" style={{ width: "max-content" }}>
            {MEKKI_STEPS.map((s, idx) => (
              <div key={s.id} className="flex items-center">
                <button
                  onClick={() => { setIsPlaying(false); setActiveStep(idx) }}
                  className="flex flex-col items-center group focus:outline-none"
                >
                  <div
                    className="relative w-14 h-14 rounded-2xl flex items-center justify-center text-2xl transition-all duration-300 border-2"
                    style={{
                      backgroundColor: activeStep === idx ? s.color : activeStep > idx ? `${s.color}40` : "#1e293b",
                      borderColor: activeStep >= idx ? s.color : "#334155",
                      boxShadow: activeStep === idx ? `0 0 20px ${s.color}60` : "none",
                      transform: activeStep === idx ? "scale(1.15)" : "scale(1)",
                    }}
                  >
                    <span>{s.icon}</span>
                    {activeStep > idx && (
                      <div className="absolute -top-1 -right-1 w-5 h-5 bg-green-500 rounded-full flex items-center justify-center text-[10px] text-white font-bold">✓</div>
                    )}
                  </div>
                  <div className="mt-2 text-center w-20">
                    <p className={`text-[11px] font-bold leading-tight transition-colors ${activeStep === idx ? "text-white" : "text-slate-500"}`}>{s.jp}</p>
                    <p className={`text-[9px] leading-tight ${activeStep === idx ? "text-slate-300" : "text-slate-600"}`}>{s.romaji}</p>
                  </div>
                </button>
                {idx < MEKKI_STEPS.length - 1 && (
                  <div className="w-8 h-0.5 mx-1 mt-[-18px] transition-all duration-500"
                    style={{ backgroundColor: activeStep > idx ? MEKKI_STEPS[idx].color : "#334155" }}>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Detail Card */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeStep}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ duration: 0.3 }}
            className="rounded-2xl p-6 md:p-8 border mb-6"
            style={{ backgroundColor: `${step.color}15`, borderColor: `${step.color}40` }}
          >
            <div className="flex flex-col md:flex-row gap-6 items-start">
              <div className="w-20 h-20 rounded-2xl flex items-center justify-center text-4xl shrink-0 border-2"
                style={{ backgroundColor: `${step.color}30`, borderColor: step.color }}>
                {step.icon}
              </div>
              <div className="flex-1">
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <span className="text-xs font-bold px-2 py-0.5 rounded-full text-white" style={{ backgroundColor: step.color }}>
                    工程 {step.id} / {MEKKI_STEPS.length}
                  </span>
                </div>
                <h3 className="text-2xl font-bold text-white">{step.jp} <span className="text-lg font-normal text-slate-400">({step.romaji})</span></h3>
                <p className="text-sm text-slate-400 mb-3">{step.en}</p>
                <p className="text-slate-300 text-sm leading-relaxed mb-4">{step.desc}</p>
                <div className="flex flex-wrap gap-3">
                  <span className="text-xs px-3 py-1.5 rounded-full border font-medium" style={{ color: step.color, borderColor: `${step.color}50`, backgroundColor: `${step.color}15` }}>
                    🧪 {step.chemical}
                  </span>
                  <span className="text-xs px-3 py-1.5 rounded-full border font-medium" style={{ color: step.color, borderColor: `${step.color}50`, backgroundColor: `${step.color}15` }}>
                    🌡️ {step.temp}
                  </span>
                </div>
              </div>
              <div className="text-right shrink-0">
                <div className="text-4xl font-black" style={{ color: step.color }}>
                  {Math.round(((activeStep + 1) / MEKKI_STEPS.length) * 100)}%
                </div>
                <p className="text-xs text-slate-500">完了 / done</p>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Controls */}
        <div className="flex items-center justify-center gap-3">
          <button
            onClick={() => { setIsPlaying(false); setActiveStep(0) }}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-700 transition-all text-sm border border-slate-700"
          >
            <RotateCcw size={15} /> リセット
          </button>
          <button
            onClick={() => setActiveStep(p => Math.max(0, p - 1))}
            disabled={activeStep === 0}
            className="px-4 py-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-700 transition-all text-sm border border-slate-700 disabled:opacity-30"
          >
            ← 前へ
          </button>
          <button
            onClick={() => setIsPlaying(p => !p)}
            className="flex items-center gap-2 px-6 py-2.5 rounded-xl font-semibold text-white transition-all text-sm"
            style={{ backgroundColor: isPlaying ? "#ef4444" : "#6366f1", boxShadow: `0 4px 14px ${isPlaying ? "#ef444440" : "#6366f140"}` }}
          >
            {isPlaying ? <><Pause size={16} /> 停止</> : <><Play size={16} fill="white" /> {activeStep === MEKKI_STEPS.length - 1 ? "繰り返し" : "自動再生"}</>}
          </button>
          <button
            onClick={() => setActiveStep(p => Math.min(MEKKI_STEPS.length - 1, p + 1))}
            disabled={activeStep === MEKKI_STEPS.length - 1}
            className="flex items-center gap-1 px-4 py-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-700 transition-all text-sm border border-slate-700 disabled:opacity-30"
          >
            次へ <ChevronRight size={15} />
          </button>
        </div>
      </div>
    </section>
  )
}

const PROCESS_STEPS = [
  {
    id: 1,
    name: "Pembersihan Mekanik",
    nameEn: "Mechanical Cleaning",
    description: "Menghilangkan kotoran, karat, dan goresan kasar dari permukaan benda kerja menggunakan amplas atau sikat kawat.",
    icon: "🧹",
    color: "#f59e0b",
    bgColor: "#fef3c7",
    borderColor: "#f59e0b",
    details: ["Pengamplasan (grinding)", "Pemolesan (polishing)", "Sandblasting"],
  },
  {
    id: 2,
    name: "Degreasing",
    nameEn: "Chemical Degreasing",
    description: "Menghilangkan minyak, lemak, dan kontaminan organik dari permukaan menggunakan larutan alkali panas.",
    icon: "🧪",
    color: "#8b5cf6",
    bgColor: "#ede9fe",
    borderColor: "#8b5cf6",
    details: ["Larutan NaOH 50–80 g/L", "Suhu 60–80°C", "Waktu 5–15 menit"],
  },
  {
    id: 3,
    name: "Bilas Air Bersih",
    nameEn: "Water Rinse",
    description: "Membilas sisa larutan alkali agar tidak terbawa ke tahap berikutnya dan mencemari larutan lain.",
    icon: "💧",
    color: "#0ea5e9",
    bgColor: "#e0f2fe",
    borderColor: "#0ea5e9",
    details: ["Air deionisasi", "Bilas 2–3 kali", "Pemeriksaan pH netral"],
  },
  {
    id: 4,
    name: "Aktivasi (Pickling)",
    nameEn: "Acid Activation",
    description: "Menghilangkan lapisan oksida pasif pada permukaan logam menggunakan asam, sehingga permukaan aktif dan siap dilapisi.",
    icon: "⚗️",
    color: "#ef4444",
    bgColor: "#fee2e2",
    borderColor: "#ef4444",
    details: ["H₂SO₄ atau HCl encer", "Suhu ruangan", "Waktu 1–5 menit"],
  },
  {
    id: 5,
    name: "Bilas Air Bersih",
    nameEn: "Water Rinse",
    description: "Membilas sisa asam sebelum masuk ke bak elektroplating untuk mencegah kontaminasi larutan elektrolit.",
    icon: "💧",
    color: "#0ea5e9",
    bgColor: "#e0f2fe",
    borderColor: "#0ea5e9",
    details: ["Air deionisasi", "Bilas menyeluruh", "Cek kontaminasi asam"],
  },
  {
    id: 6,
    name: "Elektroplating",
    nameEn: "Electroplating Bath",
    description: "Benda kerja dicelup ke bak elektrolit dan dihubungkan sebagai katoda. Arus DC mengalir sehingga ion logam mengendap di permukaan benda.",
    icon: "⚡",
    color: "#10b981",
    bgColor: "#d1fae5",
    borderColor: "#10b981",
    details: ["Tegangan: 2–24 V DC", "Waktu sesuai ketebalan", "Monitoring arus & suhu"],
    isMain: true,
  },
  {
    id: 7,
    name: "Bilas Akhir",
    nameEn: "Final Rinse",
    description: "Membilas sisa larutan elektrolit dari permukaan lapisan baru untuk mencegah noda dan reaksi lanjutan.",
    icon: "💧",
    color: "#0ea5e9",
    bgColor: "#e0f2fe",
    borderColor: "#0ea5e9",
    details: ["Air panas & dingin", "Bilas counter-current", "Recovery larutan"],
  },
  {
    id: 8,
    name: "Pengeringan",
    nameEn: "Drying",
    description: "Mengeringkan benda kerja dengan cepat menggunakan udara panas atau oven untuk mencegah noda air pada lapisan.",
    icon: "🌡️",
    color: "#f97316",
    bgColor: "#ffedd5",
    borderColor: "#f97316",
    details: ["Oven 60–80°C", "Atau blower udara panas", "Waktu 10–30 menit"],
  },
  {
    id: 9,
    name: "Inspeksi & QC",
    nameEn: "Quality Control",
    description: "Memeriksa kualitas lapisan meliputi ketebalan, kerataan, kilap, daya rekat, dan ketahanan terhadap korosi.",
    icon: "🔬",
    color: "#6366f1",
    bgColor: "#e0e7ff",
    borderColor: "#6366f1",
    details: ["Uji ketebalan (µm)", "Uji adhesi", "Uji korosi (salt spray)"],
  },
]

function ProcessLane() {
  const [activeStep, setActiveStep] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const step = PROCESS_STEPS[activeStep]

  useEffect(() => {
    if (isPlaying) {
      intervalRef.current = setInterval(() => {
        setActiveStep(prev => {
          if (prev >= PROCESS_STEPS.length - 1) {
            setIsPlaying(false)
            return prev
          }
          return prev + 1
        })
      }, 2200)
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current) }
  }, [isPlaying])

  const handleReset = () => {
    setIsPlaying(false)
    setActiveStep(0)
  }

  return (
    <section className="py-20 bg-slate-900 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-white mb-3">Alur Proses Elektroplating</h2>
          <p className="text-slate-400 max-w-2xl mx-auto">Ikuti urutan langkah-langkah standar industri dalam proses pelapisan logam secara elektrolitik.</p>
        </div>

        {/* Step Lane */}
        <div className="relative mb-10 overflow-x-auto pb-4">
          <div className="flex items-center min-w-max mx-auto px-4" style={{ width: 'max-content' }}>
            {PROCESS_STEPS.map((s, idx) => (
              <div key={s.id} className="flex items-center">
                <button
                  onClick={() => { setIsPlaying(false); setActiveStep(idx) }}
                  className="flex flex-col items-center group focus:outline-none"
                >
                  <div
                    className="relative w-14 h-14 rounded-2xl flex items-center justify-center text-2xl transition-all duration-300 border-2"
                    style={{
                      backgroundColor: activeStep === idx ? s.color : activeStep > idx ? `${s.color}40` : '#1e293b',
                      borderColor: activeStep >= idx ? s.color : '#334155',
                      boxShadow: activeStep === idx ? `0 0 20px ${s.color}60` : 'none',
                      transform: activeStep === idx ? 'scale(1.15)' : 'scale(1)',
                    }}
                  >
                    <span>{s.icon}</span>
                    {activeStep > idx && (
                      <div className="absolute -top-1 -right-1 w-5 h-5 bg-green-500 rounded-full flex items-center justify-center text-[10px] text-white font-bold">✓</div>
                    )}
                  </div>
                  <div className="mt-2 text-center w-20">
                    <p className={`text-[10px] font-semibold leading-tight transition-colors ${activeStep === idx ? 'text-white' : 'text-slate-500'}`}>{s.name}</p>
                  </div>
                </button>
                {idx < PROCESS_STEPS.length - 1 && (
                  <div className="w-8 h-0.5 mx-1 mt-[-18px] transition-all duration-500"
                    style={{ backgroundColor: activeStep > idx ? PROCESS_STEPS[idx].color : '#334155' }}>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Detail Card */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeStep}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ duration: 0.3 }}
            className="rounded-2xl p-6 md:p-8 border mb-8"
            style={{ backgroundColor: `${step.color}15`, borderColor: `${step.color}40` }}
          >
            <div className="flex flex-col md:flex-row gap-6 items-start">
              <div className="w-20 h-20 rounded-2xl flex items-center justify-center text-4xl shrink-0 border-2"
                style={{ backgroundColor: step.bgColor, borderColor: step.borderColor }}>
                {step.icon}
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-1">
                  <span className="text-xs font-bold px-2 py-0.5 rounded-full text-white" style={{ backgroundColor: step.color }}>
                    Langkah {step.id} / {PROCESS_STEPS.length}
                  </span>
                  {step.isMain && (
                    <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-yellow-400 text-yellow-900">⭐ Proses Utama</span>
                  )}
                </div>
                <h3 className="text-xl font-bold text-white mb-1">{step.name}</h3>
                <p className="text-xs text-slate-400 mb-3">{step.nameEn}</p>
                <p className="text-slate-300 text-sm leading-relaxed mb-4">{step.description}</p>
                <div className="flex flex-wrap gap-2">
                  {step.details.map((d, i) => (
                    <span key={i} className="text-xs px-3 py-1 rounded-full font-medium border" style={{ color: step.color, borderColor: `${step.color}50`, backgroundColor: `${step.color}15` }}>
                      {d}
                    </span>
                  ))}
                </div>
              </div>
              {/* Progress */}
              <div className="text-right shrink-0">
                <div className="text-4xl font-black" style={{ color: step.color }}>
                  {Math.round(((activeStep + 1) / PROCESS_STEPS.length) * 100)}%
                </div>
                <p className="text-xs text-slate-500">selesai</p>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Controls */}
        <div className="flex items-center justify-center gap-3">
          <button
            onClick={handleReset}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-700 transition-all text-sm border border-slate-700"
          >
            <RotateCcw size={15} /> Reset
          </button>
          <button
            onClick={() => setActiveStep(p => Math.max(0, p - 1))}
            disabled={activeStep === 0}
            className="px-4 py-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-700 transition-all text-sm border border-slate-700 disabled:opacity-30"
          >
            ← Sebelumnya
          </button>
          <button
            onClick={() => setIsPlaying(p => !p)}
            className="flex items-center gap-2 px-6 py-2.5 rounded-xl font-semibold text-white transition-all text-sm"
            style={{ backgroundColor: isPlaying ? '#ef4444' : '#10b981', boxShadow: `0 4px 14px ${isPlaying ? '#ef444440' : '#10b98140'}` }}
          >
            {isPlaying ? <><Pause size={16} /> Pause</> : <><Play size={16} fill="white" /> {activeStep === PROCESS_STEPS.length - 1 ? 'Ulangi' : 'Auto Play'}</>}
          </button>
          <button
            onClick={() => setActiveStep(p => Math.min(PROCESS_STEPS.length - 1, p + 1))}
            disabled={activeStep === PROCESS_STEPS.length - 1}
            className="flex items-center gap-1 px-4 py-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-700 transition-all text-sm border border-slate-700 disabled:opacity-30"
          >
            Berikutnya <ChevronRight size={15} />
          </button>
        </div>
      </div>
    </section>
  )
}

export default function Home() {
  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.1 }
    }
  }

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 300, damping: 24 } }
  }

  return (
    <div className="flex flex-col min-h-screen">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-slate-900 text-white pt-24 pb-32">
        <div className="absolute inset-0 z-0">
          <img 
            src={`${import.meta.env.BASE_URL}images/hero-bg.png`} 
            alt="Scientific abstract background" 
            className="w-full h-full object-cover opacity-40 mix-blend-screen"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-transparent to-slate-900/90"></div>
        </div>
        
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <motion.div 
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className="text-center max-w-3xl mx-auto"
          >
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/20 border border-primary/30 text-accent mb-6 backdrop-blur-sm">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-accent opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-accent"></span>
              </span>
              <span className="text-sm font-medium tracking-wide">Interactive Learning V1.0</span>
            </div>
            
            <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight mb-6">
              Pelajari <span className="text-transparent bg-clip-text bg-gradient-to-r from-accent to-primary">Elektroplating</span> dengan Mudah
            </h1>
            
            <p className="text-lg md:text-xl text-slate-300 mb-10 leading-relaxed">
              Simulasi interaktif, visualisasi sel elektrolisis, dan perhitungan Hukum Faraday dalam satu platform edukasi yang menarik.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link href="/simulasi">
                <Button size="lg" variant="gradient" className="w-full sm:w-auto gap-2">
                  Mulai Simulasi <Activity size={20} />
                </Button>
              </Link>
              <Link href="/materi">
                <Button size="lg" variant="outline" className="w-full sm:w-auto gap-2 text-slate-800 bg-white/90 hover:bg-white hover:text-primary border-none">
                  Baca Materi <BookOpen size={20} />
                </Button>
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      <ProcessLane />
      <MekkiProcessSection />

      {/* Features Section */}
      <section className="py-24 bg-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-slate-900 mb-4">Eksplorasi Pembelajaran</h2>
            <p className="text-slate-600 max-w-2xl mx-auto">Pilih modul pembelajaran yang sesuai dengan kebutuhanmu. Mulai dari teori dasar hingga simulasi praktikum virtual.</p>
          </div>

          <motion.div 
            variants={containerVariants}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, margin: "-100px" }}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
          >
            {/* Feature 1 */}
            <motion.div variants={itemVariants}>
              <Link href="/simulasi">
                <Card className="h-full hover:-translate-y-2 transition-transform duration-300 border-t-4 border-t-primary shadow-lg hover:shadow-xl cursor-pointer">
                  <CardHeader>
                    <div className="bg-primary/10 w-14 h-14 rounded-2xl flex items-center justify-center mb-4 text-primary">
                      <Activity size={28} />
                    </div>
                    <CardTitle className="text-xl text-slate-800">Live Simulasi</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <CardDescription className="text-sm">
                      Atur tegangan, arus, waktu, dan jenis logam dalam sel elektrolisis virtual dan lihat hasilnya secara real-time.
                    </CardDescription>
                  </CardContent>
                </Card>
              </Link>
            </motion.div>

            {/* Feature 2 */}
            <motion.div variants={itemVariants}>
              <Link href="/kalkulator">
                <Card className="h-full hover:-translate-y-2 transition-transform duration-300 border-t-4 border-t-accent shadow-lg hover:shadow-xl cursor-pointer">
                  <CardHeader>
                    <div className="bg-accent/10 w-14 h-14 rounded-2xl flex items-center justify-center mb-4 text-accent">
                      <Calculator size={28} />
                    </div>
                    <CardTitle className="text-xl text-slate-800">Kalkulator Faraday</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <CardDescription className="text-sm">
                      Hitung massa endapan dan ketebalan lapisan menggunakan rumus Hukum Faraday secara instan.
                    </CardDescription>
                  </CardContent>
                </Card>
              </Link>
            </motion.div>

            {/* Feature 3 */}
            <motion.div variants={itemVariants}>
              <Link href="/kuis">
                <Card className="h-full hover:-translate-y-2 transition-transform duration-300 border-t-4 border-t-secondary shadow-lg hover:shadow-xl cursor-pointer">
                  <CardHeader>
                    <div className="bg-secondary/10 w-14 h-14 rounded-2xl flex items-center justify-center mb-4 text-secondary">
                      <ShieldCheck size={28} />
                    </div>
                    <CardTitle className="text-xl text-slate-800">Kuis Evaluasi</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <CardDescription className="text-sm">
                      Uji pemahamanmu tentang materi dan perhitungan elektroplating melalui kuis interaktif.
                    </CardDescription>
                  </CardContent>
                </Card>
              </Link>
            </motion.div>

            {/* Feature 4 — Mekki Test */}
            <motion.div variants={itemVariants}>
              <Link href="/mekki-test">
                <Card className="h-full hover:-translate-y-2 transition-transform duration-300 border-t-4 border-t-indigo-500 shadow-lg hover:shadow-xl cursor-pointer">
                  <CardHeader>
                    <div className="bg-indigo-100 w-14 h-14 rounded-2xl flex items-center justify-center mb-4 text-indigo-600">
                      <FlaskConical size={28} />
                    </div>
                    <CardTitle className="text-xl text-slate-800">めっきテスト <span className="text-sm font-normal text-slate-500">(Mekki Test)</span></CardTitle>
                  </CardHeader>
                  <CardContent>
                    <CardDescription className="text-sm">
                      10問の日本語めっき知識テスト。安全、化学、品質管理を含む。<br />
                      <span className="text-xs">10-question Japanese mekki knowledge test covering safety, chemistry & QC.</span>
                    </CardDescription>
                  </CardContent>
                </Card>
              </Link>
            </motion.div>

            {/* Feature 5 — Safety */}
            <motion.div variants={itemVariants}>
              <Link href="/safety">
                <Card className="h-full hover:-translate-y-2 transition-transform duration-300 border-t-4 border-t-red-500 shadow-lg hover:shadow-xl cursor-pointer">
                  <CardHeader>
                    <div className="bg-red-100 w-14 h-14 rounded-2xl flex items-center justify-center mb-4 text-red-600">
                      <ShieldAlert size={28} />
                    </div>
                    <CardTitle className="text-xl text-slate-800">安全・薬品マニュアル <span className="text-sm font-normal text-slate-500">(Safety)</span></CardTitle>
                  </CardHeader>
                  <CardContent>
                    <CardDescription className="text-sm">
                      薬品の安全取り扱い、応急処置、PPE一覧。<br />
                      <span className="text-xs">Chemical safety, first aid, PPE guide for mekki workplace.</span>
                    </CardDescription>
                  </CardContent>
                </Card>
              </Link>
            </motion.div>

            {/* Feature 6 — UV Scanner */}
            <motion.div variants={itemVariants}>
              <Link href="/simulasi">
                <Card className="h-full hover:-translate-y-2 transition-transform duration-300 border-t-4 border-t-purple-500 shadow-lg hover:shadow-xl cursor-pointer">
                  <CardHeader>
                    <div className="bg-purple-100 w-14 h-14 rounded-2xl flex items-center justify-center mb-4 text-purple-600">
                      <Microscope size={28} />
                    </div>
                    <CardTitle className="text-xl text-slate-800">UV 膜厚測定 <span className="text-sm font-normal text-slate-500">(Thickness)</span></CardTitle>
                  </CardHeader>
                  <CardContent>
                    <CardDescription className="text-sm">
                      蛍光X線法による皮膜厚さ測定シミュレーション。PASS/FAIL判定付き。<br />
                      <span className="text-xs">Simulated XRF film thickness measurement with pass/fail chart.</span>
                    </CardDescription>
                  </CardContent>
                </Card>
              </Link>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Educational Content Preview */}
      <section className="py-24 bg-white border-t border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row items-center gap-16">
            <div className="lg:w-1/2">
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-tr from-primary/20 to-accent/20 rounded-3xl blur-3xl -z-10"></div>
                <div className="glass-panel rounded-3xl p-8 relative z-10 border border-slate-200">
                  <h3 className="text-2xl font-bold text-slate-800 mb-6 border-b pb-4">Prinsip Kerja (Faraday)</h3>
                  <div className="space-y-4">
                    <div className="flex items-start gap-4">
                      <div className="bg-red-100 text-red-600 w-8 h-8 rounded-full flex items-center justify-center font-bold shrink-0">+</div>
                      <div>
                        <h4 className="font-semibold text-slate-800">Anoda (Oksidasi)</h4>
                        <p className="text-sm text-slate-600">Logam pelapis melepaskan elektron dan larut menjadi ion positif. <br/><span className="font-mono text-xs bg-slate-100 px-1 py-0.5 rounded">M(s) → Mⁿ⁺(aq) + ne⁻</span></p>
                      </div>
                    </div>
                    <div className="flex items-start gap-4">
                      <div className="bg-blue-100 text-blue-600 w-8 h-8 rounded-full flex items-center justify-center font-bold shrink-0">-</div>
                      <div>
                        <h4 className="font-semibold text-slate-800">Katoda (Reduksi)</h4>
                        <p className="text-sm text-slate-600">Benda kerja menerima ion positif yang kemudian mengendap menjadi lapisan logam. <br/><span className="font-mono text-xs bg-slate-100 px-1 py-0.5 rounded">Mⁿ⁺(aq) + ne⁻ → M(s)</span></p>
                      </div>
                    </div>
                  </div>
                  <div className="mt-8 p-4 bg-slate-50 rounded-xl border border-slate-100">
                    <p className="text-center font-serif text-xl font-medium text-slate-700">
                      m = <span className="text-primary">(M × I × t)</span> / <span className="text-secondary">(n × F)</span>
                    </p>
                  </div>
                </div>
              </div>
            </div>
            <div className="lg:w-1/2">
              <h2 className="text-3xl font-bold text-slate-900 mb-6">Bagaimana Elektroplating Bekerja?</h2>
              <p className="text-slate-600 mb-6 leading-relaxed">
                Elektroplating adalah proses pelapisan logam pada benda padat konduktif dengan bantuan arus listrik searah (DC). Proses ini digunakan untuk mencegah korosi, meningkatkan ketahanan aus, atau sekadar memperindah tampilan (dekoratif).
              </p>
              <ul className="space-y-3 mb-8">
                {[
                  "Pelapisan perhiasan dengan emas (Gold Plating)",
                  "Pelapisan baut dan mur dengan seng (Zinc Plating)",
                  "Pelapisan komponen mesin dengan nikel (Nickel Plating)"
                ].map((item, i) => (
                  <li key={i} className="flex items-center gap-3 text-slate-700">
                    <div className="w-1.5 h-1.5 rounded-full bg-primary shrink-0"></div>
                    {item}
                  </li>
                ))}
              </ul>
              <Link href="/materi">
                <Button className="gap-2 group">
                  Baca Selengkapnya <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
