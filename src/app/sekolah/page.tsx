import { Suspense } from "react";
import type { Metadata } from "next";
import { SchoolGridSkeleton } from "@/components/layout/page-loading";
import { PublicShell } from "@/components/layout/public-shell";
import {
  SchoolDirectoryClient,
  type SortOption,
} from "@/components/schools/school-directory-client";
import {
  getProvinces,
  getPublishedSchools,
  getRegencies,
} from "@/services/schools";
import type { SchoolStatus } from "@/types";

export const metadata: Metadata = {
  title: "Direktori Sekolah SMK",
  description:
    "Cari dan saring data Sekolah Menengah Kejuruan (SMK) di seluruh Indonesia berdasarkan provinsi, kabupaten/kota, nama, dan NPSN.",
};

const PAGE_SIZE = 9;

interface SekolahSearchParams {
  q?: string;
  province?: string;
  regency?: string;
  status?: string;
  accreditation?: string;
  students?: string;
  sort?: string;
  page?: string;
}

async function DirectoryContent({
  searchParams,
}: {
  searchParams: Promise<SekolahSearchParams>;
}) {
  const sp = await searchParams;
  const q = sp.q ?? "";
  const provinceId = sp.province ?? "all";
  const regencyId = sp.regency ?? "all";
  const status: SchoolStatus | "all" =
    sp.status === "Negeri" || sp.status === "Swasta" ? sp.status : "all";
  const accreditation =
    sp.accreditation === "A" ||
    sp.accreditation === "B" ||
    sp.accreditation === "C" ||
    sp.accreditation === "BELUM_TERAKREDITASI" ||
    sp.accreditation === "BELUM_TERSEDIA"
      ? sp.accreditation
      : "all";

  const studentRange =
    sp.students === "under-100" ||
    sp.students === "100-500" ||
    sp.students === "501-1000" ||
    sp.students === "over-1000"
      ? sp.students
      : "all";
  const sortBy: SortOption =
    sp.sort === "name-desc" ||
    sp.sort === "students-desc" ||
    sp.sort === "npsn-asc"
      ? sp.sort
      : "name-asc";
  const parsedPage = Number.parseInt(sp.page ?? "1", 10);
  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  const [provincesRes, regenciesRes, schoolsRes] = await Promise.all([
    getProvinces(),
    getRegencies(provinceId),
    getPublishedSchools({
      query: q,
      provinceId,
      regencyId,
      status,
      accreditation,
      studentRange,
      sortBy,
      page,
      pageSize: PAGE_SIZE,
    }),
  ]);

  return (
    <SchoolDirectoryClient
      schools={schoolsRes.schools}
      totalCount={schoolsRes.totalCount}
      provinces={provincesRes.provinces}
      regencies={regenciesRes.regencies}
      schemaReady={
        schoolsRes.schemaReady &&
        provincesRes.schemaReady &&
        regenciesRes.schemaReady
      }
      errorMessage={
        schoolsRes.errorMessage ??
        provincesRes.errorMessage ??
        regenciesRes.errorMessage
      }
      initialFilters={{
        q,
        provinceId,
        regencyId,
        status,
        accreditation,
        studentRange,
        sortBy,
        page,
        pageSize: PAGE_SIZE,
      }}
    />
  );
}

export default function SekolahPage({
  searchParams,
}: {
  searchParams: Promise<SekolahSearchParams>;
}) {
  return (
    <PublicShell>
      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="mb-8 space-y-2">
          <p className="text-xs font-semibold tracking-wider text-primary uppercase">
            Direktori SMK Indonesia
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Jelajahi Sekolah Menengah Kejuruan
          </h1>
          <p className="max-w-2xl text-sm text-muted-foreground sm:text-base">
            Temukan informasi profil SMK berdasarkan nama sekolah, NPSN,
            wilayah provinsi dan kabupaten/kota, serta status sekolah.
          </p>
        </div>

        <Suspense fallback={<SchoolGridSkeleton count={6} />}>
          <DirectoryContent searchParams={searchParams} />
        </Suspense>
      </section>
    </PublicShell>
  );
}
