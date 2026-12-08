
"use client";

import {
  BarChart3,
  Building,
  Building2,
  Database,
  GraduationCap,
  Map,
  School,
  Users,
} from "lucide-react";

import { ProvinceBarChart } from "@/components/charts/province-bar-chart";
import { AccreditationChart } from "@/components/charts/accreditation-chart";
import { RegencyBarChart } from "@/components/charts/regency-bar-chart";

import {
  StatusPieChart,
  type StatusChartDatum,
} from "@/components/charts/status-pie-chart";

import { EmptyState } from "@/components/layout/empty-state";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import type { SchoolStatisticsResult } from "@/services/schools";

export function StatisticsClient({
  stats,
}: {
  stats: SchoolStatisticsResult;
}) {
  const unknownStatusCount = Math.max(
    0,
    stats.totalSchools - (stats.totalNegeri + stats.totalSwasta)
  );

  const statusData: StatusChartDatum[] =
    stats.totalSchools > 0
      ? [
          { name: "SMK Negeri", value: stats.totalNegeri },
          { name: "SMK Swasta", value: stats.totalSwasta },
          ...(unknownStatusCount > 0
            ? [
                {
                  name: "Status Belum Tersedia",
                  value: unknownStatusCount,
                },
              ]
            : []),
        ]
      : [];

  const kpiCards = [
    {
      label: "Total SMK",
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
    {
      label: "Kabupaten/Kota",
      value: stats.activeRegencies,
      icon: GraduationCap,
    },
    {
      label: "Total Peserta Didik",
      value: stats.totalStudents,
      icon: Users,
    },
  ];

  const formatNumber = (value: number | null) =>
    (value ?? 0).toLocaleString("id-ID");

  return (
    <div className="space-y-6">
      {!stats.schemaReady && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs text-amber-950"
        >
          <Database className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          <p className="leading-relaxed">
            Terhubung ke project Supabase <strong>schoolfinder</strong>, namun
            tabel database belum tersedia. Jalankan migration SQL di Supabase
            Dashboard untuk mengaktifkan statistik data.
          </p>
        </div>
      )}

      {/* KPI Ringkasan */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {kpiCards.map((item) => {
          const Icon = item.icon;

          return (
            <Card key={item.label} className="border-border/80 shadow-none">
              <CardContent className="flex items-start justify-between p-5">
                <div className="space-y-1">
                  <p className="text-xs font-medium text-muted-foreground">
                    {item.label}
                  </p>

                  <p className="text-3xl font-bold tracking-tight">
                    {formatNumber(item.value)}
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

      {stats.totalSchools === 0 ? (
        <EmptyState
          icon={BarChart3}
          title="Belum ada data statistik tersedia"
          description="Grafik persebaran dan perbandingan SMK akan tampil otomatis setelah data sekolah tersedia dan dipublikasikan di database Supabase."
        />
      ) : (
        <>
          {/* Grafik Provinsi dan Status */}
          <div className="grid gap-6 lg:grid-cols-5">
            <Card className="border-border/80 shadow-none lg:col-span-3">
              <CardHeader>
                <CardTitle className="text-base">
                  Persebaran Sekolah per Provinsi
                </CardTitle>
                <CardDescription>
                  Perbandingan jumlah SMK Negeri dan Swasta berdasarkan provinsi.
                </CardDescription>
              </CardHeader>

              <CardContent>
                <ProvinceBarChart data={stats.byProvince} height={320} />
              </CardContent>
            </Card>

            <Card className="border-border/80 shadow-none lg:col-span-2">
              <CardHeader>
                <CardTitle className="text-base">
                  Perbandingan Negeri &amp; Swasta
                </CardTitle>
                <CardDescription>
                  Proporsi status kepemilikan sekolah yang telah dipublikasikan.
                </CardDescription>
              </CardHeader>

              <CardContent>
                <StatusPieChart data={statusData} height={320} />
              </CardContent>
            </Card>
          </div>

          {/* Grafik Akreditasi */}
          <Card className="border-border/80 shadow-none">
            <CardHeader>
              <CardTitle className="text-base">
                Distribusi Akreditasi SMK
              </CardTitle>
              <CardDescription>
                Jumlah sekolah berdasarkan kategori akreditasi yang tercatat.
              </CardDescription>
            </CardHeader>

            <CardContent>
              <AccreditationChart
                data={stats.byAccreditation}
                height={340}
              />
            </CardContent>
          </Card>

          {/* Grafik Kabupaten/Kota */}
          <Card className="border-border/80 shadow-none">
            <CardHeader>
              <CardTitle className="text-base">
                10 Kabupaten/Kota dengan SMK Terbanyak
              </CardTitle>
              <CardDescription>
                Wilayah dengan jumlah SMK Negeri dan Swasta terbanyak.
              </CardDescription>
            </CardHeader>

            <CardContent>
              <RegencyBarChart data={stats.byRegency} height={380} />
            </CardContent>
          </Card>

          {/* Tabel Provinsi */}
          <Card className="border-border/80 shadow-none">
            <CardHeader>
              <CardTitle className="text-base">
                Ringkasan Data per Provinsi
              </CardTitle>
              <CardDescription>
                Rincian jumlah SMK Negeri dan Swasta berdasarkan provinsi.
              </CardDescription>
            </CardHeader>

            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Provinsi</TableHead>
                      <TableHead className="text-right">SMK Negeri</TableHead>
                      <TableHead className="text-right">SMK Swasta</TableHead>
                      <TableHead className="text-right">Total</TableHead>
                    </TableRow>
                  </TableHeader>

                  <TableBody>
                    {stats.byProvince.map((row) => (
                      <TableRow key={row.province}>
                        <TableCell className="font-medium">
                          {row.province}
                        </TableCell>

                        <TableCell className="text-right">
                          {formatNumber(row.negeri)}
                        </TableCell>

                        <TableCell className="text-right">
                          {formatNumber(row.swasta)}
                        </TableCell>

                        <TableCell className="text-right font-semibold">
                          {formatNumber(row.total)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>

          {/* Tabel Kabupaten/Kota */}
          <Card className="border-border/80 shadow-none">
            <CardHeader>
              <CardTitle className="text-base">
                Ringkasan Data Kabupaten/Kota
              </CardTitle>
              <CardDescription>
                10 wilayah dengan jumlah SMK terbanyak.
              </CardDescription>
            </CardHeader>

            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Kabupaten/Kota</TableHead>
                      <TableHead className="text-right">SMK Negeri</TableHead>
                      <TableHead className="text-right">SMK Swasta</TableHead>
                      <TableHead className="text-right">Total</TableHead>
                    </TableRow>
                  </TableHeader>

                  <TableBody>
                    {stats.byRegency.slice(0, 10).map((row) => (
                      <TableRow key={row.regency}>
                        <TableCell className="font-medium">
                          {row.regency}
                        </TableCell>

                        <TableCell className="text-right">
                          {formatNumber(row.negeri)}
                        </TableCell>

                        <TableCell className="text-right">
                          {formatNumber(row.swasta)}
                        </TableCell>

                        <TableCell className="text-right font-semibold">
                          {formatNumber(row.total)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>

          {/* Informasi Kelengkapan Data */}
          <p className="text-xs text-muted-foreground">
            Total peserta didik dihitung dari{" "}
            <strong>
              {formatNumber(stats.schoolsWithStudentCount)}
            </strong>{" "}
            sekolah yang memiliki data jumlah peserta didik.
          </p>
        </>
      )}
    </div>
  );
}
