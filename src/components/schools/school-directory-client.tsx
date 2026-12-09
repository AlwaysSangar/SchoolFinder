"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  Database,
  RotateCcw,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import { EmptyState } from "@/components/layout/empty-state";
import { SchoolGridSkeleton } from "@/components/layout/page-loading";
import { SchoolCard } from "@/components/schools/school-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Province, Regency, School } from "@/types";

export type SortOption =
  | "name-asc"
  | "name-desc"
  | "students-desc"
  | "npsn-asc";

interface SchoolDirectoryClientProps {
  schools: School[];
  totalCount: number;
  provinces: Province[];
  regencies: Regency[];
  schemaReady: boolean;
  errorMessage: string | null;
  initialFilters: {
    q: string;
    provinceId: string;
    regencyId: string;
    status: string;
    accreditation:
      | "all"
      | "A"
      | "B"
      | "C"
      | "BELUM_TERAKREDITASI"
      | "BELUM_TERSEDIA";
    studentRange:
      | "all"
      | "under-100"
      | "100-500"
      | "501-1000"
      | "over-1000";
    sortBy: SortOption;
    page: number;
    pageSize: number;
  };
}

export function SchoolDirectoryClient({
  schools,
  totalCount,
  provinces,
  regencies,
  schemaReady,
  errorMessage,
  initialFilters,
}: SchoolDirectoryClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [searchInput, setSearchInput] = useState(initialFilters.q);

  const totalPages = Math.max(
    1,
    Math.ceil(totalCount / initialFilters.pageSize)
  );
  const safePage = Math.min(initialFilters.page, totalPages);

  function pushFilters(overrides: Partial<typeof initialFilters>) {
    const next = {
      ...initialFilters,
      ...overrides,
    };

    const params = new URLSearchParams();
    if (next.q.trim()) params.set("q", next.q.trim());
    if (next.provinceId !== "all") params.set("province", next.provinceId);
    if (next.regencyId !== "all") params.set("regency", next.regencyId);
    if (next.status !== "all") params.set("status", next.status);
    if (next.accreditation !== "all")
      params.set("accreditation", next.accreditation);
    if (next.studentRange !== "all")
      params.set("students", next.studentRange);
    if (next.sortBy !== "name-asc") params.set("sort", next.sortBy);
    if (next.page > 1) params.set("page", String(next.page));

    const qs = params.toString();
    startTransition(() => {
      router.push(qs ? `/sekolah?${qs}` : "/sekolah");
    });
  }

  function handleSearchSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    pushFilters({ q: searchInput, page: 1 });
  }

  function handleReset() {
    setSearchInput("");
    startTransition(() => {
      router.push("/sekolah");
    });
  }

    const hasActiveFilter =
    initialFilters.q.trim() !== "" ||
    initialFilters.provinceId !== "all" ||
    initialFilters.regencyId !== "all" ||
    initialFilters.status !== "all" ||
    initialFilters.accreditation !== "all" ||
    initialFilters.studentRange !== "all" ||
    initialFilters.sortBy !== "name-asc";

  return (
    <div className="space-y-6">
      {!schemaReady ? (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs text-amber-950"
        >
          <Database className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          <p className="leading-relaxed">
            Koneksi ke project Supabase <strong>schoolfinder</strong> berhasil,
            namun tabel database belum ditemukan. Jalankan file migration SQL
            pada Supabase Dashboard agar data sekolah dapat ditampilkan.
          </p>
        </div>
      ) : errorMessage ? (
        <div
          role="alert"
          className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-xs text-destructive"
        >
          Gagal memuat data sekolah: {errorMessage}
        </div>
      ) : null}

      {/* Bar Filter & Pencarian */}
      <div className="rounded-xl border border-border/80 bg-card p-4 shadow-xs">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-medium text-foreground">
            <SlidersHorizontal className="h-4 w-4 text-primary" />
            Filter &amp; Pencarian Sekolah
          </div>
          {hasActiveFilter ? (
            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={handleReset}
              disabled={isPending}
            >
              <RotateCcw className="h-3 w-3" />
              Reset Filter
            </Button>
          ) : null}
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <form
            onSubmit={handleSearchSubmit}
            className="flex gap-2 sm:col-span-2"
          >
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Cari nama sekolah atau NPSN..."
                aria-label="Cari nama sekolah atau NPSN"
                className="pl-9"
              />
            </div>
            <Button type="submit" size="sm" className="h-8" disabled={isPending}>
              Cari
            </Button>
          </form>

          <Select
            value={initialFilters.provinceId}
            onValueChange={(value) =>
              pushFilters({
                provinceId: value ?? "all",
                regencyId: "all",
                page: 1,
              })
            }
            disabled={isPending}
          >
            <SelectTrigger className="w-full" aria-label="Filter Provinsi">
              <SelectValue placeholder="Semua Provinsi">
                {(val: string | null) =>
                  val && val !== "all"
                    ? (provinces.find((p) => p.id === val)?.name ??
                      "Semua Provinsi")
                    : "Semua Provinsi"
                }
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua Provinsi</SelectItem>
              {provinces.map((prov) => (
                <SelectItem key={prov.id} value={prov.id}>
                  {prov.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={initialFilters.regencyId}
            onValueChange={(value) =>
              pushFilters({ regencyId: value ?? "all", page: 1 })
            }
            disabled={isPending || regencies.length === 0}
          >
            <SelectTrigger
              className="w-full"
              aria-label="Filter Kabupaten atau Kota"
            >
              <SelectValue placeholder="Semua Kab/Kota">
                {(val: string | null) =>
                  val && val !== "all"
                    ? (regencies.find((r) => r.id === val)?.name ??
                      "Semua Kab/Kota")
                    : "Semua Kab/Kota"
                }
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua Kab/Kota</SelectItem>
              {regencies.map((reg) => (
                <SelectItem key={reg.id} value={reg.id}>
                  {reg.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={initialFilters.accreditation}
            onValueChange={(value) =>
              pushFilters({
                accreditation:
                  (value as typeof initialFilters.accreditation) ?? "all",
                page: 1,
              })
            }
            disabled={isPending}
          >
            <SelectTrigger className="w-full" aria-label="Filter Akreditasi">
              <SelectValue placeholder="Semua Akreditasi">
                {(val: string | null) => {
                  switch (val) {
                    case "A":
                      return "Akreditasi A";
                    case "B":
                      return "Akreditasi B";
                    case "C":
                      return "Akreditasi C";
                    case "BELUM_TERAKREDITASI":
                      return "Belum Terakreditasi";
                    case "BELUM_TERSEDIA":
                      return "Belum tersedia";
                    default:
                      return "Semua Akreditasi";
                  }
                }}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua Akreditasi</SelectItem>
              <SelectItem value="A">Akreditasi A</SelectItem>
              <SelectItem value="B">Akreditasi B</SelectItem>
              <SelectItem value="C">Akreditasi C</SelectItem>
              <SelectItem value="BELUM_TERAKREDITASI">
                Belum Terakreditasi
              </SelectItem>
              <SelectItem value="BELUM_TERSEDIA">Belum tersedia</SelectItem>
            </SelectContent>
          </Select>

          <Select
            value={initialFilters.studentRange}
            onValueChange={(value) =>
              pushFilters({
                studentRange:
                  (value as typeof initialFilters.studentRange) ?? "all",
                page: 1,
              })
            }
            disabled={isPending}
          >
            <SelectTrigger
              className="w-full"
              aria-label="Filter Jumlah Peserta Didik"
            >
              <SelectValue placeholder="Semua Jumlah Siswa">
                {(val: string | null) => {
                  switch (val) {
                    case "under-100":
                      return "< 100 siswa";
                    case "100-500":
                      return "100–500 siswa";
                    case "501-1000":
                      return "501–1.000 siswa";
                    case "over-1000":
                      return "> 1.000 siswa";
                    default:
                      return "Semua Jumlah Siswa";
                  }
                }}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua Jumlah Siswa</SelectItem>
              <SelectItem value="under-100">Kurang dari 100</SelectItem>
              <SelectItem value="100-500">100–500</SelectItem>
              <SelectItem value="501-1000">501–1.000</SelectItem>
              <SelectItem value="over-1000">Lebih dari 1.000</SelectItem>
            </SelectContent>
          </Select>

          <div className="grid grid-cols-2 gap-2">
            <Select
              value={initialFilters.status}
              onValueChange={(value) =>
                pushFilters({ status: value ?? "all", page: 1 })
              }
              disabled={isPending}
            >
              <SelectTrigger className="w-full" aria-label="Filter Status">
                <SelectValue placeholder="Status">
                  {(val: string | null) =>
                    val === "Negeri" || val === "Swasta" ? val : "Semua Status"
                  }
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua Status</SelectItem>
                <SelectItem value="Negeri">Negeri</SelectItem>
                <SelectItem value="Swasta">Swasta</SelectItem>
              </SelectContent>
            </Select>

            <Select
              value={initialFilters.sortBy}
              onValueChange={(value) =>
                pushFilters({
                  sortBy: (value as SortOption) ?? "name-asc",
                  page: 1,
                })
              }
              disabled={isPending}
            >
              <SelectTrigger className="w-full" aria-label="Urutkan data">
                <SelectValue placeholder="Urutkan">
                  {(val: string | null) =>
                    val === "name-desc"
                      ? "Nama Z–A"
                      : val === "students-desc"
                        ? "Siswa Terbanyak"
                        : val === "npsn-asc"
                          ? "NPSN"
                          : "Nama A–Z"
                  }
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="name-asc">Nama A–Z</SelectItem>
                <SelectItem value="name-desc">Nama Z–A</SelectItem>
                <SelectItem value="students-desc">Siswa Terbanyak</SelectItem>
                <SelectItem value="npsn-asc">NPSN</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* Ringkasan Hasil */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
        <p>
          Menampilkan{" "}
          <strong className="font-semibold text-foreground">
            {totalCount.toLocaleString("id-ID")}
          </strong>{" "}
          sekolah terpublikasi
          {initialFilters.q.trim()
            ? ` untuk kata kunci "${initialFilters.q.trim()}"`
            : ""}
        </p>
        <Badge variant="outline" className="text-xs font-normal">
          Halaman {safePage} dari {totalPages}
        </Badge>
      </div>

      {/* Daftar Sekolah / Loading / Empty State */}
      {isPending ? (
        <SchoolGridSkeleton count={6} />
      ) : schools.length === 0 ? (
        <EmptyState
          title={
            hasActiveFilter
              ? "Sekolah tidak ditemukan"
              : "Belum ada data sekolah terpublikasi"
          }
          description={
            hasActiveFilter
              ? "Tidak ada data SMK yang sesuai dengan kata kunci atau filter wilayah yang dipilih."
              : "Data sekolah yang sudah ditambahkan dan dipublikasikan di database Supabase akan tampil di sini."
          }
          action={
            hasActiveFilter ? (
              <Button variant="outline" onClick={handleReset}>
                <RotateCcw className="h-4 w-4" />
                Reset Pencarian &amp; Filter
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {schools.map((school) => (
            <SchoolCard key={school.id} school={school} />
          ))}
        </div>
      )}

      {/* Pagination */}
      {!isPending && totalCount > 0 ? (
        <div className="flex items-center justify-between border-t border-border/70 pt-4">
          <p className="text-xs text-muted-foreground">
            Menampilkan {(safePage - 1) * initialFilters.pageSize + 1}–
            {Math.min(safePage * initialFilters.pageSize, totalCount)} dari{" "}
            {totalCount.toLocaleString("id-ID")} sekolah
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={safePage <= 1 || isPending}
              onClick={() => pushFilters({ page: Math.max(1, safePage - 1) })}
            >
              <ChevronLeft className="h-4 w-4" />
              Sebelumnya
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={safePage >= totalPages || isPending}
              onClick={() =>
                pushFilters({ page: Math.min(totalPages, safePage + 1) })
              }
            >
              Berikutnya
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
