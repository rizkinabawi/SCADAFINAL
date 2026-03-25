import { useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { AlertTriangle, ShieldCheck, Beaker, Eye, Wind, Hand, Droplets, Thermometer, ChevronDown, ChevronUp, BookOpen } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

const CHEMICALS = [
  {
    id: 1,
    name: "水酸化ナトリウム (NaOH)",
    nameId: "Natrium Hidroksida (NaOH)",
    process: "脱脂 (Dasshi / Degreasing)",
    concentration: "50–80 g/L",
    temperature: "60–80°C",
    hazard: "high",
    hazardLabel: "強アルカリ性 / Strongly Alkaline",
    color: "#8b5cf6",
    ppe: ["耐薬品性手袋 / Chemical Gloves", "保護メガネ / Safety Goggles", "防護エプロン / Apron", "安全靴 / Safety Shoes"],
    firstAid: {
      skin: "大量の水で15分以上洗い流す / Rinse with large amount of water for 15+ minutes",
      eye: "清潔な水で15分間洗い、直ちに医師の診察を受ける / Rinse with clean water for 15 min, seek medical attention",
      inhale: "新鮮な空気のある場所に移動し、安静にする / Move to fresh air and rest",
    },
    storage: "密閉容器で冷暗所保管。酸との接触を避ける。",
    storageId: "Simpan dalam wadah tertutup di tempat sejuk dan gelap. Hindari kontak dengan asam.",
    japaneseTip: "脱脂液の濃度管理が重要です。定期的にpHと濃度を確認してください。"
  },
  {
    id: 2,
    name: "硫酸 (H₂SO₄)",
    nameId: "Asam Sulfat (H₂SO₄)",
    process: "酸洗い / 活性化 (Sansen / Kasseika)",
    concentration: "5–20 vol%",
    temperature: "常温 (Room Temp)",
    hazard: "high",
    hazardLabel: "強酸性 / Strongly Acidic",
    color: "#ef4444",
    ppe: ["耐酸性手袋 / Acid-resistant Gloves", "フェイスシールド / Face Shield", "防護エプロン / Apron", "換気設備 / Ventilation"],
    firstAid: {
      skin: "直ちに大量の水で洗い流す（中和しないこと）/ Rinse immediately with plenty of water (do NOT neutralize)",
      eye: "15分間流水で洗眼、直ちに救急病院へ / Rinse eyes with running water 15 min, go to emergency immediately",
      inhale: "直ちに新鮮な空気の場所へ移動、呼吸困難の場合は酸素吸入 / Move to fresh air, administer oxygen if breathing difficulty",
    },
    storage: "耐酸性容器に保管。可燃物・アルカリから隔離。床の低い位置に保管。",
    storageId: "Simpan dalam wadah tahan asam. Pisahkan dari bahan mudah terbakar dan alkali. Simpan di posisi rendah.",
    japaneseTip: "希釈する際は必ず水に酸を加えてください。酸に水を加えると激しく発熱し危険です。"
  },
  {
    id: 3,
    name: "塩酸 (HCl)",
    nameId: "Asam Klorida (HCl)",
    process: "酸洗い (Sansen / Pickling)",
    concentration: "5–15 vol%",
    temperature: "常温 (Room Temp)",
    hazard: "medium",
    hazardLabel: "腐食性・刺激性ガス / Corrosive & Irritant Gas",
    color: "#f97316",
    ppe: ["耐酸性手袋 / Acid-resistant Gloves", "保護メガネ / Safety Goggles", "防毒マスク / Gas Mask", "換気 / Ventilation"],
    firstAid: {
      skin: "流水で15分間洗浄 / Rinse with running water for 15 minutes",
      eye: "流水で15分間洗眼 / Rinse eyes with running water for 15 minutes",
      inhale: "新鮮な空気に移動。気管支刺激が続く場合は医師へ / Move to fresh air. Seek doctor if bronchial irritation continues",
    },
    storage: "密閉容器、換気の良い場所。アルカリ・酸化剤から離して保管。",
    storageId: "Wadah tertutup, tempat berventilasi baik. Pisahkan dari alkali dan oksidan.",
    japaneseTip: "塩化水素ガスが発生するため、必ず局所排気設備を使用してください。"
  },
  {
    id: 4,
    name: "シアン化カリウム (KCN) / 金めっき液",
    nameId: "Kalium Sianida (KCN) / Larutan Gold Plating",
    process: "金めっき (Kin Mekki / Gold Plating)",
    concentration: "管理値に従う",
    temperature: "40–60°C",
    hazard: "critical",
    hazardLabel: "⚠ 猛毒 / Extremely Toxic — 特別管理要",
    color: "#dc2626",
    ppe: ["防毒マスク全面型 / Full-face Gas Mask", "耐薬品手袋 (長袖) / Chemical Gloves Long Sleeve", "防護スーツ / Protective Suit", "緊急シャワー確認 / Check Emergency Shower"],
    firstAid: {
      skin: "直ちに多量の水で洗い流し、汚染衣服を除去。直ちに医師へ / Rinse with plenty of water, remove contaminated clothing. Seek doctor immediately",
      eye: "直ちに15分間洗眼。直ちに医師へ / Rinse eyes for 15 minutes immediately. Seek doctor",
      inhale: "直ちに新鮮な空気に。呼吸停止の場合は人工呼吸（口対口は禁止）。救急車を呼ぶ / Move to fresh air. If breathing stopped give CPR (NOT mouth-to-mouth). Call ambulance",
    },
    storage: "鍵のかかる毒物保管庫に保管。使用量・在庫を厳重に記録。廃液は必ず専門業者へ。",
    storageId: "Simpan di lemari racun terkunci. Catat penggunaan dan stok dengan ketat. Limbah hanya kepada vendor khusus.",
    japaneseTip: "酸と接触すると猛毒の青酸ガス（HCN）が発生します。絶対に酸と混合しないこと。緊急時は解毒剤（亜硝酸アミル）の場所を事前に確認。"
  },
  {
    id: 5,
    name: "スルファミン酸ニッケル / ニッケル浴",
    nameId: "Nikel Sulfonat / Larutan Nikel",
    process: "ニッケルめっき (Ni Mekki / Nickel Plating)",
    concentration: "300–450 g/L",
    temperature: "50–65°C",
    hazard: "medium",
    hazardLabel: "皮膚感作性・アレルギー / Skin Sensitizer",
    color: "#64748b",
    ppe: ["ニトリル手袋 / Nitrile Gloves", "保護メガネ / Safety Goggles", "防護エプロン / Apron"],
    firstAid: {
      skin: "石鹸と水で洗浄。皮膚炎の場合は医師へ / Wash with soap and water. See doctor if dermatitis occurs",
      eye: "流水で15分洗眼 / Rinse with running water for 15 minutes",
      inhale: "新鮮な空気に移動 / Move to fresh air",
    },
    storage: "密閉容器で涼しい場所に保管。ニッケルアレルギーの作業者は担当禁止。",
    storageId: "Simpan dalam wadah tertutup di tempat sejuk. Pekerja yang alergi nikel dilarang menangani.",
    japaneseTip: "ニッケルは発がん性物質（吸入）に分類されます。作業中は換気を確保し、粉塵・ミストを吸わないようにしてください。"
  },
  {
    id: 6,
    name: "亜鉛めっき液 (ZnSO₄ / ZnCl₂)",
    nameId: "Larutan Seng (ZnSO₄ / ZnCl₂)",
    process: "亜鉛めっき (Aen Mekki / Zinc Plating)",
    concentration: "60–120 g/L",
    temperature: "20–35°C",
    hazard: "low",
    hazardLabel: "軽度刺激性 / Mild Irritant",
    color: "#0ea5e9",
    ppe: ["ゴム手袋 / Rubber Gloves", "保護メガネ / Safety Goggles"],
    firstAid: {
      skin: "水で洗浄 / Wash with water",
      eye: "流水で洗眼 / Rinse with running water",
      inhale: "新鮮な空気に移動 / Move to fresh air",
    },
    storage: "密閉容器保管。酸性・アルカリ廃液を別々に回収。",
    storageId: "Simpan dalam wadah tertutup. Kumpulkan limbah asam dan alkali secara terpisah.",
    japaneseTip: "亜鉛めっき廃液は環境規制対象です。適切に廃液処理を行い、河川への流出を防止してください。"
  },
]

const SAFETY_RULES = [
  { icon: Eye, rule: "保護メガネ着用必須", ruleId: "Safety goggles mandatory", color: "#3b82f6" },
  { icon: Hand, rule: "耐薬品手袋を必ず使用", ruleId: "Use chemical-resistant gloves always", color: "#8b5cf6" },
  { icon: Wind, rule: "換気設備を確認してから作業開始", ruleId: "Verify ventilation before starting work", color: "#10b981" },
  { icon: Droplets, rule: "緊急シャワー・洗眼装置の位置を確認", ruleId: "Know location of emergency shower & eyewash", color: "#0ea5e9" },
  { icon: AlertTriangle, rule: "単独作業禁止 / 2人以上で実施", ruleId: "No solo work — minimum 2 persons", color: "#f97316" },
  { icon: Thermometer, rule: "作業前にSDS（安全データシート）を確認", ruleId: "Check SDS (Safety Data Sheet) before work", color: "#ef4444" },
]

const HAZARD_CONFIG = {
  critical: { label: "⚠ 極めて危険 (Critical)", bg: "bg-red-100", border: "border-red-500", text: "text-red-900", badge: "bg-red-600 text-white" },
  high:     { label: "高危険 (High Hazard)", bg: "bg-orange-50", border: "border-orange-400", text: "text-orange-900", badge: "bg-orange-500 text-white" },
  medium:   { label: "中程度危険 (Medium Hazard)", bg: "bg-yellow-50", border: "border-yellow-400", text: "text-yellow-900", badge: "bg-yellow-500 text-white" },
  low:      { label: "低危険 (Low Hazard)", bg: "bg-blue-50", border: "border-blue-400", text: "text-blue-900", badge: "bg-blue-500 text-white" },
}

function ChemicalCard({ chem }: { chem: typeof CHEMICALS[0] }) {
  const [expanded, setExpanded] = useState(false)
  const config = HAZARD_CONFIG[chem.hazard as keyof typeof HAZARD_CONFIG]

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
    >
      <Card className={`border-2 ${config.border} overflow-hidden`}>
        <button
          onClick={() => setExpanded(e => !e)}
          className="w-full text-left"
        >
          <CardHeader className={`pb-3 ${config.bg}`}>
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{ backgroundColor: chem.color }}>
                  <Beaker size={20} className="text-white" />
                </div>
                <div>
                  <CardTitle className={`text-base ${config.text}`}>{chem.name}</CardTitle>
                  <p className="text-xs text-slate-500 mt-0.5">{chem.nameId}</p>
                  <div className="flex flex-wrap gap-2 mt-2">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-bold ${config.badge}`}>{chem.hazardLabel}</span>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-slate-200 text-slate-700 font-medium">{chem.process}</span>
                  </div>
                </div>
              </div>
              {expanded ? <ChevronUp size={18} className="text-slate-500 shrink-0 mt-1" /> : <ChevronDown size={18} className="text-slate-500 shrink-0 mt-1" />}
            </div>
          </CardHeader>
        </button>

        <AnimatePresence>
          {expanded && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.3 }}
            >
              <CardContent className="pt-4 pb-6 space-y-4">
                {/* Params */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-slate-50 rounded-xl p-3 border border-slate-200">
                    <p className="text-xs text-slate-500 mb-1">濃度 / Concentration</p>
                    <p className="font-bold text-slate-800 text-sm">{chem.concentration}</p>
                  </div>
                  <div className="bg-slate-50 rounded-xl p-3 border border-slate-200">
                    <p className="text-xs text-slate-500 mb-1">温度 / Temperature</p>
                    <p className="font-bold text-slate-800 text-sm">{chem.temperature}</p>
                  </div>
                </div>

                {/* PPE */}
                <div>
                  <h4 className="text-sm font-bold text-slate-700 mb-2 flex items-center gap-1.5"><ShieldCheck size={14} /> 保護具 (PPE)</h4>
                  <div className="flex flex-wrap gap-2">
                    {chem.ppe.map((p, i) => (
                      <span key={i} className="text-xs px-2 py-1 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-full">{p}</span>
                    ))}
                  </div>
                </div>

                {/* First Aid */}
                <div>
                  <h4 className="text-sm font-bold text-slate-700 mb-2 flex items-center gap-1.5"><AlertTriangle size={14} className="text-red-500" /> 応急処置 (First Aid)</h4>
                  <div className="space-y-2">
                    <div className="p-3 bg-red-50 border border-red-100 rounded-lg">
                      <p className="text-xs font-bold text-red-700 mb-1">皮膚 / Skin</p>
                      <p className="text-xs text-slate-700">{chem.firstAid.skin}</p>
                    </div>
                    <div className="p-3 bg-blue-50 border border-blue-100 rounded-lg">
                      <p className="text-xs font-bold text-blue-700 mb-1">目 / Eyes</p>
                      <p className="text-xs text-slate-700">{chem.firstAid.eye}</p>
                    </div>
                    <div className="p-3 bg-green-50 border border-green-100 rounded-lg">
                      <p className="text-xs font-bold text-green-700 mb-1">吸入 / Inhalation</p>
                      <p className="text-xs text-slate-700">{chem.firstAid.inhale}</p>
                    </div>
                  </div>
                </div>

                {/* Storage */}
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl">
                  <p className="text-xs font-bold text-amber-800 mb-1">保管方法 / Storage</p>
                  <p className="text-xs text-amber-900">{chem.storage}</p>
                  <p className="text-xs text-slate-600 mt-1 italic">{chem.storageId}</p>
                </div>

                {/* Japanese Tip */}
                <div className="p-3 bg-indigo-50 border border-indigo-200 rounded-xl">
                  <p className="text-xs font-bold text-indigo-800 mb-1">💡 作業ポイント</p>
                  <p className="text-xs text-indigo-900">{chem.japaneseTip}</p>
                </div>
              </CardContent>
            </motion.div>
          )}
        </AnimatePresence>
      </Card>
    </motion.div>
  )
}

export default function Safety() {
  return (
    <div className="min-h-screen bg-slate-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        {/* Header */}
        <div className="mb-10 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-red-100 border border-red-300 rounded-full text-red-700 text-sm font-bold mb-4">
            <AlertTriangle size={15} />
            安全第一 — Safety First — Keselamatan Utama
          </div>
          <h1 className="text-3xl font-bold text-slate-900 mb-3">
            安全・薬品管理マニュアル
          </h1>
          <p className="text-slate-500 max-w-2xl mx-auto text-sm">
            めっき工場における使用薬品と安全管理の教育資料です。<br/>
            <span className="text-xs">Chemical safety manual for electroplating (mekki) workplace training.</span>
          </p>
        </div>

        {/* Safety Rules */}
        <Card className="mb-8 border-2 border-red-200 bg-red-50">
          <CardHeader>
            <CardTitle className="text-red-900 flex items-center gap-2">
              <ShieldCheck size={20} className="text-red-600" />
              基本安全ルール (Basic Safety Rules)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {SAFETY_RULES.map((rule, i) => {
                const Icon = rule.icon
                return (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: -10 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: i * 0.06 }}
                    className="flex items-center gap-3 p-3 bg-white rounded-xl border border-red-100 shadow-sm"
                  >
                    <div className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0" style={{ backgroundColor: rule.color }}>
                      <Icon size={18} className="text-white" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-800">{rule.rule}</p>
                      <p className="text-xs text-slate-500">{rule.ruleId}</p>
                    </div>
                  </motion.div>
                )
              })}
            </div>
          </CardContent>
        </Card>

        {/* Chemical Reference */}
        <div className="mb-6 flex items-center gap-2">
          <BookOpen size={18} className="text-indigo-600" />
          <h2 className="text-xl font-bold text-slate-900">使用薬品リスト (Chemical Reference)</h2>
        </div>
        <p className="text-sm text-slate-500 mb-6">各薬品をクリックすると詳細が展開されます。/ Click each chemical to expand details.</p>

        <div className="space-y-4">
          {CHEMICALS.map(chem => (
            <ChemicalCard key={chem.id} chem={chem} />
          ))}
        </div>

        {/* Emergency Contact Banner */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mt-10 p-6 bg-red-700 text-white rounded-2xl text-center shadow-xl"
        >
          <AlertTriangle size={28} className="mx-auto mb-3 text-yellow-300" />
          <h3 className="text-xl font-bold mb-2">緊急時 (Emergency)</h3>
          <p className="text-red-200 text-sm mb-4">事故発生時は直ちに作業を中止し、安全管理者に報告してください。<br/>Stop work immediately and report to the safety officer.</p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center text-sm">
            <div className="bg-white/10 px-4 py-2 rounded-xl">🚨 緊急連絡先を現場に掲示すること</div>
            <div className="bg-white/10 px-4 py-2 rounded-xl">🧯 消火器の位置を確認</div>
            <div className="bg-white/10 px-4 py-2 rounded-xl">🚿 洗眼装置：____m先</div>
          </div>
        </motion.div>
      </div>
    </div>
  )
}
