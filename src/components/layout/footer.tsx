import Link from "next/link";
import { Logo } from "@/components/layout/logo";

export function Footer() {
  return (
    <footer className="border-t border-border/80 bg-slate-50/70">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="grid gap-8 md:grid-cols-3">
          <div className="space-y-3">
            <Logo href="/" subtitle="Direktori SMK Indonesia" />
            <p className="max-w-xs text-sm leading-relaxed text-muted-foreground">
              Platform direktori dan pencarian data Sekolah Menengah Kejuruan
              (SMK) di seluruh Indonesia secara terstruktur dan mudah diakses.
            </p>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold tracking-wider text-foreground uppercase">
              Navigasi Publik
            </h3>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <Link href="/" className="hover:text-primary">
                  Beranda
                </Link>
              </li>
              <li>
                <Link href="/sekolah" className="hover:text-primary">
                  Direktori Sekolah
                </Link>
              </li>
              <li>
                <Link href="/statistik" className="hover:text-primary">
                  Statistik Persebaran
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold tracking-wider text-foreground uppercase">
              Pengelola Data
            </h3>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <Link href="/admin/login" className="hover:text-primary">
                  Login Admin
                </Link>
              </li>
              <li>
                <Link href="/admin" className="hover:text-primary">
                  Dashboard Admin
                </Link>
              </li>
              <li>
                <Link href="/admin/import" className="hover:text-primary">
                  Import Data CSV / Excel
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-start justify-between gap-2 border-t border-border/70 pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center">
          <p>© 2026 SchoolFinder. Direktori SMK Indonesia.</p>
          <p>Dibangun dengan Next.js, Tailwind CSS, &amp; Supabase.</p>
        </div>
      </div>
    </footer>
  );
}
