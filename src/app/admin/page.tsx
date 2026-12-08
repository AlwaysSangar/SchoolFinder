import { Suspense } from "react";
import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/admin-shell";
import { AdminOverview } from "@/components/dashboard/admin-overview";
import { StatsSkeleton } from "@/components/layout/page-loading";
import { requireAdminSession } from "@/lib/auth/admin";
import { getAdminDashboardData } from "@/services/admin";

export const metadata: Metadata = {
  title: "Dashboard Admin",
  description: "Ringkasan statistik dan navigasi pengelolaan data SchoolFinder.",
};

async function ProtectedAdminOverview() {
  const admin = await requireAdminSession();
  const overview = await getAdminDashboardData();

  return (
    <AdminShell
      title="Dashboard Admin"
      description="Ringkasan data SMK dan aktivitas pengelolaan terbaru"
      admin={admin}
    >
      <AdminOverview admin={admin} overview={overview} />
    </AdminShell>
  );
}

export default function AdminDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl p-6">
          <StatsSkeleton />
        </div>
      }
    >
      <ProtectedAdminOverview />
    </Suspense>
  );
}
