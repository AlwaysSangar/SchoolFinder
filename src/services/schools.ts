import type { PostgrestError } from "@supabase/supabase-js";
import type { ProvinceChartDatum } from "@/components/charts/province-bar-chart";
import { createClient as createServerSupabaseClient } from "@/lib/supabase/server";
import type { Province, Regency, School, SchoolStatus } from "@/types";

export interface SchoolQueryFilters {
  query?: string;
  provinceId?: string;
  regencyId?: string;
  status?: SchoolStatus | "all";
  accreditation?:
    | "all"
    | "A"
    | "B"
    | "C"
    | "BELUM_TERAKREDITASI"
    | "BELUM_TERSEDIA";
  studentRange?:
    | "all"
    | "under-100"
    | "100-500"
    | "501-1000"
    | "over-1000";
  sortBy?: "name-asc" | "name-desc" | "students-desc" | "npsn-asc";
  page?: number;
  pageSize?: number;
}

export interface SchoolListResult {
  schools: School[];
  totalCount: number;
  schemaReady: boolean;
  errorMessage: string | null;
}

export interface RegencyChartDatum {
  regency: string;
  province: string;
  total: number;
  negeri: number;
  swasta: number;
}

export interface AccreditationChartDatum {
  accreditation: string;
  total: number;
}

export interface SchoolStatisticsResult {
  totalSchools: number;
  totalNegeri: number;
  totalSwasta: number;
  unknownStatusCount: number;
  activeProvinces: number;
  activeRegencies: number;
  totalStudents: number | null;
  schoolsWithStudentCount: number;
  byProvince: ProvinceChartDatum[];
  byRegency: RegencyChartDatum[];
  byAccreditation: AccreditationChartDatum[];
  schemaReady: boolean;
  errorMessage: string | null;
}

function isMissingSchemaError(error: PostgrestError | null): boolean {
  if (!error) return false;
  return error.code === "PGRST205" || error.code === "42P01";
}

function sanitizeSearchTerm(input: string): string {
  return input.replace(/[,%()]/g, " ").trim();
}

export async function getProvinces(): Promise<{
  provinces: Province[];
  schemaReady: boolean;
  errorMessage: string | null;
}> {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("provinces")
    .select("id, name, created_at")
    .order("name", { ascending: true });

  if (error) {
    return {
      provinces: [],
      schemaReady: !isMissingSchemaError(error),
      errorMessage: error.message,
    };
  }

  return {
    provinces: data ?? [],
    schemaReady: true,
    errorMessage: null,
  };
}

export async function getRegencies(provinceId?: string): Promise<{
  regencies: Regency[];
  schemaReady: boolean;
  errorMessage: string | null;
}> {
  const supabase = await createServerSupabaseClient();
  let query = supabase
    .from("regencies")
    .select("id, province_id, name, created_at")
    .order("name", { ascending: true });

  if (provinceId && provinceId !== "all") {
    query = query.eq("province_id", provinceId);
  }

  const { data, error } = await query;

  if (error) {
    return {
      regencies: [],
      schemaReady: !isMissingSchemaError(error),
      errorMessage: error.message,
    };
  }

  return {
    regencies: data ?? [],
    schemaReady: true,
    errorMessage: null,
  };
}

export async function getPublishedSchools(
  filters: SchoolQueryFilters = {}
): Promise<SchoolListResult> {
  const supabase = await createServerSupabaseClient();
  const page = Math.max(1, filters.page ?? 1);
  const pageSize = Math.min(50, Math.max(1, filters.pageSize ?? 9));
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = supabase
    .from("schools")
    .select(
      "id, npsn, name, status, address, province_id, regency_id, district, phone, email, website, accreditation, student_count, description, is_published, created_at, updated_at, province:provinces(id, name), regency:regencies(id, name)",
      { count: "exact" }
    )
    .eq("is_published", true);

  const keyword = sanitizeSearchTerm(filters.query ?? "");
  if (keyword) {
    query = query.or(`name.ilike.%${keyword}%,npsn.ilike.%${keyword}%`);
  }

  if (filters.provinceId && filters.provinceId !== "all") {
    query = query.eq("province_id", filters.provinceId);
  }

  if (filters.regencyId && filters.regencyId !== "all") {
    query = query.eq("regency_id", filters.regencyId);
  }

  if (filters.status && filters.status !== "all") {
    query = query.eq("status", filters.status);
  }
    // Filter akreditasi
  switch (filters.accreditation) {
    case "A":
    case "B":
    case "C":
      query = query.ilike("accreditation", filters.accreditation);
      break;

    case "BELUM_TERAKREDITASI":
      query = query.ilike("accreditation", "BELUM TERAKREDITASI");
      break;

    case "BELUM_TERSEDIA":
      query = query.or("accreditation.is.null,accreditation.eq.");
      break;
  }
    // Filter jumlah peserta didik
  switch (filters.studentRange) {
    case "under-100":
      query = query.lt("student_count", 100);
      break;

    case "100-500":
      query = query.gte("student_count", 100).lte("student_count", 500);
      break;

    case "501-1000":
      query = query.gte("student_count", 501).lte("student_count", 1000);
      break;

    case "over-1000":
      query = query.gt("student_count", 1000);
      break;
  }

  switch (filters.sortBy) {
    case "name-desc":
      query = query.order("name", { ascending: false });
      break;
    case "students-desc":
      query = query.order("student_count", {
        ascending: false,
        nullsFirst: false,
      });
      break;
    case "npsn-asc":
      query = query.order("npsn", { ascending: true });
      break;
    default:
      query = query.order("name", { ascending: true });
      break;
  }

  const { data, count, error } = await query.range(from, to);

  if (error) {
    return {
      schools: [],
      totalCount: 0,
      schemaReady: !isMissingSchemaError(error),
      errorMessage: error.message,
    };
  }

  return {
    schools: (data ?? []) as School[],
    totalCount: count ?? 0,
    schemaReady: true,
    errorMessage: null,
  };
}

export async function getPublishedSchoolByNpsn(npsn: string): Promise<{
  school: School | null;
  schemaReady: boolean;
  errorMessage: string | null;
}> {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("schools")
    .select(
      "id, npsn, name, status, address, province_id, regency_id, district, phone, email, website, accreditation, student_count, description, is_published, created_at, updated_at, province:provinces(id, name), regency:regencies(id, name)"
    )
    .eq("npsn", npsn)
    .eq("is_published", true)
    .maybeSingle();

  if (error) {
    return {
      school: null,
      schemaReady: !isMissingSchemaError(error),
      errorMessage: error.message,
    };
  }

  return {
    school: (data as School | null) ?? null,
    schemaReady: true,
    errorMessage: null,
  };
}

export async function getSchoolStatistics(): Promise<SchoolStatisticsResult> {
  const supabase = await createServerSupabaseClient();

  interface RawStatRow {
    status: string | null;
    accreditation: string | null;
    student_count: number | null;
    province_id: string;
    regency_id: string;
    province: { name: string } | { name: string }[] | null;
    regency: { name: string } | { name: string }[] | null;
  }

  const rows: RawStatRow[] = [];
  const PAGE_SIZE = 1000;
  let offset = 0;

  while (true) {
    const { data, error } = await supabase
      .from("schools")
      .select(
        "status, accreditation, student_count, province_id, regency_id, province:provinces(name), regency:regencies(name)"
      )
      .eq("is_published", true)
      .order("id", { ascending: true })
      .range(offset, offset + PAGE_SIZE - 1);

    if (error) {
      return {
        totalSchools: 0,
        totalNegeri: 0,
        totalSwasta: 0,
        unknownStatusCount: 0,
        activeProvinces: 0,
        activeRegencies: 0,
        totalStudents: null,
        schoolsWithStudentCount: 0,
        byProvince: [],
        byRegency: [],
        byAccreditation: [],
        schemaReady: !isMissingSchemaError(error),
        errorMessage: error.message,
      };
    }

    const batch = (data ?? []) as RawStatRow[];
    rows.push(...batch);
    if (batch.length < PAGE_SIZE || offset >= 19000) {
      break;
    }
    offset += PAGE_SIZE;
  }

  let totalNegeri = 0;
  let totalSwasta = 0;
  let unknownStatusCount = 0;
  let studentSum = 0;
  let schoolsWithStudentCount = 0;

  const provinceMap = new Map<string, ProvinceChartDatum>();
  const regencyMap = new Map<string, RegencyChartDatum>();
  const accreditationMap = new Map<string, number>();

  for (const row of rows) {
    if (row.status === "Negeri") totalNegeri += 1;
    else if (row.status === "Swasta") totalSwasta += 1;
    else unknownStatusCount += 1;

    if (typeof row.student_count === "number" && row.student_count >= 0) {
      studentSum += row.student_count;
      schoolsWithStudentCount += 1;
    }

    const provinceObj = Array.isArray(row.province)
      ? row.province[0]
      : row.province;
    const provinceName = provinceObj?.name ?? "Tidak diketahui";

    const currentProvince = provinceMap.get(provinceName) ?? {
      province: provinceName,
      total: 0,
      negeri: 0,
      swasta: 0,
    };
    currentProvince.total += 1;
    if (row.status === "Negeri") currentProvince.negeri += 1;
    if (row.status === "Swasta") currentProvince.swasta += 1;
    provinceMap.set(provinceName, currentProvince);

    const regencyObj = Array.isArray(row.regency)
      ? row.regency[0]
      : row.regency;
    const regencyName = regencyObj?.name ?? "Tidak diketahui";
    const regencyKey = `${row.province_id}::${row.regency_id}`;

    const currentRegency = regencyMap.get(regencyKey) ?? {
      regency: regencyName,
      province: provinceName,
      total: 0,
      negeri: 0,
      swasta: 0,
    };
    currentRegency.total += 1;
    if (row.status === "Negeri") currentRegency.negeri += 1;
    if (row.status === "Swasta") currentRegency.swasta += 1;
    regencyMap.set(regencyKey, currentRegency);

    const accLabel = row.accreditation?.trim()
      ? row.accreditation.trim().toUpperCase()
      : "Belum tersedia";
    accreditationMap.set(
      accLabel,
      (accreditationMap.get(accLabel) ?? 0) + 1
    );
  }

  const byProvince = Array.from(provinceMap.values()).sort(
    (a, b) => b.total - a.total || a.province.localeCompare(b.province, "id")
  );

  const byRegency = Array.from(regencyMap.values()).sort(
    (a, b) => b.total - a.total || a.regency.localeCompare(b.regency, "id")
  );

  const ACCREDITATION_ORDER = new Map([
    ["A", 1],
    ["B", 2],
    ["C", 3],
    ["BELUM TERAKREDITASI", 4],
    ["Belum tersedia", 99],
  ]);

  const byAccreditation = Array.from(accreditationMap.entries())
    .map(([accreditation, total]) => ({ accreditation, total }))
    .sort((a, b) => {
      const rankA = ACCREDITATION_ORDER.get(a.accreditation) ?? 50;
      const rankB = ACCREDITATION_ORDER.get(b.accreditation) ?? 50;
      if (rankA !== rankB) return rankA - rankB;
      return b.total - a.total || a.accreditation.localeCompare(b.accreditation, "id");
    });

  return {
    totalSchools: rows.length,
    totalNegeri,
    totalSwasta,
    unknownStatusCount,
    activeProvinces: byProvince.length,
    activeRegencies: byRegency.length,
    totalStudents: schoolsWithStudentCount > 0 ? studentSum : null,
    schoolsWithStudentCount,
    byProvince,
    byRegency,
    byAccreditation,
    schemaReady: true,
    errorMessage: null,
  };
}
