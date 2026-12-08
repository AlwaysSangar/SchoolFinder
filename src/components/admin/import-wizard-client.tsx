"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { id as idLocale } from "date-fns/locale";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Database,
  FileSpreadsheet,
  Loader2,
  RotateCcw,
  ShieldAlert,
  UploadCloud,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import {
  checkExistingNpsnsAction,
  importSchoolsChunkAction,
  recordImportLogAction,
  type ImportFailureDetail,
} from "@/app/admin/import/actions";
import { EmptyState } from "@/components/layout/empty-state";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { parseSchoolImportFile } from "@/lib/utils/import-parser";
import {
  autoMapColumns,
  IMPORT_CHUNK_SIZE,
  IMPORT_FIELDS,
  PREVIEW_ROW_LIMIT,
  validateImportRows,
  type ColumnMapping,
  type ImportFieldKey,
  type ImportValidationSummary,
  type ParsedTableData,
} from "@/lib/validations/import";
import type { ImportLogWithAdmin } from "@/services/admin-import";
import type { Province, Regency } from "@/types";

type WizardStep = "upload" | "mapping" | "preview" | "importing" | "result";
type PreviewFilterTab = "all" | "invalid" | "duplicate";

interface ImportResultSummary {
  filename: string;
  totalProcessed: number;
  successCount: number;
  failedCount: number;
  duplicateCount: number;
  failures: ImportFailureDetail[];
}

interface ImportWizardClientProps {
  provinces: Province[];
  regencies: Regency[];
  importLogs: ImportLogWithAdmin[];
  errorMessage: string | null;
}

function getLogStatusBadge(log: ImportLogWithAdmin) {
  if (log.success_rows > 0 && log.failed_rows === 0) {
    return (
      <Badge className="bg-emerald-600 text-[11px] text-white">Berhasil</Badge>
    );
  }
  if (log.success_rows > 0 && log.failed_rows > 0) {
    return (
      <Badge
        variant="secondary"
        className="border border-amber-200 bg-amber-50 text-[11px] text-amber-800"
      >
        Sebagian Gagal
      </Badge>
    );
  }
  return (
    <Badge variant="destructive" className="text-[11px]">
      Gagal
    </Badge>
  );
}

export function ImportWizardClient({
  provinces,
  regencies,
  importLogs,
  errorMessage,
}: ImportWizardClientProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState<WizardStep>("upload");
  const [selectedFileName, setSelectedFileName] = useState<string>("");
  const [parsedTable, setParsedTable] = useState<ParsedTableData | null>(null);
  const [mapping, setMapping] = useState<ColumnMapping | null>(null);
  const [validation, setValidation] = useState<ImportValidationSummary | null>(
    null
  );
  const [previewTab, setPreviewTab] = useState<PreviewFilterTab>("all");

  const [isParsing, setIsParsing] = useState(false);
  const [isValidating, setIsValidating] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const [progressCurrent, setProgressCurrent] = useState(0);
  const [progressTotal, setProgressTotal] = useState(0);
  const [resultSummary, setResultSummary] =
    useState<ImportResultSummary | null>(null);

  function resetWizard() {
    setStep("upload");
    setSelectedFileName("");
    setParsedTable(null);
    setMapping(null);
    setValidation(null);
    setPreviewTab("all");
    setParseError(null);
    setConfirmOpen(false);
    setProgressCurrent(0);
    setProgressTotal(0);
    setResultSummary(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  async function handleFileSelect(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    setParseError(null);
    setIsParsing(true);

    try {
      const table = await parseSchoolImportFile(file);
      const initialMapping = autoMapColumns(table.headers);

      setSelectedFileName(file.name);
      setParsedTable(table);
      setMapping(initialMapping);
      setStep("mapping");
      toast.success("File berhasil dibaca", {
        description: `Ditemukan ${table.rows.length.toLocaleString("id-ID")} baris dan ${table.headers.length} kolom. Periksa pemetaan kolom sebelum melanjutkan.`,
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Gagal membaca file import.";
      setParseError(message);
      toast.error("File tidak valid", { description: message });
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    } finally {
      setIsParsing(false);
    }
  }

  function updateFieldMapping(field: ImportFieldKey, headerValue: string) {
    setMapping((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        [field]: headerValue === "__none__" ? "" : headerValue,
      };
    });
  }

  async function handleRunValidation() {
    if (!parsedTable || !mapping) return;

    const missingRequired = IMPORT_FIELDS.filter(
      (f) => f.required && !mapping[f.key]
    );
    if (missingRequired.length > 0) {
      const names = missingRequired.map((f) => f.label).join(", ");
      toast.error("Pemetaan kolom wajib belum lengkap", {
        description: `Pilih kolom sumber untuk: ${names}.`,
      });
      return;
    }

    setIsValidating(true);
    setParseError(null);

    try {
      const candidateNpsns = parsedTable.rows
        .map((r) => (r[mapping.npsn] ?? "").trim())
        .filter((n) => /^\d{8}$/.test(n));

      const npsnCheck = await checkExistingNpsnsAction(candidateNpsns);
      if (!npsnCheck.ok) {
        toast.error("Gagal memeriksa duplikat NPSN", {
          description: npsnCheck.error ?? "Terjadi kesalahan di server.",
        });
        return;
      }

      const summary = validateImportRows({
        rows: parsedTable.rows,
        mapping,
        provinces,
        regencies,
        existingNpsns: new Set(npsnCheck.existingNpsns),
      });

      setValidation(summary);
      setPreviewTab("all");
      setStep("preview");
    } catch {
      toast.error("Gagal memvalidasi data import");
    } finally {
      setIsValidating(false);
    }
  }

  const displayedPreviewRows = useMemo(() => {
    if (!validation) return [];
    if (previewTab === "invalid") {
      return validation.invalidRows.slice(0, PREVIEW_ROW_LIMIT);
    }
    if (previewTab === "duplicate") {
      return validation.duplicateRows.slice(0, PREVIEW_ROW_LIMIT);
    }
    return validation.previewRows;
  }, [validation, previewTab]);

  async function handleExecuteImport() {
    if (!validation || validation.validRows.length === 0) return;

    setConfirmOpen(false);
    setStep("importing");

    const rowsToImport = validation.validRows;
    setProgressCurrent(0);
    setProgressTotal(rowsToImport.length);

    let totalInserted = 0;
    const serverFailures: ImportFailureDetail[] = [];

    for (let i = 0; i < rowsToImport.length; i += IMPORT_CHUNK_SIZE) {
      const chunk = rowsToImport.slice(i, i + IMPORT_CHUNK_SIZE).map((r) => ({
        rowNumber: r.rowNumber,
        npsn: r.npsn,
        name: r.name,
        status: r.status,
        address: r.address,
        province_id: r.province_id,
        regency_id: r.regency_id,
        district: r.district,
        phone: r.phone,
        email: r.email,
        website: r.website,
        accreditation: r.accreditation,
        student_count: r.student_count,
        description: r.description,
      }));

      const res = await importSchoolsChunkAction(chunk);
      if (!res.ok) {
        serverFailures.push({
          rowNumber: chunk[0]?.rowNumber ?? 0,
          npsn: "-",
          name: `Batch baris ${i + 1}–${i + chunk.length}`,
          reason: res.error ?? "Gagal mengimpor batch di server.",
          isDuplicate: false,
        });
      } else {
        totalInserted += res.insertedCount;
        serverFailures.push(...res.failures);
      }

      setProgressCurrent(Math.min(i + chunk.length, rowsToImport.length));
    }

    const preValidationInvalid: ImportFailureDetail[] =
      validation.invalidRows.map((r) => ({
        rowNumber: r.rowNumber,
        npsn: r.npsn,
        name: r.name,
        reason: r.reasons.join("; "),
        isDuplicate: false,
      }));

    const preValidationDuplicate: ImportFailureDetail[] =
      validation.duplicateRows.map((r) => ({
        rowNumber: r.rowNumber,
        npsn: r.npsn,
        name: r.name,
        reason: r.reasons.join("; "),
        isDuplicate: true,
      }));

    const allFailures = [
      ...preValidationInvalid,
      ...preValidationDuplicate,
      ...serverFailures,
    ].sort((a, b) => a.rowNumber - b.rowNumber);

    const serverDuplicateCount = serverFailures.filter(
      (f) => f.isDuplicate
    ).length;
    const totalDuplicates =
      validation.duplicateRows.length + serverDuplicateCount;
    const totalFailed = Math.max(0, validation.totalRows - totalInserted);

    const logRes = await recordImportLogAction({
      filename: selectedFileName || "import_sekolah",
      totalRows: validation.totalRows,
      successRows: totalInserted,
      failedRows: totalFailed,
    });

    if (!logRes.ok && logRes.error) {
      toast.warning("Riwayat import belum tercatat", {
        description: logRes.error,
      });
    }

    setResultSummary({
      filename: selectedFileName,
      totalProcessed: validation.totalRows,
      successCount: totalInserted,
      failedCount: totalFailed,
      duplicateCount: totalDuplicates,
      failures: allFailures,
    });
    setStep("result");

    if (totalInserted > 0 && totalFailed === 0) {
      toast.success("Import selesai", {
        description: `${totalInserted} sekolah berhasil diimpor sebagai Draft.`,
      });
    } else if (totalInserted > 0) {
      toast.warning("Import selesai sebagian", {
        description: `${totalInserted} berhasil, ${totalFailed} tidak diimpor (invalid/duplikat).`,
      });
    } else {
      toast.error("Tidak ada data baru yang diimpor", {
        description: "Periksa alasan kegagalan pada laporan hasil import.",
      });
    }

    router.refresh();
  }

  const progressPercent =
    progressTotal > 0 ? Math.round((progressCurrent / progressTotal) * 100) : 0;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {provinces.length === 0 || regencies.length === 0 ? (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs text-amber-950"
        >
          <Database className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          <p className="leading-relaxed">
            Tabel <strong>provinces</strong> atau <strong>regencies</strong> di
            Supabase masih kosong. Isi data wilayah terlebih dahulu sebelum
            mengimpor sekolah karena setiap baris akan dicocokkan dengan data
            wilayah di database.
          </p>
        </div>
      ) : null}

      {errorMessage ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-xs text-destructive"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>Gagal memuat referensi wilayah/riwayat: {errorMessage}</span>
        </div>
      ) : null}

      {/* Indikator Langkah */}
      <div className="grid gap-3 sm:grid-cols-4">
        {[
          { key: "upload", label: "1. Upload File" },
          { key: "mapping", label: "2. Pemetaan Kolom" },
          { key: "preview", label: "3. Preview & Validasi" },
          { key: "result", label: "4. Laporan Hasil" },
        ].map((item) => {
          const active =
            step === item.key ||
            (step === "importing" && item.key === "result");
          return (
            <Card
              key={item.key}
              className={cn(
                "border-border/80 shadow-none transition-colors",
                active && "border-primary bg-indigo-50/50"
              )}
            >
              <CardContent className="px-4 py-3">
                <p
                  className={cn(
                    "text-xs font-semibold",
                    active ? "text-primary" : "text-muted-foreground"
                  )}
                >
                  {item.label}
                </p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* TAHAP 1: UPLOAD FILE */}
      {step === "upload" ? (
        <Card className="border-border/80 shadow-none">
          <CardHeader>
            <CardTitle className="text-base">Unggah Berkas Data SMK</CardTitle>
            <CardDescription>
              Mendukung file Excel (`.xlsx`) dan CSV (`.csv`) maksimal 5 MB
              (maksimal 2.000 baris). File hanya dibaca terlebih dahulu dan tidak
              langsung disimpan ke database.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {parseError ? (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-xs text-destructive"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{parseError}</span>
              </div>
            ) : null}

            <label
              className={cn(
                "flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-border bg-muted/20 px-6 py-12 text-center transition-colors hover:border-primary/50 hover:bg-indigo-50/30",
                isParsing && "pointer-events-none opacity-60"
              )}
            >
              {isParsing ? (
                <Loader2 className="mb-3 h-9 w-9 animate-spin text-primary" />
              ) : (
                <UploadCloud className="mb-3 h-9 w-9 text-primary" />
              )}
              <p className="text-sm font-medium text-foreground">
                {isParsing
                  ? "Sedang membaca dan mem-parsing berkas..."
                  : "Klik untuk memilih file .xlsx atau .csv"}
              </p>
              <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-muted-foreground">
                Kolom wajib: <strong>NPSN</strong>, <strong>Nama Sekolah</strong>
                , <strong>Provinsi</strong>, <strong>Kabupaten/Kota</strong>.
                Kolom opsional: Status, Alamat, Kecamatan, Telepon, Email,
                Website, Akreditasi, Jumlah Peserta Didik, Deskripsi.
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.xlsx"
                disabled={isParsing}
                onChange={handleFileSelect}
                className="sr-only"
              />
            </label>
          </CardContent>
        </Card>
      ) : null}

      {/* TAHAP 2: PEMETAAN KOLOM */}
      {step === "mapping" && parsedTable && mapping ? (
        <Card className="border-border/80 shadow-none">
          <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="text-base">
                Pemetaan Kolom ({selectedFileName})
              </CardTitle>
              <CardDescription>
                Ditemukan{" "}
                <strong>
                  {parsedTable.rows.length.toLocaleString("id-ID")} baris
                </strong>{" "}
                dan <strong>{parsedTable.headers.length} kolom</strong>. Pastikan
                kolom file sudah sesuai dengan kolom database SchoolFinder.
              </CardDescription>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={resetWizard}>
              <RotateCcw className="h-3.5 w-3.5" />
              Ganti File
            </Button>
          </CardHeader>

          <CardContent className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {IMPORT_FIELDS.map((field) => {
                const currentValue = mapping[field.key] || "__none__";
                return (
                  <div key={field.key} className="space-y-1.5">
                    <Label htmlFor={`map-${field.key}`}>
                      {field.label}
                      {field.required ? (
                        <span className="ml-1 text-destructive">*</span>
                      ) : (
                        <span className="ml-1 text-[11px] font-normal text-muted-foreground">
                          (opsional)
                        </span>
                      )}
                    </Label>
                    <Select
                      value={currentValue}
                      onValueChange={(val) =>
                        updateFieldMapping(field.key, val ?? "__none__")
                      }
                    >
                      <SelectTrigger id={`map-${field.key}`} className="w-full">
                        <SelectValue placeholder="Tidak dipetakan">
                          {(val: string | null) =>
                            val && val !== "__none__"
                              ? val
                              : "Tidak dipetakan"
                          }
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="__none__">Tidak dipetakan</SelectItem>
                        {parsedTable.headers.map((header) => (
                          <SelectItem key={header} value={header}>
                            {header}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:justify-between">
              <Button type="button" variant="outline" onClick={resetWizard}>
                Batalkan Import
              </Button>
              <Button
                type="button"
                disabled={isValidating || provinces.length === 0}
                onClick={handleRunValidation}
              >
                {isValidating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Memvalidasi &amp; Cek Duplikat...
                  </>
                ) : (
                  "Validasi & Lihat Preview"
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {/* TAHAP 3: PREVIEW & KONFIRMASI */}
      {step === "preview" && validation ? (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="border-border/80 shadow-none">
              <CardContent className="p-4">
                <p className="text-xs font-medium text-muted-foreground">
                  Total Baris File
                </p>
                <p className="mt-1 text-2xl font-bold">
                  {validation.totalRows.toLocaleString("id-ID")}
                </p>
              </CardContent>
            </Card>
            <Card className="border-emerald-200/80 bg-emerald-50/40 shadow-none">
              <CardContent className="p-4">
                <p className="text-xs font-medium text-emerald-800">
                  Data Valid (Siap Impor)
                </p>
                <p className="mt-1 text-2xl font-bold text-emerald-700">
                  {validation.validRows.length.toLocaleString("id-ID")}
                </p>
              </CardContent>
            </Card>
            <Card className="border-red-200/80 bg-red-50/40 shadow-none">
              <CardContent className="p-4">
                <p className="text-xs font-medium text-red-800">
                  Data Tidak Valid
                </p>
                <p className="mt-1 text-2xl font-bold text-destructive">
                  {validation.invalidRows.length.toLocaleString("id-ID")}
                </p>
              </CardContent>
            </Card>
            <Card className="border-amber-200/80 bg-amber-50/40 shadow-none">
              <CardContent className="p-4">
                <p className="text-xs font-medium text-amber-800">
                  Duplikat NPSN
                </p>
                <p className="mt-1 text-2xl font-bold text-amber-700">
                  {validation.duplicateRows.length.toLocaleString("id-ID")}
                </p>
              </CardContent>
            </Card>
          </div>

          <Card className="border-border/80 shadow-none">
            <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle className="text-base">
                  Preview Hasil Validasi (Maks. {PREVIEW_ROW_LIMIT} Baris)
                </CardTitle>
                <CardDescription>
                  Hanya baris <strong>Valid</strong> yang akan diimpor sebagai{" "}
                  <code>Draft</code> (<code>is_published = false</code>). Baris
                  tidak valid atau duplikat dilewati.
                </CardDescription>
              </div>

              <div className="flex flex-wrap gap-1.5">
                <Button
                  type="button"
                  size="xs"
                  variant={previewTab === "all" ? "default" : "outline"}
                  onClick={() => setPreviewTab("all")}
                >
                  Preview ({Math.min(validation.totalRows, PREVIEW_ROW_LIMIT)})
                </Button>
                <Button
                  type="button"
                  size="xs"
                  variant={previewTab === "invalid" ? "default" : "outline"}
                  onClick={() => setPreviewTab("invalid")}
                >
                  Tidak Valid ({validation.invalidRows.length})
                </Button>
                <Button
                  type="button"
                  size="xs"
                  variant={previewTab === "duplicate" ? "default" : "outline"}
                  onClick={() => setPreviewTab("duplicate")}
                >
                  Duplikat ({validation.duplicateRows.length})
                </Button>
              </div>
            </CardHeader>

            <CardContent className="space-y-4">
              {displayedPreviewRows.length === 0 ? (
                <EmptyState
                  title="Tidak ada baris pada kategori ini"
                  description="Semua baris pada tab ini kosong."
                />
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Baris</TableHead>
                      <TableHead>NPSN</TableHead>
                      <TableHead>Nama Sekolah</TableHead>
                      <TableHead>Wilayah</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Hasil Validasi</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {displayedPreviewRows.map((row) => (
                      <TableRow key={`${row.category}-${row.rowNumber}`}>
                        <TableCell className="text-xs font-medium">
                          #{row.rowNumber}
                        </TableCell>
                        <TableCell className="font-mono text-xs">
                          {row.npsn}
                        </TableCell>
                        <TableCell className="font-medium">{row.name}</TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {row.regency}, {row.province}
                        </TableCell>
                        <TableCell className="text-xs">{row.status}</TableCell>
                        <TableCell>
                          {row.category === "valid" ? (
                            <span className="inline-flex items-center gap-1 text-xs text-emerald-700">
                              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                              Siap diimpor
                            </span>
                          ) : row.category === "duplicate" ? (
                            <span className="inline-flex items-start gap-1 text-xs text-amber-700">
                              <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                              <span>{row.reasons.join("; ")}</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-start gap-1 text-xs text-destructive">
                              <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                              <span>{row.reasons.join("; ")}</span>
                            </span>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}

              <div className="flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap gap-2">
                  <Button type="button" variant="outline" onClick={resetWizard}>
                    Batalkan Import
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setStep("mapping")}
                  >
                    Ubah Pemetaan
                  </Button>
                </div>

                <Button
                  type="button"
                  disabled={validation.validRows.length === 0}
                  onClick={() => setConfirmOpen(true)}
                >
                  <FileSpreadsheet className="h-4 w-4" />
                  Konfirmasi Import ({validation.validRows.length} Data Valid)
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      ) : null}

      {/* TAHAP 4A: PROGRESS IMPORT */}
      {step === "importing" ? (
        <Card className="border-border/80 shadow-none">
          <CardContent className="space-y-4 p-8 text-center">
            <Loader2 className="mx-auto h-10 w-10 animate-spin text-primary" />
            <div className="space-y-1">
              <h2 className="text-base font-semibold">
                Sedang Mengimpor Data Sekolah ke Supabase...
              </h2>
              <p className="text-xs text-muted-foreground">
                Memproses {progressCurrent.toLocaleString("id-ID")} dari{" "}
                {progressTotal.toLocaleString("id-ID")} baris valid ({progressPercent}
                %). Jangan tutup halaman ini.
              </p>
            </div>
            <div className="mx-auto h-2.5 w-full max-w-md overflow-hidden rounded-full bg-muted">
              <div
                className="h-full bg-primary transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </CardContent>
        </Card>
      ) : null}

      {/* TAHAP 4B: LAPORAN HASIL IMPORT */}
      {step === "result" && resultSummary ? (
        <div className="space-y-4">
          <Card className="border-border/80 shadow-none">
            <CardHeader>
              <CardTitle className="text-base">
                Laporan Hasil Import ({resultSummary.filename})
              </CardTitle>
              <CardDescription>
                Seluruh sekolah yang berhasil diimpor disimpan dengan status{" "}
                <strong>Draft</strong> agar dapat ditinjau sebelum
                dipublikasikan.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-lg border border-border p-4">
                  <p className="text-xs text-muted-foreground">
                    Total Baris Diproses
                  </p>
                  <p className="mt-1 text-2xl font-bold">
                    {resultSummary.totalProcessed.toLocaleString("id-ID")}
                  </p>
                </div>
                <div className="rounded-lg border border-emerald-200 bg-emerald-50/40 p-4">
                  <p className="text-xs text-emerald-800">Berhasil Diimpor</p>
                  <p className="mt-1 text-2xl font-bold text-emerald-700">
                    {resultSummary.successCount.toLocaleString("id-ID")}
                  </p>
                </div>
                <div className="rounded-lg border border-red-200 bg-red-50/40 p-4">
                  <p className="text-xs text-red-800">Gagal / Dilewati</p>
                  <p className="mt-1 text-2xl font-bold text-destructive">
                    {resultSummary.failedCount.toLocaleString("id-ID")}
                  </p>
                </div>
                <div className="rounded-lg border border-amber-200 bg-amber-50/40 p-4">
                  <p className="text-xs text-amber-800">Duplikat NPSN</p>
                  <p className="mt-1 text-2xl font-bold text-amber-700">
                    {resultSummary.duplicateCount.toLocaleString("id-ID")}
                  </p>
                </div>
              </div>

              {resultSummary.failures.length > 0 ? (
                <div className="space-y-2">
                  <h3 className="text-sm font-semibold text-foreground">
                    Rincian Baris yang Gagal / Duplikat (
                    {resultSummary.failures.length})
                  </h3>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Baris</TableHead>
                        <TableHead>NPSN</TableHead>
                        <TableHead>Nama Sekolah</TableHead>
                        <TableHead>Alasan</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {resultSummary.failures.slice(0, 50).map((item, idx) => (
                        <TableRow key={`${item.rowNumber}-${idx}`}>
                          <TableCell className="text-xs">
                            #{item.rowNumber}
                          </TableCell>
                          <TableCell className="font-mono text-xs">
                            {item.npsn}
                          </TableCell>
                          <TableCell className="font-medium">
                            {item.name}
                          </TableCell>
                          <TableCell className="text-xs text-destructive">
                            {item.reason}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                  {resultSummary.failures.length > 50 ? (
                    <p className="text-xs text-muted-foreground">
                      Menampilkan 50 baris gagal pertama dari{" "}
                      {resultSummary.failures.length} baris.
                    </p>
                  ) : null}
                </div>
              ) : null}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                <Button type="button" variant="outline" onClick={resetWizard}>
                  <RotateCcw className="h-4 w-4" />
                  Import File Lain
                </Button>
                <Link
                  href="/admin/sekolah"
                  className={cn(buttonVariants({ variant: "default" }))}
                >
                  <ArrowLeft className="h-4 w-4" />
                  Kembali ke Daftar Sekolah
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      ) : null}

      {/* RIWAYAT IMPORT DARI SUPABASE */}
      <Card className="border-border/80 shadow-none">
        <CardHeader>
          <CardTitle className="text-base">
            Riwayat Import Data Sekolah
          </CardTitle>
          <CardDescription>
            Catatan aktivitas import yang tersimpan di tabel{" "}
            <code>import_logs</code>.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {importLogs.length === 0 ? (
            <EmptyState
              icon={FileSpreadsheet}
              title="Belum ada riwayat import"
              description="Riwayat unggahan file .xlsx atau .csv akan tercatat di sini setelah Anda menyelesaikan proses import."
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nama File</TableHead>
                  <TableHead>Admin</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead className="text-right">Berhasil</TableHead>
                  <TableHead className="text-right">Gagal</TableHead>
                  <TableHead className="text-right">Waktu Import</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {importLogs.map((log) => (
                  <TableRow key={log.id}>
                    <TableCell className="font-medium">{log.filename}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {log.admin?.full_name?.trim() || "Admin"}
                    </TableCell>
                    <TableCell>{getLogStatusBadge(log)}</TableCell>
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

      {/* DIALOG KONFIRMASI IMPORT */}
      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Konfirmasi Import Data Sekolah?</AlertDialogTitle>
            <AlertDialogDescription>
              Sebanyak{" "}
              <strong className="text-foreground">
                {validation?.validRows.length ?? 0} data valid
              </strong>{" "}
              dari file <strong>{selectedFileName}</strong> akan disimpan ke
              database dengan status <strong>Draft</strong> (
              <code>is_published = false</code>). Baris duplikat dan tidak valid
              tidak akan diimpor, dan data sekolah yang sudah ada tidak akan
              ditimpa.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction onClick={handleExecuteImport}>
              Ya, Mulai Import
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
