import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { School } from "lucide-react";
import { EmptyState } from "@/components/layout/empty-state";
import { PublicShell } from "@/components/layout/public-shell";
import { SchoolDetailView } from "@/components/schools/school-detail-view";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { getPublishedSchoolByNpsn } from "@/services/schools";

export const metadata: Metadata = {
  title: "Detail Sekolah",
  description: "Informasi lengkap profil Sekolah Menengah Kejuruan (SMK).",
};

function DetailSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-9 w-44" />
      <Skeleton className="h-80 w-full rounded-xl" />
    </div>
  );
}

async function SchoolDetailContent({
  params,
}: {
  params: Promise<{ npsn: string }>;
}) {
  const { npsn } = await params;
  const { school, schemaReady } = await getPublishedSchoolByNpsn(npsn);

  if (!school) {
    return (
      <EmptyState
        icon={School}
        title={
          schemaReady
            ? `Sekolah dengan NPSN ${npsn} tidak ditemukan`
            : "Tabel database belum tersedia"
        }
        description={
          schemaReady
            ? "Data sekolah belum tersedia pada direktori terpublikasi atau NPSN yang Anda cari tidak terdaftar."
            : "Jalankan file migration SQL pada Supabase Dashboard terlebih dahulu agar profil sekolah dapat diakses."
        }
        action={
          <Link
            href="/sekolah"
            className={cn(buttonVariants({ variant: "default" }))}
          >
            Kembali ke Direktori Sekolah
          </Link>
        }
      />
    );
  }

  return <SchoolDetailView school={school} />;
}

export default function SchoolDetailPage({
  params,
}: {
  params: Promise<{ npsn: string }>;
}) {
  return (
    <PublicShell>
      <section className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <Suspense fallback={<DetailSkeleton />}>
          <SchoolDetailContent params={params} />
        </Suspense>
      </section>
    </PublicShell>
  );
}
