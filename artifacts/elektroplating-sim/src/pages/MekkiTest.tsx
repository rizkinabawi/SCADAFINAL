import { useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { CheckCircle2, XCircle, Award, ArrowRight, RotateCcw, BookOpen, AlertCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"

const MEKKI_QUESTIONS = [
  {
    id: 1,
    question: "作業中は常に危険と隣り合わせであることを認識し注意する。",
    translation: "During work, always be aware that you are constantly at risk of danger.",
    type: "tf" as const,
    options: ["A：正しい (True)", "B：間違い (False)"],
    answer: 0,
    explanation: "作業中の安全意識は最重要です。常にリスクを認識し、適切な保護具を着用することが必須です。"
  },
  {
    id: 2,
    question: "作業前に機械や道具を点検する必要はない。",
    translation: "It is not necessary to inspect machinery and tools before starting work.",
    type: "tf" as const,
    options: ["A：正しい (True)", "B：間違い (False)"],
    answer: 1,
    explanation: "作業前点検は必須です。機械・道具の異常を早期発見し、事故を防ぐために必ず実施してください。"
  },
  {
    id: 3,
    question: "pH試験紙が赤色 → 酸性",
    translation: "If pH test paper turns red → it indicates acidic.",
    type: "tf" as const,
    options: ["A：正しい (True)", "B：間違い (False)"],
    answer: 0,
    explanation: "pH試験紙は酸性溶液で赤色に変色します。pH7未満が酸性で、めっき工程ではpH管理が非常に重要です。"
  },
  {
    id: 4,
    question: "空気は水素と酸素の混合物",
    translation: "Air is a mixture of hydrogen and oxygen.",
    type: "tf" as const,
    options: ["A：正しい (True)", "B：間違い (False)"],
    answer: 1,
    explanation: "空気は主に窒素（約78%）と酸素（約21%）の混合物です。水素ではありません。水素は可燃性ガスで取り扱いに注意が必要です。"
  },
  {
    id: 5,
    question: "ヒストグラムでばらつき判断できる",
    translation: "You can judge variation/dispersion using a histogram.",
    type: "tf" as const,
    options: ["A：正しい (True)", "B：間違い (False)"],
    answer: 0,
    explanation: "ヒストグラムはデータのばらつきを視覚的に表現するのに適したグラフです。品質管理の7つ道具の一つです。"
  },
  {
    id: 6,
    question: "イオン化傾向が大きい金属は酸化しやすい",
    translation: "Metals with a greater ionization tendency are more easily oxidized.",
    type: "tf" as const,
    options: ["A：正しい (True)", "B：間違い (False)"],
    answer: 0,
    explanation: "イオン化傾向が大きい金属ほど電子を失いやすく、酸化されやすいです。例：K、Ca、Na、Mgなど。"
  },
  {
    id: 7,
    question: "電気めっきには直流を使う",
    translation: "Direct current (DC) is used for electroplating.",
    type: "tf" as const,
    options: ["A：正しい (True)", "B：間違い (False)"],
    answer: 0,
    explanation: "電気めっきは直流（DC）を使用します。直流により、陽極の金属が溶解し、陰極（製品）に均一に析出します。"
  },
  {
    id: 8,
    question: "イオン化傾向: アルミ > 亜鉛 > 鉄",
    translation: "Ionization tendency: Aluminum > Zinc > Iron",
    type: "tf" as const,
    options: ["A：正しい (True)", "B：間違い (False)"],
    answer: 0,
    explanation: "イオン化傾向の順序：Al > Zn > Fe は正しいです。アルミニウムは酸化されやすく、鉄よりも先に腐食します。"
  },
  {
    id: 9,
    question: "品質管理システム → ISO9000 (Quality management system → ?) 正しい規格番号を選んでください。",
    translation: "Which ISO standard number applies to the Quality Management System?",
    type: "mc" as const,
    options: [
      "A：ISO 14001 （環境管理 / Environmental）",
      "B：ISO 45001 （安全衛生 / Safety & Health）",
      "C：ISO 22000 （食品安全 / Food Safety）",
      "D：ISO 9001 （品質管理 / Quality Management）"
    ],
    answer: 3,
    explanation: "ISO 9001 が品質管理システムの国際規格です。ISO 14001 は環境、ISO 45001 は労働安全衛生、ISO 22000 は食品安全の規格です。"
  },
  {
    id: 10,
    question: "白い筋 → 皮膜割れ",
    translation: "White streaks on the plated surface → indicates film cracking.",
    type: "tf" as const,
    options: ["A：正しい (True)", "B：間違い (False)"],
    answer: 1,
    explanation: "白い筋はめっき液の汚染、電流密度の不均一、または素地の欠陥によって起こることが多く、必ずしも皮膜割れではありません。適切な前処理と管理が重要です。"
  },
]

export default function MekkiTest() {
  const [currentIndex, setCurrentIndex] = useState(0)
  const [selectedOption, setSelectedOption] = useState<number | null>(null)
  const [showResult, setShowResult] = useState(false)
  const [score, setScore] = useState(0)
  const [isFinished, setIsFinished] = useState(false)
  const [answers, setAnswers] = useState<boolean[]>([])

  const question = MEKKI_QUESTIONS[currentIndex]

  const handleSubmit = () => {
    if (selectedOption === null) return
    const isCorrect = selectedOption === question.answer
    if (isCorrect) setScore(s => s + 1)
    setAnswers(prev => [...prev, isCorrect])
    setShowResult(true)
  }

  const handleNext = () => {
    if (currentIndex < MEKKI_QUESTIONS.length - 1) {
      setCurrentIndex(i => i + 1)
      setSelectedOption(null)
      setShowResult(false)
    } else {
      setIsFinished(true)
    }
  }

  const handleRestart = () => {
    setCurrentIndex(0)
    setSelectedOption(null)
    setShowResult(false)
    setScore(0)
    setIsFinished(false)
    setAnswers([])
  }

  if (isFinished) {
    const percentage = Math.round((score / MEKKI_QUESTIONS.length) * 100)
    const grade = percentage >= 90 ? "優秀" : percentage >= 70 ? "合格" : "要再学習"
    const gradeColor = percentage >= 90 ? "text-emerald-600" : percentage >= 70 ? "text-blue-600" : "text-red-600"

    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-900 to-slate-800 py-12 flex items-center justify-center px-4">
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="w-full max-w-2xl"
        >
          <Card className="border-0 shadow-2xl overflow-hidden bg-white">
            <div className="bg-gradient-to-r from-indigo-600 to-blue-500 p-10 text-center text-white">
              <div className="text-5xl mb-4">🏆</div>
              <h2 className="text-3xl font-bold mb-1">めっきテスト 完了！</h2>
              <p className="text-white/80 text-sm">Mekki Training Test Complete</p>
            </div>
            <CardContent className="p-8">
              <div className="text-center mb-8">
                <div className={`text-7xl font-black mb-2 ${gradeColor}`}>{percentage}%</div>
                <div className={`text-2xl font-bold mb-2 ${gradeColor}`}>{grade}</div>
                <p className="text-slate-600">
                  {score} / {MEKKI_QUESTIONS.length} 問正解
                </p>
              </div>

              <div className="grid grid-cols-5 gap-2 mb-8">
                {answers.map((correct, i) => (
                  <div key={i} className={`p-2 rounded-lg text-center text-sm font-bold ${correct ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                    <div className="text-xs text-slate-500 mb-1">Q{i + 1}</div>
                    {correct ? <CheckCircle2 size={16} className="mx-auto text-green-500" /> : <XCircle size={16} className="mx-auto text-red-500" />}
                  </div>
                ))}
              </div>

              {percentage < 70 && (
                <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-3">
                  <AlertCircle size={18} className="text-amber-600 shrink-0 mt-0.5" />
                  <p className="text-sm text-amber-800">スコアが70%未満です。教材を再確認して再テストを推奨します。<br/><span className="text-xs opacity-70">Score below 70%. Please review the material and retake the test.</span></p>
                </div>
              )}

              <Button onClick={handleRestart} size="lg" className="w-full gap-2 bg-indigo-600 hover:bg-indigo-700">
                <RotateCcw size={18} /> もう一度テスト (Retake Test)
              </Button>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 to-slate-800 py-8">
      <div className="max-w-3xl mx-auto px-4">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-500/20 border border-indigo-500/30 rounded-full text-indigo-300 text-sm font-medium mb-4">
            <BookOpen size={15} />
            めっき作業者トレーニングテスト — Mekki Training Quiz
          </div>
          <h1 className="text-2xl font-bold text-white">めっきテスト (Mekki Test)</h1>
        </div>

        {/* Progress */}
        <div className="mb-6">
          <div className="flex justify-between items-center mb-2">
            <span className="text-slate-400 text-sm">問題 {currentIndex + 1} / {MEKKI_QUESTIONS.length}</span>
            <span className="text-slate-400 text-sm font-bold">スコア: {score}</span>
          </div>
          <div className="w-full h-2 bg-slate-700 rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-gradient-to-r from-indigo-500 to-blue-400"
              animate={{ width: `${((currentIndex + (showResult ? 1 : 0)) / MEKKI_QUESTIONS.length) * 100}%` }}
              transition={{ duration: 0.5 }}
            />
          </div>
          <div className="flex mt-2 gap-1">
            {MEKKI_QUESTIONS.map((_, i) => (
              <div
                key={i}
                className={`flex-1 h-1 rounded-full transition-all ${
                  i < answers.length
                    ? answers[i] ? 'bg-green-500' : 'bg-red-500'
                    : i === currentIndex ? 'bg-indigo-400' : 'bg-slate-700'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Question Card */}
        <AnimatePresence mode="wait">
          <motion.div
            key={currentIndex}
            initial={{ x: 30, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: -30, opacity: 0 }}
            transition={{ duration: 0.3 }}
          >
            <Card className="border-0 shadow-2xl bg-white overflow-hidden mb-4">
              <div className="p-6 md:p-8 border-b border-slate-100 bg-slate-50">
                <div className="flex items-center gap-2 mb-3">
                  <span className="px-2 py-1 bg-indigo-100 text-indigo-700 text-xs font-bold rounded-full">
                    Q{question.id} — {question.type === "tf" ? "○×問題" : "多肢選択"}
                  </span>
                </div>
                <h2 className="text-xl font-bold text-slate-900 mb-2 leading-relaxed">
                  {question.question}
                </h2>
                <p className="text-sm text-slate-500 italic">{question.translation}</p>
              </div>

              <CardContent className="p-6 md:p-8">
                <div className="space-y-3">
                  {question.options.map((option, idx) => {
                    const isSelected = selectedOption === idx
                    const isCorrect = question.answer === idx
                    const isWrong = showResult && isSelected && !isCorrect

                    let cls = "w-full text-left p-4 rounded-xl border-2 transition-all duration-200 font-medium "

                    if (showResult) {
                      if (isCorrect) cls += "border-green-500 bg-green-50 text-green-900"
                      else if (isWrong) cls += "border-red-500 bg-red-50 text-red-900"
                      else cls += "border-slate-200 bg-white text-slate-400 opacity-50"
                    } else {
                      if (isSelected) cls += "border-indigo-500 bg-indigo-50 text-indigo-900 shadow-sm"
                      else cls += "border-slate-200 bg-white hover:border-indigo-300 hover:bg-slate-50 text-slate-800"
                    }

                    return (
                      <button
                        key={idx}
                        onClick={() => !showResult && setSelectedOption(idx)}
                        disabled={showResult}
                        className={cls}
                      >
                        <div className="flex items-center justify-between">
                          <span>{option}</span>
                          {showResult && isCorrect && <CheckCircle2 size={20} className="text-green-500 shrink-0" />}
                          {showResult && isWrong && <XCircle size={20} className="text-red-500 shrink-0" />}
                        </div>
                      </button>
                    )
                  })}
                </div>

                {/* Explanation */}
                <AnimatePresence>
                  {showResult && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className={`mt-5 p-4 rounded-xl border text-sm leading-relaxed ${
                        selectedOption === question.answer
                          ? "bg-green-50 border-green-200 text-green-900"
                          : "bg-red-50 border-red-200 text-red-900"
                      }`}
                    >
                      <p className="font-bold mb-1">
                        {selectedOption === question.answer ? "✅ 正解！ (Correct!)" : "❌ 不正解 (Incorrect)"}
                      </p>
                      <p>{question.explanation}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </CardContent>
            </Card>

            <div className="flex justify-end">
              {!showResult ? (
                <Button
                  onClick={handleSubmit}
                  disabled={selectedOption === null}
                  size="lg"
                  className="px-8 bg-indigo-600 hover:bg-indigo-700"
                >
                  回答する (Submit)
                </Button>
              ) : (
                <Button
                  onClick={handleNext}
                  size="lg"
                  className="px-8 gap-2 bg-gradient-to-r from-indigo-600 to-blue-500 hover:from-indigo-700 hover:to-blue-600 group"
                >
                  {currentIndex < MEKKI_QUESTIONS.length - 1 ? "次の問題 (Next)" : "結果を見る (Results)"}
                  <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
                </Button>
              )}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  )
}
