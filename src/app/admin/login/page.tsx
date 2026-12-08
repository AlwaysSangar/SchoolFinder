import { Suspense } from "react";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { LoginForm } from "@/components/admin/login-form";
import { Skeleton } from "@/components/ui/skeleton";
import { getCurrentAdminCheck } from "@/lib/auth/admin";

export const metadata: Metadata = {
  title: "Login Admin",
  description: "Masuk ke dashboard pengelola data SchoolFinder.",
};

interface LoginSearchParams {
  reason?: string;
}

function getNoticeFromReason(reason?: string): {
  notice: string | null;
  type: "error" | "info" | null;
} {
  if (reason === "forbidden") {
    return {
      notice:
        "Akses ditolak. Hanya akun dengan role admin yang dapat membuka dashboard pengelola.",
      type: "error",
    };
  }
  if (reason === "auth_required") {
    return {
      notice:
        "Silakan masuk terlebih dahulu dengan akun admin untuk mengakses halaman tersebut.",
      type: "info",
    };
  }
  if (reason === "logged_out") {
    return {
      notice: "Anda telah keluar dari Dashboard Admin.",
      type: "info",
    };
  }
  return { notice: null, type: null };
}

async function LoginContent({
  searchParams,
}: {
  searchParams: Promise<LoginSearchParams>;
}) {
  const [{ isAuthenticated, isAdmin }, sp] = await Promise.all([
    getCurrentAdminCheck(),
    searchParams,
  ]);

  if (isAdmin) {
    redirect("/admin");
  }

  const { notice, type } = getNoticeFromReason(sp.reason);
  const nonAdminActive = isAuthenticated && !isAdmin;

  return (
    <LoginForm
      initialNotice={
        nonAdminActive
          ? "Akun yang sedang aktif bukan merupakan admin. Sesi tersebut otomatis dikeluarkan."
          : notice
      }
      initialNoticeType={nonAdminActive ? "error" : type}
      hasNonAdminSession={nonAdminActive}
    />
  );
}

export default function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<LoginSearchParams>;
}) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50/80 px-4 py-12">
      <Suspense fallback={<Skeleton className="h-[420px] w-full max-w-md rounded-xl" />}>
        <LoginContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
