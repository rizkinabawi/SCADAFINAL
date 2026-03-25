import { Link, useLocation } from "wouter"
import { Beaker, BookOpen, Activity, Calculator, FileQuestion, GraduationCap, BookMarked } from "lucide-react"
import { cn } from "@/lib/utils"
import { useLang } from "@/contexts/LanguageContext"
import type { Lang } from "@/lib/translations"

export function Navbar() {
  const [location] = useLocation()
  const { lang, setLang, t } = useLang()

  const navItems = [
    { href: "/",          label: t.nav.materi,     icon: BookOpen },
    { href: "/simulasi",  label: t.nav.simulasi,   icon: Activity },
    { href: "/kalkulator",label: t.nav.kalkulator,  icon: Calculator },
    { href: "/kuis",      label: t.nav.kuis,        icon: FileQuestion },
    { href: "/glosarium", label: t.nav.glosarium,   icon: BookMarked },
  ]

  function toggleLang() {
    setLang(lang === "id" ? "ja" : "id")
  }

  return (
    <nav className="sticky top-0 z-50 w-full border-b border-white/20 bg-white/70 backdrop-blur-lg shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          {/* Logo */}
          <div className="flex items-center">
            <Link href="/" className="flex items-center gap-2 group">
              <div className="bg-gradient-to-br from-primary to-secondary p-2 rounded-xl text-white shadow-lg group-hover:scale-105 transition-transform">
                <Beaker size={24} />
              </div>
              <span className="font-display font-bold text-xl tracking-tight text-slate-800">
                Electro<span className="text-primary">Sim</span>
              </span>
            </Link>
          </div>

          {/* Desktop nav */}
          <div className="hidden sm:flex sm:items-center sm:space-x-1">
            {navItems.map((item) => {
              const isActive = location === item.href || (item.href === "/" && location === "/materi")
              const Icon = item.icon
              return (
                <Link key={item.href} href={item.href}
                  className={cn(
                    "px-3 py-2 rounded-xl font-medium text-sm transition-all duration-200 flex items-center gap-1.5",
                    isActive
                      ? "bg-primary/10 text-primary"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  )}>
                  <Icon size={15} className={isActive ? "text-primary" : "text-slate-400"} />
                  {item.label}
                </Link>
              )
            })}

            {/* Ujian highlight */}
            <Link href="/ujian"
              className={cn(
                "px-3 py-2 rounded-xl font-semibold text-sm transition-all duration-200 flex items-center gap-1.5",
                location === "/ujian"
                  ? "bg-gradient-to-r from-indigo-500 to-cyan-500 text-white shadow-lg"
                  : "bg-gradient-to-r from-indigo-500/10 to-cyan-500/10 text-indigo-600 border border-indigo-200 hover:from-indigo-500/20 hover:to-cyan-500/20"
              )}>
              <GraduationCap size={15} />
              {t.nav.ujian}
            </Link>

            {/* Language toggle */}
            <button onClick={toggleLang}
              className="ml-2 flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-600 hover:bg-slate-100 transition-all"
              title={lang === "id" ? "切り替え：日本語" : "Ganti ke Bahasa Indonesia"}>
              <span className="text-base leading-none">{lang === "id" ? "🇯🇵" : "🇮🇩"}</span>
              <span className="text-xs">{lang === "id" ? "日本語" : "Indonesia"}</span>
            </button>
          </div>

          {/* Mobile nav */}
          <div className="flex items-center sm:hidden space-x-1">
            {navItems.map((item) => {
              const isActive = location === item.href
              const Icon = item.icon
              return (
                <Link key={item.href} href={item.href}
                  className={cn(
                    "p-2 rounded-lg transition-colors",
                    isActive ? "bg-primary/10 text-primary" : "text-slate-600"
                  )}>
                  <Icon size={18} />
                </Link>
              )
            })}
            <Link href="/ujian"
              className={cn("p-2 rounded-lg transition-colors",
                location === "/ujian" ? "bg-indigo-500 text-white" : "text-indigo-600")}>
              <GraduationCap size={18} />
            </Link>
            <button onClick={toggleLang}
              className="p-2 rounded-lg text-base transition-colors text-slate-600 hover:bg-slate-100">
              {lang === "id" ? "🇯🇵" : "🇮🇩"}
            </button>
          </div>
        </div>
      </div>
    </nav>
  )
}
