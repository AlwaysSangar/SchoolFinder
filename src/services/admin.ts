import { createClient } from "@/lib/supabase/server";
import type { ImportLog } from "@/types";

export interface AdminDashboardData {
  totalSchools: number;
  publishedSchools: number;
  draftSchools: number;
  totalNegeri: number;
  totalSwasta: number;
  activeProvinces: number;
  recentImportLogs: ImportLog[];
}

/**
 * Mengambil ringkasan statistik dan aktivitas import terbaru untuk Dashboard Admin.
 * Hanya dipanggil dari Server Component setelah sesi admin diverifikasi.
 */
export async function getAdminDashboardData(): Promise<AdminDashboardData> {
  const supabase = await createClient();

  const [schoolsResult, logsResult] = await Promise.all([
    supabase
      .from("schools")
      .select("status, province_id, is_published"),
    supabase
      .from("import_logs")
      .select(
        "id, admin_id, filename, total_rows, success_rows, failed_rows, created_at"
      )
      .order("created_at", { ascending: false })
      .limit(10),
  ]);

  const schools = schoolsResult.data ?? [];
  let publishedSchools = 0;
  let draftSchools = 0;
  let totalNegeri = 0;
  let totalSwasta = 0;
  const provinceIds = new Set<string>();

  for (const school of schools) {
    if (school.is_published) publishedSchools += 1;
    else draftSchools += 1;

    if (school.status === "Negeri") totalNegeri += 1;
    if (school.status === "Swasta") totalSwasta += 1;

    if (school.province_id) provinceIds.add(school.province_id);
  }

  return {
    totalSchools: schools.length,
    publishedSchools,
    draftSchools,
    totalNegeri,
    totalSwasta,
    activeProvinces: provinceIds.size,
    recentImportLogs: (logsResult.data ?? []) as ImportLog[],
  };
}
