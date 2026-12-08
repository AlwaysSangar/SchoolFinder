import { Suspense } from "react";
import type { Metadata } from "next";
import { StatisticsClient } from "@/components/charts/statistics-client";
import { StatsSkeleton } from "@/components/layout/page-loading";
import { PublicShell } from "@/components/layout/public-shell";
import { getSchoolStatistics } from "@/services/schools";

export const metadata: Metadata = {
  title: "Statistik Persebaran SMK",
  description:
    "Statistik persebaran Sekolah Menengah Kejuruan (SMK) Negeri dan Swasta per provinsi di Indonesia.",
};

async function StatisticsContent() {
  const stats = await getSchoolStatistics();
  return <StatisticsClient stats={stats} />;
}

export default function StatistikPage() {
  return (
    <PublicShell>
      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="mb-8 space-y-2">
          <p className="text-xs font-semibold tracking-wider text-primary uppercase">
            Dashboard Statistik Publik
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Statistik Persebaran SMK Indonesia
          </h1>
          <p className="max-w-2xl text-sm text-muted-foreground sm:text-base">
            Ringkasan jumlah SMK Negeri dan Swasta serta distribusi sekolah di
            berbagai provinsi langsung dari database Supabase.
          </p>
        </div>

        <Suspense fallback={<StatsSkeleton />}>
          <StatisticsContent />
        </Suspense>
      </section>
    </PublicShell>
  );
}
