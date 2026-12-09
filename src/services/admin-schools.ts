import { createClient } from "@/lib/supabase/server";
import type { Province, Regency, School, SchoolStatus } from "@/types";

export interface AdminSchoolFilters {
  query?: string;
  provinceId?: string;
  regencyId?: string;
  status?: SchoolStatus | "all";
  publishStatus?: "all" | "published" | "draft";
  page?: number;
  pageSize?: number;
}

export interface AdminSchoolsDataResult {
  schools: School[];
  totalCount: number;
  provinces: Province[];
  regencies: Regency[];
  errorMessage: string | null;
}

function sanitizeSearchTerm(input: string): string {
  return input.replace(/[,%()]/g, " ").trim();
}

/**
 * Mengambil daftar sekolah (termasuk Draft & Terpublikasi) dengan pagination,
 * search nama/NPSN, dan filter wilayah/status langsung dari Supabase.
 */
export async function getAdminSchoolsData(
  filters: AdminSchoolFilters = {}
): Promise<AdminSchoolsDataResult> {
  const supabase = await createClient();
  const page = Math.max(1, filters.page ?? 1);
  const pageSize = Math.min(1000, Math.max(1, filters.pageSize ?? 10));
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let schoolsQuery = supabase
    .from("schools")
    .select(
      "id, npsn, name, status, address, province_id, regency_id, district, phone, email, website, accreditation, student_count, description, is_published, created_at, updated_at, province:provinces(id, name), regency:regencies(id, name)",
      { count: "exact" }
    )
    .order("updated_at", { ascending: false })
    .order("name", { ascending: true });

  const keyword = sanitizeSearchTerm(filters.query ?? "");
  if (keyword) {
    schoolsQuery = schoolsQuery.or(
      `name.ilike.%${keyword}%,npsn.ilike.%${keyword}%`
    );
  }

  if (filters.provinceId && filters.provinceId !== "all") {
    schoolsQuery = schoolsQuery.eq("province_id", filters.provinceId);
  }

  if (filters.regencyId && filters.regencyId !== "all") {
    schoolsQuery = schoolsQuery.eq("regency_id", filters.regencyId);
  }

  if (filters.status && filters.status !== "all") {
    schoolsQuery = schoolsQuery.eq("status", filters.status);
  }

  if (filters.publishStatus === "published") {
    schoolsQuery = schoolsQuery.eq("is_published", true);
  } else if (filters.publishStatus === "draft") {
    schoolsQuery = schoolsQuery.eq("is_published", false);
  }

  const [schoolsRes, provincesRes, regenciesRes] = await Promise.all([
    schoolsQuery.range(from, to),
    supabase
      .from("provinces")
      .select("id, name, created_at")
      .order("name", { ascending: true }),
    supabase
      .from("regencies")
      .select("id, province_id, name, created_at")
      .order("name", { ascending: true }),
  ]);

  const errorMessage =
    schoolsRes.error?.message ??
    provincesRes.error?.message ??
    regenciesRes.error?.message ??
    null;

  return {
    schools: (schoolsRes.data ?? []) as School[],
    totalCount: schoolsRes.count ?? 0,
    provinces: (provincesRes.data ?? []) as Province[],
    regencies: (regenciesRes.data ?? []) as Regency[],
    errorMessage,
  };
}
