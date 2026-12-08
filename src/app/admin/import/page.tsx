import { Suspense } from "react";
import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/admin-shell";
import { ImportWizardClient } from "@/components/admin/import-wizard-client";
import { StatsSkeleton } from "@/components/layout/page-loading";
import { requireAdminSession } from "@/lib/auth/admin";
import { getAdminImportData } from "@/services/admin-import";

export const metadata: Metadata = {
  title: "Import Data Sekolah",
  description: "Unggah data SMK dalam format CSV dan Excel ke SchoolFinder.",
};

async function ProtectedAdminImport() {
  const [admin, importData] = await Promise.all([
    requireAdminSession(),
    getAdminImportData(),
  ]);

  return (
    <AdminShell
      title="Import Data Sekolah"
      description="Unggah CSV / Excel, petakan kolom, validasi baris, dan impor ke database"
      admin={admin}
    >
      <ImportWizardClient
        provinces={importData.provinces}
        regencies={importData.regencies}
        importLogs={importData.importLogs}
        errorMessage={importData.errorMessage}
      />
    </AdminShell>
  );
}

export default function AdminImportPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl p-6">
          <StatsSkeleton />
        </div>
      }
    >
      <ProtectedAdminImport />
    </Suspense>
  );
}
