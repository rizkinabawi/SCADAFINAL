import { Link } from "wouter"
import { motion } from "framer-motion"
import { ArrowRight, BookOpen, Activity, Calculator, ShieldCheck } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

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
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"
          >
            {/* Feature 1 */}
            <motion.div variants={itemVariants}>
              <Card className="h-full hover:-translate-y-2 transition-transform duration-300 border-t-4 border-t-primary shadow-lg hover:shadow-xl">
                <CardHeader>
                  <div className="bg-primary/10 w-14 h-14 rounded-2xl flex items-center justify-center mb-4 text-primary">
                    <BookOpen size={28} />
                  </div>
                  <CardTitle className="text-xl text-slate-800">Materi Teori</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription className="text-sm">
                    Pelajari konsep dasar penyepuhan logam, reaksi di anoda & katoda, dan prinsip arus listrik.
                  </CardDescription>
                </CardContent>
              </Card>
            </motion.div>

            {/* Feature 2 */}
            <motion.div variants={itemVariants}>
              <Card className="h-full hover:-translate-y-2 transition-transform duration-300 border-t-4 border-t-accent shadow-lg hover:shadow-xl">
                <CardHeader>
                  <div className="bg-accent/10 w-14 h-14 rounded-2xl flex items-center justify-center mb-4 text-accent">
                    <Activity size={28} />
                  </div>
                  <CardTitle className="text-xl text-slate-800">Live Simulasi</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription className="text-sm">
                    Atur tegangan, arus, waktu, dan jenis logam dalam sel elektrolisis virtual dan lihat hasilnya.
                  </CardDescription>
                </CardContent>
              </Card>
            </motion.div>

            {/* Feature 3 */}
            <motion.div variants={itemVariants}>
              <Card className="h-full hover:-translate-y-2 transition-transform duration-300 border-t-4 border-t-secondary shadow-lg hover:shadow-xl">
                <CardHeader>
                  <div className="bg-secondary/10 w-14 h-14 rounded-2xl flex items-center justify-center mb-4 text-secondary">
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
            </motion.div>

            {/* Feature 4 */}
            <motion.div variants={itemVariants}>
              <Card className="h-full hover:-translate-y-2 transition-transform duration-300 border-t-4 border-t-purple-500 shadow-lg hover:shadow-xl">
                <CardHeader>
                  <div className="bg-purple-100 w-14 h-14 rounded-2xl flex items-center justify-center mb-4 text-purple-600">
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
