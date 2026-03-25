import { useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Search, BookOpen, ChevronDown } from "lucide-react"
import { useLang } from "@/contexts/LanguageContext"

const CATEGORIES = [
  { id: "all", id_label: "Semua", ja_label: "すべて" },
  { id: "dasar", id_label: "Dasar", ja_label: "基礎" },
  { id: "kimia", id_label: "Kimia", ja_label: "化学" },
  { id: "elektrik", id_label: "Elektrik", ja_label: "電気" },
  { id: "proses", id_label: "Proses", ja_label: "プロセス" },
  { id: "kualitas", id_label: "Kualitas", ja_label: "品質" },
]

interface Term {
  id_term: string
  ja_term: string
  en_term: string
  romaji: string
  id_def: string
  ja_def: string
  category: string
  formula?: string
  example_id?: string
  example_ja?: string
}

const TERMS: Term[] = [
  // ─── Dasar ───────────────────────────────────────────────
  {
    id_term: "Elektroplating",
    ja_term: "電気めっき",
    en_term: "Electroplating",
    romaji: "Denki mekki",
    category: "dasar",
    id_def: "Proses melapisi suatu logam dengan logam lain menggunakan energi listrik melalui reaksi elektrolisis. Logam pelapis mengendap dari larutan elektrolit ke permukaan katoda.",
    ja_def: "電気分解を利用して、電解液中の金属イオンを陰極の表面に析出させ、薄い金属被膜を形成するプロセス。",
    example_id: "Pelapisan besi dengan nikel atau krom untuk mencegah korosi.",
    example_ja: "鉄にニッケルやクロムをめっきして腐食を防ぐ。",
  },
  {
    id_term: "Elektrolisis",
    ja_term: "電気分解",
    en_term: "Electrolysis",
    romaji: "Denki bunkai",
    category: "dasar",
    id_def: "Proses penguraian senyawa kimia menggunakan arus listrik searah (DC). Reaksi oksidasi terjadi di anoda, reaksi reduksi terjadi di katoda.",
    ja_def: "直流電流を通して化合物を分解する化学プロセス。陽極で酸化反応、陰極で還元反応が起こる。",
    example_id: "Elektrolisis larutan CuSO₄ menghasilkan endapan tembaga di katoda.",
    example_ja: "CuSO₄溶液の電気分解で陰極に銅が析出する。",
  },
  {
    id_term: "Sel Elektrolisis",
    ja_term: "電解槽",
    en_term: "Electrolytic Cell",
    romaji: "Denkaisō",
    category: "dasar",
    id_def: "Wadah berisi larutan elektrolit tempat berlangsungnya reaksi elektrolisis, terdiri dari anoda, katoda, dan elektrolit.",
    ja_def: "電極（陽極・陰極）と電解質溶液から構成される、電気分解が行われる容器。",
    example_id: "Bak elektroplating berisi larutan tembaga sulfat.",
    example_ja: "硫酸銅溶液を含む電気めっき槽。",
  },
  {
    id_term: "Anoda",
    ja_term: "陽極",
    en_term: "Anode",
    romaji: "Yōkyoku",
    category: "elektrik",
    id_def: "Elektroda bermuatan positif tempat reaksi oksidasi berlangsung. Dalam elektroplating, anoda biasanya terbuat dari logam yang akan dilapisi sehingga melarut secara bertahap.",
    ja_def: "酸化反応が起こる正極の電極。電気めっきでは通常、めっき金属と同じ素材で作られ、徐々に溶解する。",
    example_id: "Anoda tembaga melarut: Cu → Cu²⁺ + 2e⁻",
    example_ja: "銅陽極の溶解: Cu → Cu²⁺ + 2e⁻",
  },
  {
    id_term: "Katoda",
    ja_term: "陰極",
    en_term: "Cathode",
    romaji: "Inkyoku",
    category: "elektrik",
    id_def: "Elektroda bermuatan negatif tempat reaksi reduksi berlangsung. Dalam elektroplating, benda kerja yang akan dilapisi berfungsi sebagai katoda.",
    ja_def: "還元反応が起こる負極の電極。電気めっきでは、めっきされる被加工物が陰極として機能する。",
    example_id: "Ion tembaga mengendap di katoda: Cu²⁺ + 2e⁻ → Cu",
    example_ja: "陰極への銅の析出: Cu²⁺ + 2e⁻ → Cu",
  },
  // ─── Kimia ───────────────────────────────────────────────
  {
    id_term: "Elektrolit",
    ja_term: "電解質",
    en_term: "Electrolyte",
    romaji: "Denkaisitsu",
    category: "kimia",
    id_def: "Larutan atau zat yang mengandung ion-ion bebas sehingga dapat menghantarkan arus listrik. Elektrolit dalam elektroplating mengandung ion logam yang akan diendapkan.",
    ja_def: "自由イオンを含み電流を導くことができる溶液または物質。電気めっきでは析出する金属イオンを含む。",
    example_id: "CuSO₄ (tembaga sulfat) sebagai elektrolit untuk pelapisan tembaga.",
    example_ja: "銅めっき用電解質としてのCuSO₄（硫酸銅）。",
  },
  {
    id_term: "Molaritas",
    ja_term: "モル濃度",
    en_term: "Molarity",
    romaji: "Moru nōdo",
    category: "kimia",
    formula: "M = n / V",
    id_def: "Konsentrasi larutan yang menyatakan jumlah mol zat terlarut dalam setiap 1 liter larutan. Satuannya mol/L atau M.",
    ja_def: "1リットルの溶液中に溶けている溶質のモル数で表す濃度。単位はmol/L（モル毎リットル）。",
    example_id: "0,5 M CuSO₄ berarti 0,5 mol tembaga sulfat dalam 1 liter larutan.",
    example_ja: "0.5 M CuSO₄は、1リットルの溶液に0.5モルの硫酸銅が含まれることを意味する。",
  },
  {
    id_term: "% Massa",
    ja_term: "質量パーセント濃度",
    en_term: "Mass Percent",
    romaji: "Shitsuryō pāsento nōdo",
    category: "kimia",
    formula: "% = (m zat / m larutan) × 100%",
    id_def: "Persentase massa zat terlarut terhadap total massa larutan. Digunakan untuk menyatakan konsentrasi larutan pekat.",
    ja_def: "溶液の総質量に対する溶質の質量の割合をパーセントで表したもの。濃厚溶液の濃度を表すのに使う。",
    example_id: "HCl 37% berarti 37 gram HCl dalam 100 gram larutan HCl pekat.",
    example_ja: "37% HClは、100gのHCl濃厚溶液に37gのHClが含まれることを意味する。",
  },
  {
    id_term: "Densitas",
    ja_term: "密度",
    en_term: "Density",
    romaji: "Mitsudo",
    category: "kimia",
    formula: "ρ = m / V",
    id_def: "Massa per satuan volume suatu zat. Digunakan untuk mengkonversi antara volume dan massa larutan, terutama pada larutan pekat.",
    ja_def: "物質の単位体積当たりの質量。溶液の体積と質量の変換、特に濃厚溶液において使用される。",
    example_id: "Densitas HCl pekat ≈ 1,19 g/mL, artinya 1 mL beratnya 1,19 gram.",
    example_ja: "濃塩酸の密度 ≈ 1.19 g/mL、つまり1mLの重さは1.19グラム。",
  },
  {
    id_term: "Massa Molar",
    ja_term: "モル質量",
    en_term: "Molar Mass",
    romaji: "Moru shitsuryō",
    category: "kimia",
    formula: "Mm (g/mol)",
    id_def: "Massa dari 1 mol suatu zat dalam satuan gram per mol (g/mol). Sama dengan massa atom relatif (Ar) atau massa molekul relatif (Mr) dalam satuan g/mol.",
    ja_def: "1モルの物質の質量（g/mol）。相対原子質量または相対分子質量と数値的に等しい。",
    example_id: "Massa molar Cu = 63,5 g/mol, CuSO₄ = 159,6 g/mol.",
    example_ja: "Cuのモル質量 = 63.5 g/mol、CuSO₄ = 159.6 g/mol。",
  },
  // ─── Elektrik ─────────────────────────────────────────────
  {
    id_term: "Arus Listrik",
    ja_term: "電流",
    en_term: "Electric Current",
    romaji: "Denryū",
    category: "elektrik",
    formula: "I (Ampere, A)",
    id_def: "Laju aliran muatan listrik dalam suatu penghantar. Dalam elektroplating, arus listrik menentukan kecepatan pengendapan logam.",
    ja_def: "導体中を流れる電荷の速さ。電気めっきでは金属の析出速度を決定する。",
    example_id: "Arus 2 A digunakan untuk pelapisan tembaga pada PCB.",
    example_ja: "PCBへの銅めっきに2Aの電流を使用する。",
  },
  {
    id_term: "Voltase (Tegangan)",
    ja_term: "電圧",
    en_term: "Voltage",
    romaji: "Den'atsu",
    category: "elektrik",
    formula: "V (Volt, V)",
    id_def: "Beda potensial listrik antara dua titik dalam rangkaian. Voltase yang terlalu tinggi dapat menyebabkan endapan kasar dan terbakar.",
    ja_def: "回路中の2点間の電位差。電圧が高すぎると粗い析出物や焦げた皮膜の原因になる。",
    example_id: "Pelapisan nikel umumnya menggunakan voltase 4–8 V.",
    example_ja: "ニッケルめっきには一般的に4〜8Vの電圧を使用する。",
  },
  {
    id_term: "Kerapatan Arus",
    ja_term: "電流密度",
    en_term: "Current Density",
    romaji: "Denryū mitsudo",
    category: "elektrik",
    formula: "j = I / A (A/dm²)",
    id_def: "Arus listrik per satuan luas permukaan katoda. Parameter kritis yang mempengaruhi kualitas, kilap, dan ketebalan lapisan.",
    ja_def: "陰極の単位面積当たりの電流量。皮膜の品質・光沢・厚さに影響する重要なパラメータ。",
    example_id: "Kerapatan arus optimal untuk pelapisan krom: 15–30 A/dm².",
    example_ja: "クロムめっきの最適電流密度: 15〜30 A/dm²。",
  },
  {
    id_term: "Konstanta Faraday",
    ja_term: "ファラデー定数",
    en_term: "Faraday Constant",
    romaji: "Faradē teisū",
    category: "elektrik",
    formula: "F = 96.485 C/mol",
    id_def: "Muatan listrik yang dibutuhkan untuk mengendapkan 1 mol elektron dalam reaksi elektroda. Nilainya ≈ 96.485 Coulomb per mol.",
    ja_def: "電極反応で電子1モルを析出させるために必要な電荷量。値は約96,485 C/mol。",
    example_id: "Untuk mengendapkan 1 mol Cu (n=2), dibutuhkan 2 × 96485 = 192.970 C.",
    example_ja: "1モルのCu（n=2）を析出させるには、2 × 96485 = 192,970Cが必要。",
  },
  // ─── Proses ──────────────────────────────────────────────
  {
    id_term: "Degreasing",
    ja_term: "脱脂",
    en_term: "Degreasing",
    romaji: "Dasshi",
    category: "proses",
    id_def: "Proses menghilangkan minyak, lemak, dan kontaminan organik dari permukaan benda kerja menggunakan larutan alkali panas sebelum proses pelapisan.",
    ja_def: "めっきの前処理として、アルカリ性溶液を用いて被加工物の表面から油脂・有機物を除去するプロセス。",
    example_id: "Larutan NaOH 50 g/L pada suhu 70°C selama 10 menit.",
    example_ja: "70°Cで10分間、50 g/LのNaOH溶液を使用する。",
  },
  {
    id_term: "Pickling (Aktivasi)",
    ja_term: "酸洗い（活性化）",
    en_term: "Pickling / Acid Activation",
    romaji: "Sanararai / Kasseika",
    category: "proses",
    id_def: "Proses menghilangkan lapisan oksida pasif dari permukaan logam menggunakan larutan asam, sehingga permukaan aktif dan siap menerima lapisan baru.",
    ja_def: "酸性溶液を用いて金属表面の不動態酸化物層を除去し、新しい皮膜を受け入れられる活性面を作るプロセス。",
    example_id: "H₂SO₄ 10% digunakan untuk mengaktivasi permukaan baja.",
    example_ja: "鉄鋼表面の活性化に10% H₂SO₄を使用する。",
  },
  {
    id_term: "Hukum Faraday I",
    ja_term: "ファラデーの第一法則",
    en_term: "Faraday's First Law",
    romaji: "Faradē no daiichi hōsoku",
    category: "proses",
    formula: "m = (M × I × t) / (n × F)",
    id_def: "Massa zat yang mengendap pada elektroda berbanding lurus dengan jumlah muatan listrik yang mengalir. Semakin besar arus dan waktu, semakin banyak massa yang mengendap.",
    ja_def: "電極に析出する物質の質量は、流れた電気量に正比例する。電流と時間が大きいほど、より多くの質量が析出する。",
    example_id: "Massa Cu (g) = (63,5 × I × t) / (2 × 96485)",
    example_ja: "Cuの質量(g) = (63.5 × I × t) / (2 × 96485)",
  },
  {
    id_term: "Efisiensi Arus",
    ja_term: "電流効率",
    en_term: "Current Efficiency",
    romaji: "Denryū kōritsu",
    category: "proses",
    formula: "η = (m aktual / m teoritis) × 100%",
    id_def: "Perbandingan antara massa logam yang benar-benar mengendap dengan massa teoritis berdasarkan hukum Faraday. Tidak pernah 100% karena ada reaksi samping seperti evolusi hidrogen.",
    ja_def: "実際に析出した金属の質量とファラデー則による理論値の比率。副反応（水素発生など）があるため、100%にはならない。",
    example_id: "Efisiensi arus pelapisan nikel biasanya 90–98%.",
    example_ja: "ニッケルめっきの電流効率は通常90〜98%。",
  },
  {
    id_term: "Ketebalan Lapisan",
    ja_term: "めっき厚さ",
    en_term: "Plating Thickness",
    romaji: "Mekki atsusa",
    category: "proses",
    formula: "t = m / (ρ × A) (µm)",
    id_def: "Tebal lapisan logam yang mengendap pada permukaan katoda, biasanya diukur dalam mikrometer (µm). Dipengaruhi oleh kerapatan arus, waktu, dan efisiensi.",
    ja_def: "陰極表面に析出する金属被膜の厚さ。通常マイクロメートル（µm）で測定。電流密度・時間・効率に影響される。",
    example_id: "Lapisan nikel dekoratif: 5–10 µm. Lapisan industri: 25–75 µm.",
    example_ja: "装飾ニッケルめっき: 5〜10 µm。工業用: 25〜75 µm。",
  },
  // ─── Kualitas ─────────────────────────────────────────────
  {
    id_term: "Korosi",
    ja_term: "腐食",
    en_term: "Corrosion",
    romaji: "Fushoku",
    category: "kualitas",
    id_def: "Kerusakan logam akibat reaksi kimia atau elektrokimia dengan lingkungan. Elektroplating adalah salah satu metode perlindungan dari korosi.",
    ja_def: "化学的または電気化学的反応による金属の劣化。電気めっきは腐食防止方法の一つ。",
    example_id: "Karat pada besi adalah korosi akibat reaksi dengan air dan oksigen.",
    example_ja: "鉄の錆は水と酸素との反応による腐食。",
  },
  {
    id_term: "Adhesi Lapisan",
    ja_term: "皮膜密着性",
    en_term: "Coating Adhesion",
    romaji: "Himaku mitchakusei",
    category: "kualitas",
    id_def: "Kekuatan ikatan antara lapisan logam yang diendapkan dengan logam dasar (substrat). Adhesi yang buruk menyebabkan lapisan mengelupas.",
    ja_def: "析出金属被膜と基材（素地金属）の接合強さ。密着性が悪いと皮膜が剥離する。",
    example_id: "Adhesi buruk biasanya disebabkan oleh permukaan yang tidak bersih sebelum proses.",
    example_ja: "密着不良は通常、めっき前の表面が不潔であることが原因。",
  },
  {
    id_term: "Porositas",
    ja_term: "多孔性",
    en_term: "Porosity",
    romaji: "Takōsei",
    category: "kualitas",
    id_def: "Keberadaan lubang atau celah mikro pada lapisan elektroplating yang memungkinkan logam dasar terekspos ke lingkungan korosif.",
    ja_def: "電気めっき層に存在する微細な穴や隙間。これにより素地金属が腐食環境にさらされる可能性がある。",
    example_id: "Porositas tinggi mengurangi perlindungan korosi lapisan nikel.",
    example_ja: "多孔性が高いとニッケルめっきの防食効果が低下する。",
  },
  {
    id_term: "Kilap (Brightness)",
    ja_term: "光沢",
    en_term: "Brightness",
    romaji: "Kōtaku",
    category: "kualitas",
    id_def: "Tingkat reflektifitas dan kilap permukaan lapisan elektroplating. Dipengaruhi oleh kerapatan arus, suhu, konsentrasi, dan aditif brightener.",
    ja_def: "電気めっき被膜の反射率と光沢の度合い。電流密度・温度・濃度・光沢剤の添加量に影響される。",
    example_id: "Aditif sakarin digunakan sebagai brightener dalam pelapisan nikel.",
    example_ja: "ニッケルめっきの光沢剤にサッカリンが使用される。",
  },
  {
    id_term: "Substrat",
    ja_term: "基材",
    en_term: "Substrate",
    romaji: "Kizai",
    category: "kualitas",
    id_def: "Material dasar atau benda kerja yang akan dilapisi melalui proses elektroplating. Substrat berfungsi sebagai katoda selama proses berlangsung.",
    ja_def: "電気めっきで被覆される基材または被加工物。プロセス中に陰極として機能する。",
    example_id: "Besi, baja, tembaga, dan aluminium adalah substrat yang umum digunakan.",
    example_ja: "鉄・鋼・銅・アルミニウムは一般的な基材として使用される。",
  },
  {
    id_term: "pH Larutan",
    ja_term: "溶液のpH",
    en_term: "Solution pH",
    romaji: "Yōeki no pīeichi",
    category: "kimia",
    id_def: "Ukuran keasaman atau kebasaan larutan elektrolit. pH sangat mempengaruhi kualitas lapisan, efisiensi arus, dan jenis ion yang terbentuk.",
    ja_def: "電解液の酸性またはアルカリ性の度合い。皮膜品質・電流効率・形成されるイオンの種類に大きく影響する。",
    example_id: "pH optimal larutan nikel sulfamat: 3,5–4,5.",
    example_ja: "スルファミン酸ニッケル溶液の最適pH: 3.5〜4.5。",
  },
  {
    id_term: "Aditif Mandi",
    ja_term: "浴添加剤",
    en_term: "Bath Additives",
    romaji: "Yoku tenkabutsu",
    category: "proses",
    id_def: "Senyawa kimia yang ditambahkan ke larutan elektrolit untuk meningkatkan kualitas lapisan, seperti brightener (pengkilap), leveling agent, dan anti-pitting agent.",
    ja_def: "光沢剤・レベリング剤・防孔剤など、皮膜品質向上のために電解液に添加される化学物質。",
    example_id: "Sakarin dan propargil alkohol sebagai brightener dalam pelapisan nikel.",
    example_ja: "ニッケルめっきの光沢剤としてサッカリンとプロパルギルアルコール。",
  },
]

const CATEGORY_COLORS: Record<string, { bg: string; text: string; border: string }> = {
  dasar:    { bg: "#8b5cf610", text: "#a78bfa", border: "#8b5cf630" },
  kimia:    { bg: "#10b98110", text: "#34d399", border: "#10b98130" },
  elektrik: { bg: "#f59e0b10", text: "#fbbf24", border: "#f59e0b30" },
  proses:   { bg: "#0ea5e910", text: "#38bdf8", border: "#0ea5e930" },
  kualitas: { bg: "#ef444410", text: "#f87171", border: "#ef444430" },
}

export default function Glossary() {
  const { lang, t } = useLang()
  const [query, setQuery] = useState("")
  const [category, setCategory] = useState("all")
  const [expanded, setExpanded] = useState<string | null>(null)

  const filtered = TERMS.filter(term => {
    const matchCat = category === "all" || term.category === category
    const q = query.toLowerCase()
    const matchQ = !q ||
      term.id_term.toLowerCase().includes(q) ||
      term.ja_term.includes(query) ||
      term.en_term.toLowerCase().includes(q) ||
      term.romaji.toLowerCase().includes(q) ||
      term.id_def.toLowerCase().includes(q) ||
      term.ja_def.includes(query)
    return matchCat && matchQ
  })

  const gl = t.glossary

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      {/* Hero */}
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-emerald-900/30 via-slate-900 to-slate-950" />
        <div className="relative max-w-4xl mx-auto px-4 py-16 text-center">
          <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
            <div className="inline-flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/20 rounded-full px-4 py-1.5 text-emerald-400 text-sm font-medium mb-4">
              <BookOpen size={14} />
              {lang === "ja" ? "電気めっき用語集" : "Glosarium Elektroplating"}
            </div>
            <h1 className="text-4xl sm:text-5xl font-black text-white mb-4">{gl.title}</h1>
            <p className="text-slate-400 text-lg max-w-2xl mx-auto">{gl.sub}</p>
            <div className="mt-4 flex items-center justify-center gap-3 text-sm">
              <span className="bg-slate-800 rounded-full px-3 py-1 text-slate-300">{TERMS.length} {lang === "ja" ? "用語" : "istilah"}</span>
              <span className="bg-slate-800 rounded-full px-3 py-1 text-slate-300">🇮🇩 ↔ 🇯🇵</span>
            </div>
          </motion.div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 pb-16">
        {/* Search + Filter */}
        <div className="sticky top-16 z-20 bg-slate-950/90 backdrop-blur-lg py-4 space-y-3 mb-6 border-b border-slate-800">
          <div className="relative">
            <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              placeholder={gl.search}
              value={query}
              onChange={e => setQuery(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 rounded-2xl pl-10 pr-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition-colors"
            />
          </div>
          <div className="flex gap-2 flex-wrap">
            {CATEGORIES.map(cat => (
              <button key={cat.id}
                onClick={() => setCategory(cat.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${category === cat.id
                  ? "bg-emerald-500 text-white"
                  : "bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700"
                }`}>
                {lang === "ja" ? cat.ja_label : cat.id_label}
              </button>
            ))}
          </div>
          <p className="text-xs text-slate-600">
            {filtered.length} {lang === "ja" ? "件の用語" : "istilah ditemukan"}
          </p>
        </div>

        {/* Terms list */}
        <AnimatePresence mode="popLayout">
          <div className="space-y-3">
            {filtered.map((term, idx) => {
              const isOpen = expanded === term.id_term
              const cat = CATEGORY_COLORS[term.category] || CATEGORY_COLORS.dasar
              const catLabel = CATEGORIES.find(c => c.id === term.category)
              return (
                <motion.div key={term.id_term}
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.97 }}
                  transition={{ delay: idx * 0.03 }}>
                  <div className={`rounded-2xl border overflow-hidden transition-all cursor-pointer`}
                    style={{ borderColor: isOpen ? cat.border : "#1e293b", backgroundColor: isOpen ? cat.bg : "#0f172a" }}
                    onClick={() => setExpanded(isOpen ? null : term.id_term)}>

                    {/* Header row */}
                    <div className="flex items-center justify-between p-4 gap-4">
                      <div className="flex-1 min-w-0">
                        {/* Main term */}
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-base font-black text-white">{lang === "ja" ? term.ja_term : term.id_term}</h3>
                          <span className="text-xs text-slate-500 font-medium">{lang === "ja" ? term.id_term : term.ja_term}</span>
                        </div>
                        {/* Romaji + English */}
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-xs text-slate-500 italic">{term.romaji}</span>
                          <span className="text-slate-700">·</span>
                          <span className="text-xs text-slate-500">{term.en_term}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full"
                          style={{ backgroundColor: cat.bg, color: cat.text, border: `1px solid ${cat.border}` }}>
                          {lang === "ja" ? catLabel?.ja_label : catLabel?.id_label}
                        </span>
                        <ChevronDown size={16} className={`text-slate-500 transition-transform ${isOpen ? "rotate-180" : ""}`} />
                      </div>
                    </div>

                    {/* Expanded content */}
                    <AnimatePresence>
                      {isOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.25 }}
                          className="overflow-hidden">
                          <div className="px-4 pb-4 space-y-4 border-t border-slate-800">
                            {term.formula && (
                              <div className="mt-3 font-mono text-sm bg-slate-950 rounded-xl px-4 py-2.5 text-center" style={{ color: cat.text }}>
                                {term.formula}
                              </div>
                            )}
                            <div className="grid sm:grid-cols-2 gap-4 mt-3">
                              {/* ID */}
                              <div>
                                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">🇮🇩 Bahasa Indonesia</p>
                                <p className="text-sm text-slate-300 leading-relaxed">{term.id_def}</p>
                                {term.example_id && (
                                  <p className="mt-2 text-xs text-slate-500 bg-slate-900 rounded-lg px-3 py-2 border border-slate-800">
                                    <span className="font-semibold text-slate-400">Contoh: </span>{term.example_id}
                                  </p>
                                )}
                              </div>
                              {/* JA */}
                              <div>
                                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">🇯🇵 日本語</p>
                                <p className="text-sm text-slate-300 leading-relaxed" lang="ja">{term.ja_def}</p>
                                {term.example_ja && (
                                  <p className="mt-2 text-xs text-slate-500 bg-slate-900 rounded-lg px-3 py-2 border border-slate-800" lang="ja">
                                    <span className="font-semibold text-slate-400">例: </span>{term.example_ja}
                                  </p>
                                )}
                              </div>
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </motion.div>
              )
            })}

            {filtered.length === 0 && (
              <div className="text-center py-20 text-slate-600">
                <p className="text-4xl mb-3">🔍</p>
                <p className="font-medium">{lang === "ja" ? "用語が見つかりません" : "Istilah tidak ditemukan"}</p>
              </div>
            )}
          </div>
        </AnimatePresence>
      </div>
    </div>
  )
}
