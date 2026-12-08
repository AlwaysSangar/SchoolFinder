"use client";

import Link from "next/link";
import { ArrowRight, BarChart3 } from "lucide-react";
import {
  ProvinceBarChart,
  type ProvinceChartDatum,
} from "@/components/charts/province-bar-chart";
import { EmptyState } from "@/components/layout/empty-state";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface StatsPreviewProps {
  data: ProvinceChartDatum[];
  schemaReady: boolean;
}

export function StatsPreview({ data, schemaReady }: StatsPreviewProps) {
  return (
    <section className="border-t border-border/70 bg-slate-50/50 py-14">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid items-center gap-8 lg:grid-cols-5">
          <div className="space-y-4 lg:col-span-2">
            <p className="text-xs font-semibold tracking-wider text-primary uppercase">
              Statistik Persebaran
            </p>
            <h2 className="text-2xl font-bold tracking-tight text-foreground">
              Visualisasi persebaran sekolah per provinsi
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Grafik interaktif menampilkan perbandingan jumlah SMK Negeri dan
              Swasta di setiap provinsi langsung dari database Supabase.
            </p>
            <Link
              href="/statistik"
              className={cn(buttonVariants({ variant: "default" }), "w-fit")}
            >
              Lihat Halaman Statistik
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="lg:col-span-3">
            {data.length === 0 ? (
              <EmptyState
                icon={BarChart3}
                title={
                  schemaReady
                    ? "Data grafik statistik belum tersedia"
                    : "Menunggu inisialisasi tabel database"
                }
                description="Grafik persebaran sekolah per provinsi akan muncul otomatis setelah tersedia data SMK yang dipublikasikan."
              />
            ) : (
              <Card className="border-border/80 bg-background shadow-none">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">
                    Persebaran Sekolah per Provinsi
                  </CardTitle>
                  <CardDescription>
                    Perbandingan SMK Negeri (indigo) dan Swasta (biru muda).
                  </CardDescription>
                </CardHeader>
                <CardContent className="pt-2">
                  <ProvinceBarChart data={data.slice(0, 8)} height={260} />
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
