import { Suspense } from "react";
import type { Metadata } from "next";
import { AdminSchoolsClient } from "@/components/admin/admin-schools-client";
import { AdminShell } from "@/components/admin/admin-shell";
import { StatsSkeleton } from "@/components/layout/page-loading";
import { requireAdminSession } from "@/lib/auth/admin";
import { getAdminSchoolsData } from "@/services/admin-schools";
import type { SchoolStatus } from "@/types";

export const metadata: Metadata = {
  title: "Manajemen Sekolah",
  description: "Tambah, ubah, dan kelola data SMK di SchoolFinder.",
};

const PAGE_SIZE_OPTIONS = [10, 20, 50, 100, 500, 1000] as const;
const DEFAULT_PAGE_SIZE = 10;

interface AdminSekolahSearchParams {
  q?: string;
  province?: string;
  regency?: string;
  status?: string;
  publish?: string;
  page?: string;
  pageSize?: string;
}

async function ProtectedAdminSchools({
  searchParams,
}: {
  searchParams: Promise<AdminSekolahSearchParams>;
}) {
  const [admin, sp] = await Promise.all([requireAdminSession(), searchParams]);

  const q = sp.q ?? "";
  const provinceId = sp.province ?? "all";
  const regencyId = sp.regency ?? "all";
  const status: SchoolStatus | "all" =
    sp.status === "Negeri" || sp.status === "Swasta" ? sp.status : "all";
  const publishStatus: "all" | "published" | "draft" =
    sp.publish === "published" || sp.publish === "draft" ? sp.publish : "all";
  const parsedPage = Number.parseInt(sp.page ?? "1", 10);
  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  const parsedPageSize = Number.parseInt(sp.pageSize ?? "", 10);

  const pageSize = PAGE_SIZE_OPTIONS.includes(
    parsedPageSize as (typeof PAGE_SIZE_OPTIONS)[number]
  )
    ? parsedPageSize
    : DEFAULT_PAGE_SIZE;

  const data = await getAdminSchoolsData({
    query: q,
    provinceId,
    regencyId,
    status,
    publishStatus,
    page,
    pageSize,
  });

  return (
    <AdminShell
      title="Manajemen Sekolah"
      description="Kelola daftar SMK, status publikasi, dan detail sekolah"
      admin={admin}
    >
      <AdminSchoolsClient
        schools={data.schools}
        totalCount={data.totalCount}
        provinces={data.provinces}
        regencies={data.regencies}
        errorMessage={data.errorMessage}
        initialFilters={{
          q,
          provinceId,
          regencyId,
          status,
          publishStatus,
          page,
          pageSize,
        }}
      />
    </AdminShell>
  );
}

export default function AdminSchoolsPage({
  searchParams,
}: {
  searchParams: Promise<AdminSekolahSearchParams>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl p-6">
          <StatsSkeleton />
        </div>
      }
    >
      <ProtectedAdminSchools searchParams={searchParams} />
    </Suspense>
  );
}
