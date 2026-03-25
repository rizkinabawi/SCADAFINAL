import { useState } from "react"
import { Link, useLocation } from "wouter"
import { Beaker, BookOpen, Activity, Calculator, FileQuestion, GraduationCap, BookMarked, ShieldAlert, FlaskConical, Menu, X, Factory } from "lucide-react"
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

  const specialItems = [
    { href: "/produksi",   label: "Produksi",     icon: Factory,    color: "emerald" },
    { href: "/mekki-test", label: "めっきTest",   icon: FlaskConical, color: "indigo" },
    { href: "/safety",     label: "安全/Safety",  icon: ShieldAlert, color: "red" },
    { href: "/ujian",      label: t.nav.ujian,    icon: GraduationCap, color: "violet" },
  ]

  const colorMap: Record<string, { active: string; idle: string }> = {
    emerald: { active: "bg-emerald-600 text-white", idle: "bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100" },
    indigo:  { active: "bg-indigo-600 text-white",  idle: "bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100" },
    red:     { active: "bg-red-600 text-white",     idle: "bg-red-50 text-red-700 border border-red-200 hover:bg-red-100" },
    violet:  { active: "bg-violet-600 text-white",  idle: "bg-violet-50 text-violet-700 border border-violet-200 hover:bg-violet-100" },
  }

  function toggleLang() {
    setLang(lang === "id" ? "ja" : "id")
  }

  const isActive = (href: string) =>
    location === href || (href === "/" && location === "/materi")

  return (
    <nav className="sticky top-0 z-50 w-full border-b border-slate-200 bg-white/80 backdrop-blur-lg shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-14">
          {/* Logo */}
          <div className="flex items-center">
            <Link href="/" className="flex items-center gap-2 group">
              <div className="bg-gradient-to-br from-primary to-secondary p-1.5 rounded-xl text-white shadow group-hover:scale-105 transition-transform">
                <Beaker size={20} />
              </div>
              <span className="font-display font-bold text-lg tracking-tight text-slate-800">
                Electro<span className="text-primary">Sim</span>
              </span>
            </Link>
          </div>

          {/* Desktop nav */}
          <div className="hidden lg:flex lg:items-center lg:gap-0.5">
            {navItems.map((item) => {
              const Icon = item.icon
              const active = isActive(item.href)
              return (
                <Link key={item.href} href={item.href}
                  className={cn(
                    "px-3 py-1.5 rounded-lg font-medium text-sm transition-all flex items-center gap-1.5",
                    active ? "bg-primary/10 text-primary" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  )}>
                  <Icon size={14} className={active ? "text-primary" : "text-slate-400"} />
                  {item.label}
                </Link>
              )
            })}

            <div className="w-px h-5 bg-slate-200 mx-1.5" />

            {specialItems.map((item) => {
              const Icon = item.icon
              const active = location === item.href
              const colors = colorMap[item.color]
              return (
                <Link key={item.href} href={item.href}
                  className={cn(
                    "px-3 py-1.5 rounded-lg font-semibold text-sm transition-all flex items-center gap-1.5",
                    active ? colors.active : colors.idle
                  )}>
                  <Icon size={13} />
                  {item.label}
                </Link>
              )
            })}

            <div className="w-px h-5 bg-slate-200 mx-1.5" />

            <button onClick={toggleLang}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-sm font-medium text-slate-600 hover:bg-slate-100 transition-all"
              title={lang === "id" ? "日本語に切替" : "Ganti ke Indonesia"}>
              <span>{lang === "id" ? "🇯🇵" : "🇮🇩"}</span>
              <span className="text-xs">{lang === "id" ? "JP" : "ID"}</span>
            </button>
          </div>

          {/* Mobile */}
          <div className="flex items-center lg:hidden gap-1">
            <button onClick={toggleLang} className="p-2 rounded-lg text-slate-600 hover:bg-slate-100">
              {lang === "id" ? "🇯🇵" : "🇮🇩"}
            </button>
            <button onClick={() => setMobileOpen(o => !o)} className="p-2 rounded-lg text-slate-600 hover:bg-slate-100">
              {mobileOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-slate-100 bg-white px-4 pb-4 pt-2 space-y-1">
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
          <div className="pt-1 border-t border-slate-100 space-y-1">
            {specialItems.map((item) => {
              const Icon = item.icon
              const active = location === item.href
              const colors = colorMap[item.color]
              return (
                <Link key={item.href} href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={cn("flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all",
                    active ? colors.active : colors.idle
                  )}>
                  <Icon size={16} /> {item.label}
                </Link>
              )
            })}
          </div>
        </div>
      )}
    </nav>
  )
}
