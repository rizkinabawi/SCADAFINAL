import { Zap } from "lucide-react"

export function Footer() {
  return (
    <footer className="bg-slate-900 text-slate-300 py-12 border-t border-slate-800 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <div className="flex justify-center items-center gap-2 mb-4">
          <Zap className="text-accent" size={20} />
          <span className="font-display font-bold text-xl text-white">ElectroSim</span>
        </div>
        <p className="text-sm max-w-md mx-auto mb-6 opacity-70">
          Simulasi Pembelajaran Elektroplating Interaktif. Memahami proses pelapisan logam dengan visualisasi dan Hukum Faraday.
        </p>
        <div className="text-xs opacity-50">
          &copy; {new Date().getFullYear()} ElectroSim Educational Platform. All rights reserved.
        </div>
      </div>
    </footer>
  )
}
