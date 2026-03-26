import { useState } from "react"
import { Link, useLocation } from "wouter"
import {
  Beaker, BookOpen, Activity, Calculator, FileQuestion,
  GraduationCap, BookMarked, ShieldAlert, FlaskConical,
  Menu, X, Factory, Globe, ScanSearch, Ruler
} from "lucide-react"
import { cn } from "@/lib/utils"
import { useLang } from "@/contexts/LanguageContext"

const ALL_ITEMS = [
  { href: "/",           labelKey: "materi",    icon: BookOpen },
  { href: "/simulasi",   labelKey: "simulasi",  icon: Activity },
  { href: "/kalkulator", labelKey: "kalkulator", icon: Calculator },
  { href: "/kuis",       labelKey: "kuis",       icon: FileQuestion },
  { href: "/glosarium",  labelKey: "glosarium",  icon: BookMarked },
  { href: "/produksi",   label: "Produksi",     icon: Factory },
  { href: "/pengukuran", label: "Pengukuran",   icon: Ruler },
  { href: "/qc",         label: "QC Check",     icon: ScanSearch },
  { href: "/mekki-test", label: "めっきTest",   icon: FlaskConical },
  { href: "/safety",     label: "Safety",       icon: ShieldAlert },
  { href: "/ujian",      label: "Ujian",        icon: GraduationCap },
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

  const getLabel = (item: typeof ALL_ITEMS[0]) =>
    item.labelKey ? labelMap[item.labelKey] : item.label!

  return (
    <nav className="sticky top-0 z-50 w-full bg-white border-b border-slate-200 shadow-sm">
      <div className="max-w-screen-xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center gap-1">

        {/* Logo */}
        <Link href="/" className="flex items-center gap-2 shrink-0 mr-4">
          <div className="bg-gradient-to-br from-primary to-secondary p-1.5 rounded-xl text-white shadow-sm">
            <Beaker size={18} />
          </div>
          <span className="font-bold text-base tracking-tight text-slate-900">
            Electro<span className="text-primary">Sim</span>
          </span>
        </Link>

        {/* Desktop: all items same style */}
        <div className="hidden lg:flex items-center gap-0.5 flex-1">
          {ALL_ITEMS.map((item, i) => {
            const Icon = item.icon
            const active = isActive(item.href)
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap",
                  active
                    ? "bg-slate-100 text-slate-900 font-semibold"
                    : "text-slate-500 hover:bg-slate-50 hover:text-slate-800"
                )}
              >
                <Icon
                  size={14}
                  className={active ? "text-slate-700" : "text-slate-400"}
                />
                {getLabel(item)}
                {active && (
                  <span className="w-1.5 h-1.5 rounded-full bg-primary ml-0.5 shrink-0" />
                )}
              </Link>
            )
          })}

          <div className="flex-1" />

          {/* Language toggle */}
          <button
            onClick={() => setLang(lang === "id" ? "ja" : "id")}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium text-slate-500 hover:bg-slate-50 hover:text-slate-800 transition-all shrink-0 border border-slate-200"
          >
            <Globe size={14} className="text-slate-400" />
            {lang === "id" ? "日本語" : "Indonesia"}
          </button>
        </div>

        {/* Mobile: hamburger */}
        <div className="flex lg:hidden items-center gap-2 ml-auto">
          <button
            onClick={() => setLang(lang === "id" ? "ja" : "id")}
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-50 border border-slate-200 text-sm"
          >
            <Globe size={16} />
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
        <div className="lg:hidden border-t border-slate-100 bg-white px-4 pb-4 pt-2 grid grid-cols-2 gap-1">
          {ALL_ITEMS.map(item => {
            const Icon = item.icon
            const active = isActive(item.href)
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-medium",
                  active ? "bg-slate-100 text-slate-900 font-semibold" : "text-slate-600 hover:bg-slate-50"
                )}
              >
                <Icon size={15} className={active ? "text-slate-700" : "text-slate-400"} />
                {getLabel(item)}
              </Link>
            )
          })}
        </div>
      )}
    </nav>
  )
}
