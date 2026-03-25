import { useState } from "react"
import { Link, useLocation } from "wouter"
import { Beaker, BookOpen, Activity, Calculator, FileQuestion, GraduationCap, BookMarked, ShieldAlert, FlaskConical, Menu, X } from "lucide-react"
import { cn } from "@/lib/utils"
import { useLang } from "@/contexts/LanguageContext"

export function Navbar() {
  const [location] = useLocation()
  const { lang, setLang, t } = useLang()
  const [mobileOpen, setMobileOpen] = useState(false)

  const navItems = [
    { href: "/",           label: t.nav.materi,     icon: BookOpen },
    { href: "/simulasi",   label: t.nav.simulasi,   icon: Activity },
    { href: "/kalkulator", label: t.nav.kalkulator,  icon: Calculator },
    { href: "/kuis",       label: t.nav.kuis,        icon: FileQuestion },
    { href: "/glosarium",  label: t.nav.glosarium,   icon: BookMarked },
  ]

  function toggleLang() {
    setLang(lang === "id" ? "ja" : "id")
  }

  const isActive = (href: string) =>
    location === href || (href === "/" && location === "/materi")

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
          <div className="hidden md:flex md:items-center md:space-x-0.5">
            {navItems.map((item) => {
              const Icon = item.icon
              const active = isActive(item.href)
              return (
                <Link key={item.href} href={item.href}
                  className={cn(
                    "px-3 py-2 rounded-xl font-medium text-sm transition-all duration-200 flex items-center gap-1.5",
                    active
                      ? "bg-primary/10 text-primary"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  )}>
                  <Icon size={14} className={active ? "text-primary" : "text-slate-400"} />
                  {item.label}
                </Link>
              )
            })}

            {/* めっきテスト */}
            <Link href="/mekki-test"
              className={cn(
                "px-3 py-2 rounded-xl font-semibold text-sm transition-all duration-200 flex items-center gap-1.5",
                location === "/mekki-test"
                  ? "bg-indigo-600 text-white shadow"
                  : "bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100"
              )}>
              <FlaskConical size={14} />
              めっきTest
            </Link>

            {/* Safety */}
            <Link href="/safety"
              className={cn(
                "px-3 py-2 rounded-xl font-semibold text-sm transition-all duration-200 flex items-center gap-1.5",
                location === "/safety"
                  ? "bg-red-600 text-white shadow"
                  : "bg-red-50 text-red-700 border border-red-200 hover:bg-red-100"
              )}>
              <ShieldAlert size={14} />
              安全/Safety
            </Link>

            {/* Ujian */}
            <Link href="/ujian"
              className={cn(
                "px-3 py-2 rounded-xl font-semibold text-sm transition-all duration-200 flex items-center gap-1.5",
                location === "/ujian"
                  ? "bg-gradient-to-r from-indigo-500 to-cyan-500 text-white shadow-lg"
                  : "bg-gradient-to-r from-indigo-500/10 to-cyan-500/10 text-indigo-600 border border-indigo-200 hover:from-indigo-500/20 hover:to-cyan-500/20"
              )}>
              <GraduationCap size={14} />
              {t.nav.ujian}
            </Link>

            {/* Language toggle */}
            <button onClick={toggleLang}
              className="ml-1 flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-600 hover:bg-slate-100 transition-all"
              title={lang === "id" ? "切り替え：日本語" : "Ganti ke Bahasa Indonesia"}>
              <span className="text-base leading-none">{lang === "id" ? "🇯🇵" : "🇮🇩"}</span>
              <span className="text-xs">{lang === "id" ? "日本語" : "Indonesia"}</span>
            </button>
          </div>

          {/* Mobile: hamburger */}
          <div className="flex items-center md:hidden gap-1">
            <button onClick={toggleLang}
              className="p-2 rounded-lg text-base transition-colors text-slate-600 hover:bg-slate-100">
              {lang === "id" ? "🇯🇵" : "🇮🇩"}
            </button>
            <button
              onClick={() => setMobileOpen(o => !o)}
              className="p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            >
              {mobileOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="md:hidden border-t border-slate-100 bg-white px-4 pb-4 pt-2 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon
            const active = isActive(item.href)
            return (
              <Link key={item.href} href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-medium transition-all",
                  active ? "bg-primary/10 text-primary" : "text-slate-700 hover:bg-slate-100"
                )}>
                <Icon size={16} /> {item.label}
              </Link>
            )
          })}
          <Link href="/mekki-test" onClick={() => setMobileOpen(false)}
            className={cn("flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all",
              location === "/mekki-test" ? "bg-indigo-600 text-white" : "text-indigo-700 bg-indigo-50"
            )}>
            <FlaskConical size={16} /> めっきテスト (Mekki Test)
          </Link>
          <Link href="/safety" onClick={() => setMobileOpen(false)}
            className={cn("flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all",
              location === "/safety" ? "bg-red-600 text-white" : "text-red-700 bg-red-50"
            )}>
            <ShieldAlert size={16} /> 安全マニュアル (Safety)
          </Link>
          <Link href="/ujian" onClick={() => setMobileOpen(false)}
            className={cn("flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all",
              location === "/ujian" ? "bg-indigo-500 text-white" : "text-indigo-600 bg-indigo-50"
            )}>
            <GraduationCap size={16} /> {t.nav.ujian}
          </Link>
        </div>
      )}
    </nav>
  )
}
