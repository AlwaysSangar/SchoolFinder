import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export interface AdminSessionUser {
  id: string;
  email: string;
  fullName: string | null;
  role: "admin";
}

/**
 * Memverifikasi sesi pengguna dan role 'admin' langsung dari database (tabel profiles)
 * di sisi server. Jika tidak valid, pengguna langsung diarahkan ke /admin/login.
 */
export async function requireAdminSession(): Promise<AdminSessionUser> {
  const supabase = await createClient();

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    redirect("/admin/login?reason=auth_required");
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, full_name, role")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError || !profile || profile.role !== "admin") {
    redirect("/admin/login?reason=forbidden");
  }

  return {
    id: user.id,
    email: user.email ?? "",
    fullName: profile.full_name,
    role: "admin",
  };
}

/**
 * Mengambil sesi admin saat ini tanpa me-redirect (dipakai di /admin/login).
 */
export async function getCurrentAdminCheck(): Promise<{
  isAuthenticated: boolean;
  isAdmin: boolean;
  email: string | null;
}> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { isAuthenticated: false, isAdmin: false, email: null };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  return {
    isAuthenticated: true,
    isAdmin: profile?.role === "admin",
    email: user.email ?? null,
  };
}

/**
 * Memverifikasi sesi dan role 'admin' untuk Server Actions (tanpa redirect)
 * agar operasi mutasi aman mengembalikan error terstruktur jika ditolak.
 */
export async function verifyAdminAction() {
  const supabase = await createClient();

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return {
      ok: false as const,
      error: "Sesi Anda telah berakhir. Silakan login kembali sebagai admin.",
    };
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, full_name, role")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError || !profile || profile.role !== "admin") {
    return {
      ok: false as const,
      error: "Akses ditolak. Hanya akun dengan role admin yang diizinkan.",
    };
  }

  return {
    ok: true as const,
    supabase,
    admin: {
      id: user.id,
      email: user.email ?? "",
      fullName: profile.full_name,
      role: "admin" as const,
    },
  };
}
