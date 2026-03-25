import { Link, useLocation } from "wouter"
import { Beaker, BookOpen, Activity, Calculator, FileQuestion } from "lucide-react"
import { cn } from "@/lib/utils"

export function Navbar() {
  const [location] = useLocation()

  const navItems = [
    { href: "/", label: "Materi", icon: BookOpen },
    { href: "/simulasi", label: "Simulasi", icon: Activity },
    { href: "/kalkulator", label: "Kalkulator", icon: Calculator },
    { href: "/kuis", label: "Kuis", icon: FileQuestion },
  ]

  return (
    <nav className="sticky top-0 z-50 w-full border-b border-white/20 bg-white/70 backdrop-blur-lg shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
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

          <div className="hidden sm:flex sm:items-center sm:space-x-1">
            {navItems.map((item) => {
              const isActive = location === item.href
              const Icon = item.icon
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "px-4 py-2 rounded-xl font-medium text-sm transition-all duration-200 flex items-center gap-2",
                    isActive
                      ? "bg-primary/10 text-primary"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  )}
                >
                  <Icon size={16} className={isActive ? "text-primary" : "text-slate-400"} />
                  {item.label}
                </Link>
              )
            })}
          </div>

          {/* Mobile menu simple version - in full app would use a sheet/drawer */}
          <div className="flex items-center sm:hidden space-x-2">
            {navItems.map((item) => {
              const isActive = location === item.href
              const Icon = item.icon
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "p-2 rounded-lg transition-colors",
                    isActive ? "bg-primary/10 text-primary" : "text-slate-600"
                  )}
                >
                  <Icon size={20} />
                </Link>
              )
            })}
          </div>
        </div>
      </div>
    </nav>
  )
}
