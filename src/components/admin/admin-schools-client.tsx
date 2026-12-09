"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  CheckCircle2,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Database,
  Eye,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import {
  bulkSchoolAction,
  createSchoolAction,
  deleteSchoolAction,
  updateSchoolAction,
  type ActionResult,
} from "@/app/admin/sekolah/actions";
import { DeleteSchoolDialog } from "@/components/admin/delete-school-dialog";
import { SchoolFormDialog } from "@/components/admin/school-form-dialog";
import { EmptyState } from "@/components/layout/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import type { SchoolFormValues } from "@/lib/validations/school";
import type { Province, Regency, School } from "@/types";

interface AdminSchoolsClientProps {
  schools: School[];
  totalCount: number;
  provinces: Province[];
  regencies: Regency[];
  errorMessage: string | null;
  initialFilters: {
    q: string;
    provinceId: string;
    regencyId: string;
    status: string;
    publishStatus: string;
    page: number;
    pageSize: number;
  };
}

function AdminTableSkeleton() {
  return (
    <Card className="border-border/80 shadow-none">
      <CardContent className="space-y-3 p-4">
        {Array.from({ length: 6 }).map((_, index) => (
          <Skeleton key={index} className="h-10 w-full rounded-md" />
        ))}
      </CardContent>
    </Card>
  );
}

export function AdminSchoolsClient({
  schools,
  totalCount,
  provinces,
  regencies,
  errorMessage,
  initialFilters,
}: AdminSchoolsClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [searchInput, setSearchInput] = useState(initialFilters.q);

  const [formOpen, setFormOpen] = useState(false);
  const [editingSchool, setEditingSchool] = useState<School | null>(null);
  const [deletingSchool, setDeletingSchool] = useState<School | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [selectedSchoolIds, setSelectedSchoolIds] = useState<string[]>([]);
  const [isBulkLoading, setIsBulkLoading] = useState(false);
  const [bulkActionType, setBulkActionType] = useState<
    "publish" | "draft" | "delete" | null
  >(null);

  const allSchoolsSelected =
    schools.length > 0 &&
    schools.every((school) => selectedSchoolIds.includes(school.id));

  useEffect(() => {
    setSelectedSchoolIds([]);
  }, [
    initialFilters.page,
    initialFilters.q,
    initialFilters.provinceId,
    initialFilters.regencyId,
    initialFilters.status,
    initialFilters.publishStatus,
  ]);

  const filteredFilterRegencies = useMemo(() => {
    if (initialFilters.provinceId === "all") return regencies;
    return regencies.filter((r) => r.province_id === initialFilters.provinceId);
  }, [regencies, initialFilters.provinceId]);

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
    if (next.publishStatus !== "all") params.set("publish", next.publishStatus);
    if (next.pageSize !== 10) {
      params.set("pageSize", String(next.pageSize));
    }

    const qs = params.toString();
    startTransition(() => {
      router.push(qs ? `/admin/sekolah?${qs}` : "/admin/sekolah");
    });
  }

  function handleSearchSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    pushFilters({ q: searchInput, page: 1 });
  }

  function handleResetFilters() {
    setSearchInput("");
    startTransition(() => {
      router.push("/admin/sekolah");
    });
  }

  const hasActiveFilter =
    initialFilters.q.trim() !== "" ||
    initialFilters.provinceId !== "all" ||
    initialFilters.regencyId !== "all" ||
    initialFilters.status !== "all" ||
    initialFilters.publishStatus !== "all";

  async function handleSaveSchool(
    values: SchoolFormValues
  ): Promise<ActionResult> {
    const result = editingSchool
      ? await updateSchoolAction(editingSchool.id, values)
      : await createSchoolAction(values);

    if (result.success) {
      toast.success(
        editingSchool ? "Sekolah diperbarui" : "Sekolah ditambahkan",
        { description: result.message }
      );
      setFormOpen(false);
      setEditingSchool(null);
      router.refresh();
    } else {
      toast.error("Operasi gagal", { description: result.message });
    }

    return result;
  }

  async function handleConfirmDelete() {
    if (!deletingSchool || isDeleting) return;
    setIsDeleting(true);

    try {
      const result = await deleteSchoolAction(deletingSchool.id);
      if (result.success) {
        toast.success("Sekolah dihapus", { description: result.message });
        setDeletingSchool(null);
        router.refresh();
      } else {
        toast.error("Gagal menghapus sekolah", { description: result.message });
      }
    } finally {
      setIsDeleting(false);
    }
  }


function handleToggleSchool(schoolId: string) {
  setSelectedSchoolIds((current) =>
    current.includes(schoolId)
      ? current.filter((id) => id !== schoolId)
      : current.length < 1000
        ? [...current, schoolId]
        : current
  );
}

function handleToggleAllSchools() {
  setSelectedSchoolIds(
    allSchoolsSelected ? [] : schools.map((school) => school.id)
  );
}

async function handleBulkAction(
  action: "publish" | "draft" | "delete"
) {
  if (selectedSchoolIds.length === 0 || isBulkLoading) return;

  setBulkActionType(action);
}
async function executeBulkAction() {
  if (!bulkActionType || selectedSchoolIds.length === 0) return;

  const action = bulkActionType;

  setIsBulkLoading(true);

  try {
    const result = await bulkSchoolAction(selectedSchoolIds, action);

    if (result.success) {
      toast.success("Aksi berhasil", {
        description: result.message,
      });

      setSelectedSchoolIds([]);
      setBulkActionType(null);
      router.refresh();
    } else {
      toast.error("Aksi gagal", {
        description: result.message,
      });
    }
  } catch {
    toast.error("Terjadi kesalahan saat menjalankan aksi.");
  } finally {
    setIsBulkLoading(false);
  }
}


  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {provinces.length === 0 ? (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs text-amber-950"
        >
          <Database className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          <p className="leading-relaxed">
            Tabel <strong>provinces</strong> dan <strong>regencies</strong> di
            Supabase saat ini masih kosong (0 baris). Isi data provinsi dan
            kabupaten/kota terlebih dahulu di Supabase agar Anda dapat memilih
            wilayah saat menambahkan data sekolah.
          </p>
        </div>
      ) : null}

      {errorMessage ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-xs text-destructive"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>Gagal memuat data sekolah dari Supabase: {errorMessage}</span>
        </div>
      ) : null}

      {/* Header Aksi & Filter */}
      <div className="space-y-3 rounded-xl border border-border/80 bg-card p-4 shadow-xs">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <form
            onSubmit={handleSearchSubmit}
            className="flex flex-1 gap-2 sm:max-w-md"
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

          <div className="flex flex-wrap items-center gap-2">
            {hasActiveFilter ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleResetFilters}
                disabled={isPending}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Filter
              </Button>
            ) : null}

            <Button
              type="button"
              onClick={() => {
                setEditingSchool(null);
                setFormOpen(true);
              }}
            >
              <Plus className="h-4 w-4" />
              Tambah Sekolah
            </Button>
          </div>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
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
            disabled={isPending || filteredFilterRegencies.length === 0}
          >
            <SelectTrigger
              className="w-full"
              aria-label="Filter Kabupaten atau Kota"
            >
              <SelectValue placeholder="Semua Kab/Kota">
                {(val: string | null) =>
                  val && val !== "all"
                    ? (filteredFilterRegencies.find((r) => r.id === val)
                        ?.name ?? "Semua Kab/Kota")
                    : "Semua Kab/Kota"
                }
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua Kab/Kota</SelectItem>
              {filteredFilterRegencies.map((reg) => (
                <SelectItem key={reg.id} value={reg.id}>
                  {reg.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={initialFilters.status}
            onValueChange={(value) =>
              pushFilters({ status: value ?? "all", page: 1 })
            }
            disabled={isPending}
          >
            <SelectTrigger className="w-full" aria-label="Filter Status">
              <SelectValue placeholder="Semua Status">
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
            value={initialFilters.publishStatus}
            onValueChange={(value) =>
              pushFilters({ publishStatus: value ?? "all", page: 1 })
            }
            disabled={isPending}
          >
            <SelectTrigger className="w-full" aria-label="Filter Publikasi">
              <SelectValue placeholder="Semua Publikasi">
                {(val: string | null) =>
                  val === "published"
                    ? "Terpublikasi"
                    : val === "draft"
                      ? "Draft"
                      : "Semua Publikasi"
                }
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua Publikasi</SelectItem>
              <SelectItem value="published">Terpublikasi</SelectItem>
              <SelectItem value="draft">Draft</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Ringkasan */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <p>
          Menampilkan{" "}
          <strong className="font-semibold text-foreground">
            {totalCount.toLocaleString("id-ID")}
          </strong>{" "}
          data sekolah dari database
        </p>
        <Badge variant="outline" className="text-[11px] font-normal">
          Halaman {safePage} dari {totalPages}
        </Badge>
      </div>
      
    {schools.length > 0 && !isPending ? (
      <div className="flex flex-col gap-3 rounded-xl border border-border/80 bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={allSchoolsSelected}
            onChange={handleToggleAllSchools}
            aria-label="Pilih semua sekolah di halaman ini"
            className="h-4 w-4 accent-primary"
          />
          <span>Pilih semua di halaman ini</span>
          <Badge variant="secondary">
            {selectedSchoolIds.length} dipilih
          </Badge>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="outline"
            disabled={selectedSchoolIds.length === 0 || isBulkLoading}
            onClick={() => handleBulkAction("publish")}
          >
            Publikasikan
          </Button>

          <Button
            size="sm"
            variant="outline"
            disabled={selectedSchoolIds.length === 0 || isBulkLoading}
            onClick={() => handleBulkAction("draft")}
          >
            Jadikan Draft
          </Button>

          <Button
            size="sm"
            variant="destructive"
            disabled={selectedSchoolIds.length === 0 || isBulkLoading}
            onClick={() => handleBulkAction("delete")}
          >
            <Trash2 className="h-4 w-4" />
            Hapus
          </Button>
        </div>
      </div>
    ) : null}

      {/* Tabel / Loading / Empty State */}
      {isPending ? (
        <AdminTableSkeleton />
      ) : schools.length === 0 ? (
        <EmptyState
          title={
            hasActiveFilter
              ? "Sekolah tidak ditemukan"
              : "Belum ada data sekolah di database"
          }
          description={
            hasActiveFilter
              ? "Tidak ada data SMK yang sesuai dengan kata kunci atau filter yang dipilih."
              : "Klik tombol Tambah Sekolah untuk menambahkan data SMK pertama ke Supabase."
          }
          action={
            hasActiveFilter ? (
              <Button variant="outline" onClick={handleResetFilters}>
                <RotateCcw className="h-4 w-4" />
                Reset Filter
              </Button>
            ) : (
              <Button
                onClick={() => {
                  setEditingSchool(null);
                  setFormOpen(true);
                }}
              >
                <Plus className="h-4 w-4" />
                Tambah Sekolah
              </Button>
            )
          }
        />
      ) : (
        <Card className="border-border/80 shadow-none">
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-10">
                    <input
                      type="checkbox"
                      checked={allSchoolsSelected}
                      onChange={handleToggleAllSchools}
                      aria-label="Pilih semua sekolah di halaman ini"
                      className="h-4 w-4 accent-primary"
                    />
                  </TableHead>
                  <TableHead>NPSN</TableHead>
                  <TableHead>Nama Sekolah</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Provinsi &amp; Kab/Kota</TableHead>
                  <TableHead className="text-right">Peserta Didik</TableHead>
                  <TableHead>Publikasi</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {schools.map((school) => (
                  <TableRow key={school.id}>
                    <TableCell>
                      <input
                        type="checkbox"
                        checked={selectedSchoolIds.includes(school.id)}
                        onChange={() => handleToggleSchool(school.id)}
                        aria-label={`Pilih ${school.name}`}
                        className="h-4 w-4 accent-primary"
                      />
                    </TableCell>
                    <TableCell className="font-mono text-xs">
                      {school.npsn}
                    </TableCell>
                    <TableCell>
                      <div className="font-medium text-foreground">
                        {school.name}
                      </div>
                      {school.accreditation ? (
                        <span className="text-[11px] text-muted-foreground">
                          Akreditasi: {school.accreditation}
                        </span>
                      ) : null}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          school.status === "Negeri" ? "default" : "secondary"
                        }
                      >
                        {school.status ?? "Belum tersedia"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      <div className="font-medium text-foreground">
                        {school.province?.name ?? "Belum tersedia"}
                      </div>
                      <div>{school.regency?.name ?? "Belum tersedia"}</div>
                    </TableCell>
                    <TableCell className="text-right text-xs">
                      {school.student_count !== null
                        ? school.student_count.toLocaleString("id-ID")
                        : "Belum tersedia"}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={
                          school.is_published
                            ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                            : "border-slate-200 bg-slate-100 text-slate-700"
                        }
                      >
                        {school.is_published ? "Terpublikasi" : "Draft"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-1">
                        {school.is_published ? (
                          <Link
                            href={`/sekolah/${school.npsn}`}
                            className={cn(
                              buttonVariants({ variant: "ghost", size: "icon-xs" })
                            )}
                            aria-label={`Lihat detail ${school.name}`}
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </Link>
                        ) : null}
                        <Button
                          variant="ghost"
                          size="icon-xs"
                          onClick={() => {
                            setEditingSchool(school);
                            setFormOpen(true);
                          }}
                          aria-label={`Edit ${school.name}`}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-xs"
                          className="text-destructive hover:text-destructive"
                          onClick={() => setDeletingSchool(school)}
                          aria-label={`Hapus ${school.name}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Pagination */}
      {!isPending && totalCount > 0 ? (
        <div className="flex flex-col items-start justify-between gap-2 text-xs text-muted-foreground sm:flex-row sm:items-center">
          <p>
            Menampilkan {(safePage - 1) * initialFilters.pageSize + 1}–
            {Math.min(safePage * initialFilters.pageSize, totalCount)} dari{" "}
            {totalCount.toLocaleString("id-ID")} entri
          </p>
          <div className="flex flex-wrap items-center gap-2">
          <span className="whitespace-nowrap">Tampilkan</span>
          
          <Select
            value={String(initialFilters.pageSize)}
            onValueChange={(value) =>
              pushFilters({
                pageSize: Number(value),
                page: 1,
              })
            }
            disabled={isPending}
          >
            <SelectTrigger className="w-[110px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="10">10 data</SelectItem>
              <SelectItem value="20">20 data</SelectItem>
              <SelectItem value="50">50 data</SelectItem>
              <SelectItem value="100">100 data</SelectItem>
              <SelectItem value="500">500 data</SelectItem>
              <SelectItem value="1000">1000 data</SelectItem>
            </SelectContent>
          </Select>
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

      <SchoolFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        editingSchool={editingSchool}
        provinces={provinces}
        regencies={regencies}
        onSave={handleSaveSchool}
      />

      <DeleteSchoolDialog
        school={deletingSchool}
        isDeleting={isDeleting}
        onOpenChange={(open) => {
          if (!open) setDeletingSchool(null);
        }}
        onConfirm={handleConfirmDelete}
      />
        <AlertDialog
    open={bulkActionType !== null}
    onOpenChange={(open) => {
      if (!open && !isBulkLoading) {
        setBulkActionType(null);
      }
    }}
  >
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogMedia>
          {bulkActionType === "delete" ? (
            <Trash2 className="h-6 w-6 text-destructive" />
          ) : (
            <CheckCircle2 className="h-6 w-6 text-primary" />
          )}
        </AlertDialogMedia>

        <AlertDialogTitle>
          {bulkActionType === "publish"
            ? "Publikasikan Sekolah?"
            : bulkActionType === "draft"
              ? "Jadikan Sekolah sebagai Draft?"
              : "Hapus Sekolah?"}
        </AlertDialogTitle>

        <AlertDialogDescription>
          {bulkActionType === "publish"
            ? `${selectedSchoolIds.length} sekolah akan ditampilkan kepada publik.`
            : bulkActionType === "draft"
              ? `${selectedSchoolIds.length} sekolah tidak akan ditampilkan kepada publik.`
              : `${selectedSchoolIds.length} sekolah akan dihapus secara permanen. Tindakan ini tidak dapat dibatalkan.`}
        </AlertDialogDescription>
      </AlertDialogHeader>

      <AlertDialogFooter>
        <AlertDialogCancel disabled={isBulkLoading}>
          Batal
        </AlertDialogCancel>

        <AlertDialogAction
          disabled={isBulkLoading}
          onClick={(event) => {
            event.preventDefault();
            void executeBulkAction();
          }}
          className={
            bulkActionType === "delete"
              ? "bg-destructive text-destructive-foreground hover:bg-destructive/90"
              : ""
          }
        >
          {isBulkLoading
            ? "Memproses..."
            : bulkActionType === "publish"
              ? "Ya, Publikasikan"
              : bulkActionType === "draft"
                ? "Ya, Jadikan Draft"
                : "Ya, Hapus"}
        </AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>

    </div>
  );
}
