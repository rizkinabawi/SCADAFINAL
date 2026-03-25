import { useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { useGetQuizQuestions, useSubmitQuizAnswer } from "@workspace/api-client-react"
import { CheckCircle2, XCircle, Award, ArrowRight, RotateCcw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"

export default function Quiz() {
  const { data: questions, isLoading, isError } = useGetQuizQuestions()
  const { mutate: submitAnswer, isPending: isSubmitting } = useSubmitQuizAnswer()

  const [currentIndex, setCurrentIndex] = useState(0)
  const [selectedOption, setSelectedOption] = useState<number | null>(null)
  const [result, setResult] = useState<{ correct: boolean, explanation: string, correctIndex: number } | null>(null)
  const [score, setScore] = useState(0)
  const [isFinished, setIsFinished] = useState(false)

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-primary/30 border-t-primary rounded-full animate-spin"></div>
          <p className="text-slate-500 font-medium">Memuat Kuis...</p>
        </div>
      </div>
    )
  }

  if (isError || !questions || questions.length === 0) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-md text-center p-8 border-red-200 bg-red-50">
          <XCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-red-700 mb-2">Gagal Memuat Kuis</h2>
          <p className="text-red-600/80 mb-6">Maaf, terjadi kesalahan saat mengambil data pertanyaan. Silakan coba lagi nanti.</p>
          <Button onClick={() => window.location.reload()} variant="outline" className="border-red-300 text-red-700 hover:bg-red-100">
            Coba Ulang
          </Button>
        </Card>
      </div>
    )
  }

  const currentQuestion = questions[currentIndex]

  const handleSubmit = () => {
    if (selectedOption === null) return

    submitAnswer(
      { data: { questionId: currentQuestion.id, selectedOption } },
      {
        onSuccess: (data) => {
          setResult({
            correct: data.correct,
            explanation: data.explanation,
            correctIndex: data.correctOptionIndex
          })
          if (data.correct) setScore(s => s + 1)
        }
      }
    )
  }

  const handleNext = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex(i => i + 1)
      setSelectedOption(null)
      setResult(null)
    } else {
      setIsFinished(true)
    }
  }

  const handleRestart = () => {
    setCurrentIndex(0)
    setSelectedOption(null)
    setResult(null)
    setScore(0)
    setIsFinished(false)
  }

  if (isFinished) {
    const percentage = Math.round((score / questions.length) * 100)
    return (
      <div className="min-h-screen bg-slate-50 py-12 flex items-center justify-center px-4">
        <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
          <Card className="w-full max-w-lg border-0 shadow-2xl overflow-hidden">
            <div className="bg-gradient-to-r from-primary to-secondary p-10 text-center text-white">
              <Award className="w-20 h-20 mx-auto mb-4 text-yellow-300" />
              <h2 className="text-3xl font-display font-bold mb-2">Kuis Selesai!</h2>
              <p className="text-white/80">Kamu telah menyelesaikan semua pertanyaan.</p>
            </div>
            <CardContent className="p-8 text-center">
              <div className="text-6xl font-black mb-2 text-slate-800">{percentage}%</div>
              <p className="text-lg text-slate-600 mb-8">Skor Akhir: {score} dari {questions.length} benar</p>
              
              <Button onClick={handleRestart} size="lg" className="w-full gap-2 text-lg">
                <RotateCcw size={20} /> Ulangi Kuis
              </Button>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50 py-12">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Progress */}
        <div className="mb-8">
          <div className="flex justify-between items-end mb-2">
            <h1 className="text-2xl font-display font-bold text-slate-900">Evaluasi Pemahaman</h1>
            <span className="text-sm font-medium text-slate-500">Soal {currentIndex + 1} / {questions.length}</span>
          </div>
          <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
            <motion.div 
              className="h-full bg-primary"
              initial={{ width: 0 }}
              animate={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }}
            />
          </div>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={currentIndex}
            initial={{ x: 20, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: -20, opacity: 0 }}
            transition={{ duration: 0.3 }}
          >
            <Card className="border-0 shadow-xl shadow-slate-200/50 mb-6 overflow-hidden">
              <div className="bg-white p-6 md:p-8 border-b border-slate-100">
                <span className="inline-block px-3 py-1 bg-slate-100 text-slate-600 text-xs font-semibold rounded-full mb-4 uppercase tracking-wider">
                  Kategori: {currentQuestion.category}
                </span>
                <h2 className="text-xl md:text-2xl font-medium text-slate-800 leading-relaxed">
                  {currentQuestion.question}
                </h2>
              </div>
              <CardContent className="p-6 md:p-8 bg-slate-50/50">
                <div className="space-y-3">
                  {currentQuestion.options.map((option, idx) => {
                    const isSelected = selectedOption === idx
                    const isCorrect = result?.correctIndex === idx
                    const isWrong = result && isSelected && !result.correct

                    let btnClass = "w-full text-left p-4 rounded-xl border-2 transition-all duration-200 "
                    
                    if (result) {
                      // Result revealed mode
                      if (isCorrect) {
                        btnClass += "border-green-500 bg-green-50 text-green-800"
                      } else if (isWrong) {
                        btnClass += "border-red-500 bg-red-50 text-red-800"
                      } else {
                        btnClass += "border-slate-200 bg-white opacity-50"
                      }
                    } else {
                      // Interactive mode
                      if (isSelected) {
                        btnClass += "border-primary bg-primary/5 text-primary shadow-sm"
                      } else {
                        btnClass += "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50 text-slate-700"
                      }
                    }

                    return (
                      <button
                        key={idx}
                        onClick={() => !result && setSelectedOption(idx)}
                        disabled={!!result}
                        className={btnClass}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className={`w-6 h-6 rounded-full border flex items-center justify-center shrink-0 text-sm ${isSelected && !result ? 'border-primary bg-primary text-white' : 'border-slate-300 bg-slate-100 text-slate-500'}`}>
                              {String.fromCharCode(65 + idx)}
                            </div>
                            <span className="font-medium">{option}</span>
                          </div>
                          {result && isCorrect && <CheckCircle2 className="text-green-500" size={20} />}
                          {result && isWrong && <XCircle className="text-red-500" size={20} />}
                        </div>
                      </button>
                    )
                  })}
                </div>

                {/* Explanation Box */}
                {result && (
                  <motion.div 
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    className={`mt-6 p-5 rounded-xl border ${result.correct ? 'bg-green-50 border-green-200 text-green-800' : 'bg-red-50 border-red-200 text-red-800'}`}
                  >
                    <h4 className="font-bold mb-1 flex items-center gap-2">
                      {result.correct ? "Jawaban Benar!" : "Jawaban Salah"}
                    </h4>
                    <p className="text-sm opacity-90 leading-relaxed">{result.explanation}</p>
                  </motion.div>
                )}

              </CardContent>
            </Card>

            {/* Actions */}
            <div className="flex justify-end">
              {!result ? (
                <Button 
                  onClick={handleSubmit} 
                  disabled={selectedOption === null || isSubmitting}
                  size="lg"
                  className="px-8"
                >
                  {isSubmitting ? "Memeriksa..." : "Kirim Jawaban"}
                </Button>
              ) : (
                <Button 
                  onClick={handleNext} 
                  size="lg"
                  variant="gradient"
                  className="px-8 gap-2 group"
                >
                  {currentIndex < questions.length - 1 ? "Soal Selanjutnya" : "Lihat Hasil"}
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
