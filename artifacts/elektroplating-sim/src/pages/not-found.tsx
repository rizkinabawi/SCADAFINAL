import { Link } from "wouter";
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-slate-50">
      <div className="text-center max-w-md px-4">
        <AlertCircle className="w-16 h-16 text-primary mx-auto mb-6 opacity-80" />
        <h1 className="text-4xl font-display font-bold text-slate-900 mb-2">404</h1>
        <p className="text-xl font-semibold text-slate-700 mb-4">Halaman Tidak Ditemukan</p>
        <p className="text-slate-500 mb-8">
          Maaf, halaman simulasi atau materi yang Anda cari tidak dapat ditemukan.
        </p>
        <Link href="/">
          <Button size="lg" className="w-full sm:w-auto">
            Kembali ke Beranda
          </Button>
        </Link>
      </div>
    </div>
  );
}
