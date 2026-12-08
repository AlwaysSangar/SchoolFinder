import { createClient } from "@/lib/supabase/server";
import type { ImportLog, Province, Regency } from "@/types";

export interface ImportLogWithAdmin extends ImportLog {
  admin?: {
    full_name: string | null;
  } | null;
}

export interface AdminImportDataResult {
  provinces: Province[];
  regencies: Regency[];
  importLogs: ImportLogWithAdmin[];
  errorMessage: string | null;
}

/**
 * Mengambil data referensi wilayah (provinces, regencies) dan riwayat import
 * terbaru dari Supabase untuk halaman /admin/import.
 */
export async function getAdminImportData(): Promise<AdminImportDataResult> {
  const supabase = await createClient();

  const [provincesRes, regenciesRes, logsRes] = await Promise.all([
    supabase
      .from("provinces")
      .select("id, name, created_at")
      .order("name", { ascending: true }),
    supabase
      .from("regencies")
      .select("id, province_id, name, created_at")
      .order("name", { ascending: true }),
    supabase
      .from("import_logs")
      .select(
        "id, admin_id, filename, total_rows, success_rows, failed_rows, created_at, admin:profiles(full_name)"
      )
      .order("created_at", { ascending: false })
      .limit(15),
  ]);

  const errorMessage =
    provincesRes.error?.message ??
    regenciesRes.error?.message ??
    logsRes.error?.message ??
    null;

  return {
    provinces: (provincesRes.data ?? []) as Province[],
    regencies: (regenciesRes.data ?? []) as Regency[],
    importLogs: (logsRes.data ?? []) as ImportLogWithAdmin[],
    errorMessage,
  };
}
