import { Suspense } from "react";
import { DirectoryPreview } from "@/components/landing/directory-preview";
import { FeaturesSection } from "@/components/landing/features-section";
import { HeroSection } from "@/components/landing/hero-section";
import { StatsPreview } from "@/components/landing/stats-preview";
import { StatsSummary } from "@/components/landing/stats-summary";
import {
  SchoolGridSkeleton,
  StatsSkeleton,
} from "@/components/layout/page-loading";
import { PublicShell } from "@/components/layout/public-shell";
import { getPublishedSchools, getSchoolStatistics } from "@/services/schools";

async function LandingLiveSections() {
  const [stats, directory] = await Promise.all([
    getSchoolStatistics(),
    getPublishedSchools({ page: 1, pageSize: 3, sortBy: "name-asc" }),
  ]);

  return (
    <>
      <StatsSummary stats={stats} />
      <FeaturesSection />
      <DirectoryPreview
        schools={directory.schools}
        schemaReady={directory.schemaReady}
      />
      <StatsPreview data={stats.byProvince} schemaReady={stats.schemaReady} />
    </>
  );
}

function LandingFallback() {
  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-10 sm:px-6">
      <StatsSkeleton />
      <SchoolGridSkeleton count={3} />
    </div>
  );
}

export default function HomePage() {
  return (
    <PublicShell>
      <HeroSection />
      <Suspense fallback={<LandingFallback />}>
        <LandingLiveSections />
      </Suspense>
    </PublicShell>
  );
}
