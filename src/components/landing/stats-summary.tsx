import { Building, Building2, Map, School } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import type { SchoolStatisticsResult } from "@/services/schools";

export function StatsSummary({ stats }: { stats: SchoolStatisticsResult }) {
  const items = [
    {
      label: "Total SMK Terpublikasi",
      value: stats.totalSchools,
      icon: School,
    },
    {
      label: "SMK Negeri",
      value: stats.totalNegeri,
      icon: Building2,
    },
    {
      label: "SMK Swasta",
      value: stats.totalSwasta,
      icon: Building,
    },
    {
      label: "Provinsi Terdata",
      value: stats.activeProvinces,
      icon: Map,
    },
  ];

  const statusLabel = !stats.schemaReady
    ? "Menunggu migrasi tabel di Supabase"
    : stats.totalSchools === 0
      ? "Terhubung ke Supabase · Belum ada data terpublikasi"
      : "Data langsung dari Supabase";

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
          Ringkasan Data Nasional
        </p>
        <Badge variant="outline" className="text-[11px] font-normal">
          {statusLabel}
        </Badge>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.label} className="border-border/80 shadow-none">
              <CardContent className="flex items-start justify-between p-5">
                <div className="space-y-1">
                  <p className="text-xs font-medium text-muted-foreground">
                    {item.label}
                  </p>
                  <p className="text-3xl font-bold tracking-tight text-foreground">
                    {item.value.toLocaleString("id-ID")}
                  </p>
                </div>
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Icon className="h-4 w-4" />
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </section>
  );
}
