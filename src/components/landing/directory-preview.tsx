import Link from "next/link";
import { ArrowRight, Building2 } from "lucide-react";
import { EmptyState } from "@/components/layout/empty-state";
import { SchoolCard } from "@/components/schools/school-card";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { School } from "@/types";

interface DirectoryPreviewProps {
  schools: School[];
  schemaReady: boolean;
}

export function DirectoryPreview({
  schools,
  schemaReady,
}: DirectoryPreviewProps) {
  return (
    <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="space-y-2">
          <p className="text-xs font-semibold tracking-wider text-primary uppercase">
            Direktori Sekolah
          </p>
          <h2 className="text-2xl font-bold tracking-tight text-foreground">
            Daftar SMK Terpublikasi Terbaru
          </h2>
          <p className="text-sm text-muted-foreground">
            Menampilkan data sekolah yang sudah diverifikasi dan dipublikasikan
            dari database SchoolFinder.
          </p>
        </div>

        <Link
          href="/sekolah"
          className={cn(buttonVariants({ variant: "outline" }), "w-fit")}
        >
          Buka Direktori Lengkap
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      <div className="mt-7">
        {schools.length === 0 ? (
          <EmptyState
            icon={Building2}
            title={
              schemaReady
                ? "Belum ada sekolah yang dipublikasikan"
                : "Tabel database belum disiapkan"
            }
            description={
              schemaReady
                ? "Data SMK yang sudah ditambahkan dan dipublikasikan oleh admin akan tampil otomatis di sini."
                : "Jalankan file SQL migration di Supabase Dashboard untuk mulai menyimpan dan menampilkan data sekolah."
            }
            action={
              <Link
                href="/sekolah"
                className={cn(buttonVariants({ variant: "outline" }))}
              >
                Lihat Halaman Direktori
              </Link>
            }
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {schools.map((school) => (
              <SchoolCard key={school.id} school={school} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
