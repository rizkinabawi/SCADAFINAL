import { useState } from "react"
import { Link, useLocation } from "wouter"
import {
  Beaker, BookOpen, Activity, Calculator, FileQuestion,
  GraduationCap, BookMarked, ShieldAlert, FlaskConical,
  Menu, X, Factory
} from "lucide-react"
import { cn } from "@/lib/utils"
import { useLang } from "@/contexts/LanguageContext"

const NAV_ITEMS = [
  { href: "/",           labelKey: "materi",    icon: BookOpen },
  { href: "/simulasi",   labelKey: "simulasi",  icon: Activity },
  { href: "/kalkulator", labelKey: "kalkulator", icon: Calculator },
  { href: "/kuis",       labelKey: "kuis",       icon: FileQuestion },
  { href: "/glosarium",  labelKey: "glosarium",  icon: BookMarked },
]

const BADGE_ITEMS = [
  { href: "/produksi",   label: "Produksi",   icon: Factory,      bg: "bg-emerald-500", text: "text-white", activeBg: "bg-emerald-600" },
  { href: "/mekki-test", label: "めっきTest",  icon: FlaskConical, bg: "bg-indigo-500",  text: "text-white", activeBg: "bg-indigo-600" },
  { href: "/safety",     label: "Safety",     icon: ShieldAlert,  bg: "bg-rose-500",    text: "text-white", activeBg: "bg-rose-600" },
  { href: "/ujian",      label: "Ujian",      icon: GraduationCap, bg: "bg-violet-500", text: "text-white", activeBg: "bg-violet-600" },
]

export function Navbar() {
  const [location] = useLocation()
  const { lang, setLang, t } = useLang()
  const [mobileOpen, setMobileOpen] = useState(false)

  const labelMap: Record<string, string> = {
    materi: t.nav.materi,
    simulasi: t.nav.simulasi,
    kalkulator: t.nav.kalkulator,
    kuis: t.nav.kuis,
    glosarium: t.nav.glosarium,
  }

  const isActive = (href: string) =>
    location === href || (href === "/" && location === "/materi")

  return (
    <nav className="sticky top-0 z-50 w-full bg-white border-b border-slate-200 shadow-sm">
      <div className="max-w-screen-xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center gap-4">

        {/* Logo */}
        <Link href="/" className="flex items-center gap-2 shrink-0 mr-2">
          <div className="bg-gradient-to-br from-primary to-secondary p-1.5 rounded-xl text-white shadow-sm">
            <Beaker size={18} />
          </div>
          <span className="font-bold text-base tracking-tight text-slate-900">
            Electro<span className="text-primary">Sim</span>
          </span>
        </Link>

        {/* ── Desktop nav ── */}
        <div className="hidden lg:flex items-center gap-0.5 flex-1">

          {/* Regular items */}
          {NAV_ITEMS.map(item => {
            const Icon = item.icon
            const active = isActive(item.href)
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap",
                  active
                    ? "bg-primary/10 text-primary"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                )}
              >
                <Icon size={14} />
                {labelMap[item.labelKey]}
              </Link>
            )
          })}

          {/* Divider */}
          <div className="w-px h-5 bg-slate-200 mx-2 shrink-0" />

          {/* Badge items — all same pill style */}
          {BADGE_ITEMS.map(item => {
            const Icon = item.icon
            const active = location === item.href
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold transition-opacity whitespace-nowrap",
                  item.text,
                  active ? item.activeBg : item.bg,
                  !active && "opacity-85 hover:opacity-100"
                )}
              >
                <Icon size={14} />
                {item.label}
              </Link>
            )
          })}

          <div className="flex-1" />

          {/* Lang toggle */}
          <button
            onClick={() => setLang(lang === "id" ? "ja" : "id")}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-sm text-slate-600 hover:bg-slate-50 transition-colors shrink-0"
          >
            <span>{lang === "id" ? "🇯🇵" : "🇮🇩"}</span>
            <span className="text-xs font-medium">{lang === "id" ? "日本語" : "Indonesia"}</span>
          </button>
        </div>

        {/* ── Mobile ── */}
        <div className="flex lg:hidden items-center gap-2 ml-auto">
          <button
            onClick={() => setLang(lang === "id" ? "ja" : "id")}
            className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 text-base"
          >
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

      {/* Mobile dropdown */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-slate-100 bg-white px-4 pb-4 pt-2 space-y-1">
          {NAV_ITEMS.map(item => {
            const Icon = item.icon
            const active = isActive(item.href)
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-medium",
                  active ? "bg-primary/10 text-primary" : "text-slate-700 hover:bg-slate-100"
                )}
              >
                <Icon size={16} />{labelMap[item.labelKey]}
              </Link>
            )
          })}
          <div className="pt-1 border-t border-slate-100 grid grid-cols-2 gap-1.5">
            {BADGE_ITEMS.map(item => {
              const Icon = item.icon
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-sm font-semibold",
                    item.text, item.bg
                  )}
                >
                  <Icon size={15} />{item.label}
                </Link>
              )
            })}
          </div>
        </div>
      )}
    </nav>
  )
}
