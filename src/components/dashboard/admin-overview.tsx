import Link from "next/link";
import { format } from "date-fns";
import { id as idLocale } from "date-fns/locale";
import {
  ArrowRight,
  Building,
  Building2,
  FileSpreadsheet,
  Mail,
  Map,
  Plus,
  School,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { EmptyState } from "@/components/layout/empty-state";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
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
import type { AdminSessionUser } from "@/lib/auth/admin";
import { cn } from "@/lib/utils";
import type { AdminDashboardData } from "@/services/admin";

interface AdminOverviewProps {
  admin: AdminSessionUser;
  overview: AdminDashboardData;
}

export function AdminOverview({ admin, overview }: AdminOverviewProps) {
  const stats = [
    {
      label: "Total Sekolah",
      value: overview.totalSchools,
      helper: `${overview.publishedSchools} terpublikasi · ${overview.draftSchools} draft`,
      icon: School,
    },
    {
      label: "SMK Negeri",
      value: overview.totalNegeri,
      helper: "Data dari database Supabase",
      icon: Building2,
    },
    {
      label: "SMK Swasta",
      value: overview.totalSwasta,
      helper: "Data dari database Supabase",
      icon: Building,
    },
    {
      label: "Provinsi Terdata",
      value: overview.activeProvinces,
      helper: "Berdasarkan sekolah terdaftar",
      icon: Map,
    },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Informasi Akun Admin Terautentikasi */}
      <Card className="border-indigo-200/80 bg-gradient-to-r from-indigo-50/70 via-background to-background shadow-none">
        <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <UserCheck className="h-5 w-5" />
            </div>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-semibold text-foreground">
                  {admin.fullName?.trim() || "Administrator SchoolFinder"}
                </h2>
                <Badge className="gap-1 text-[11px]">
                  <ShieldCheck className="h-3 w-3" />
                  Role: {admin.role}
                </Badge>
              </div>
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Mail className="h-3.5 w-3.5" />
                {admin.email}
              </p>
            </div>
          </div>

          <Badge variant="outline" className="w-fit bg-background text-[11px]">
            Sesi terverifikasi dari tabel profiles
          </Badge>
        </CardContent>
      </Card>

      {/* Ringkasan Statistik Riil */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.label} className="border-border/80 shadow-none">
              <CardContent className="flex items-start justify-between p-5">
                <div className="space-y-1">
                  <p className="text-xs font-medium text-muted-foreground">
                    {item.label}
                  </p>
                  <p className="text-3xl font-bold tracking-tight">
                    {item.value.toLocaleString("id-ID")}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {item.helper}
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

      {/* Aksi Cepat */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="border-border/80 shadow-none">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Building2 className="h-4 w-4 text-primary" />
              Manajemen Data Sekolah
            </CardTitle>
            <CardDescription>
              Tambah sekolah baru, ubah status publikasi, perbarui profil, atau
              hapus entri data SMK.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link
              href="/admin/sekolah"
              className={cn(buttonVariants({ variant: "default", size: "sm" }))}
            >
              <Plus className="h-4 w-4" />
              Kelola Sekolah
            </Link>
          </CardContent>
        </Card>

        <Card className="border-border/80 shadow-none">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <FileSpreadsheet className="h-4 w-4 text-primary" />
              Import Massal CSV &amp; Excel
            </CardTitle>
            <CardDescription>
              Unggah file `.csv`, `.xlsx`, atau `.xls` dengan validasi NPSN,
              deteksi duplikat, dan preview sebelum simpan.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link
              href="/admin/import"
              className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
            >
              Buka Wizard Import
              <ArrowRight className="h-4 w-4" />
            </Link>
          </CardContent>
        </Card>
      </div>

      {/* Aktivitas Import Terbaru */}
      <Card className="border-border/80 shadow-none">
        <CardHeader>
          <CardTitle className="text-base">Aktivitas Import Terbaru</CardTitle>
          <CardDescription>
            Riwayat unggahan file data sekolah terbaru dari tabel `import_logs`.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {overview.recentImportLogs.length === 0 ? (
            <EmptyState
              icon={FileSpreadsheet}
              title="Belum ada riwayat import"
              description="Riwayat import CSV atau Excel akan tercatat otomatis di sini setelah Anda melakukan proses import data pada Phase 6."
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nama File</TableHead>
                  <TableHead className="text-right">Total Baris</TableHead>
                  <TableHead className="text-right">Berhasil</TableHead>
                  <TableHead className="text-right">Gagal</TableHead>
                  <TableHead className="text-right">Waktu</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {overview.recentImportLogs.map((log) => (
                  <TableRow key={log.id}>
                    <TableCell className="font-medium">{log.filename}</TableCell>
                    <TableCell className="text-right">
                      {log.total_rows}
                    </TableCell>
                    <TableCell className="text-right font-medium text-emerald-600">
                      {log.success_rows}
                    </TableCell>
                    <TableCell className="text-right font-medium text-destructive">
                      {log.failed_rows}
                    </TableCell>
                    <TableCell className="text-right text-xs text-muted-foreground">
                      {format(new Date(log.created_at), "dd MMM yyyy, HH:mm", {
                        locale: idLocale,
                      })}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
