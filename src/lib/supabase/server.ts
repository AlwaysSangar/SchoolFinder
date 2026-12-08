import { createServerClient } from "@supabase/ssr";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { getSupabasePublicEnv } from "@/lib/env";
import type { Database } from "@/types/database";

/**
 * Membuat Supabase client untuk Server Components, Server Actions, dan Route Handlers.
 * Menggunakan cookies Next.js agar sesi pengguna tetap sinkron secara aman.
 */
export async function createClient() {
  const { url, publishableKey, isConfigured } = getSupabasePublicEnv();

  if (!isConfigured) {
    throw new Error(
      "Konfigurasi Supabase (.env.local) belum lengkap: pastikan NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY terisi."
    );
  }

  // Tandai operasi request-time I/O sebelum membaca cookies dan memanggil Supabase Auth
  // (GoTrueClient membaca Date.now() saat mengecek masa berlaku sesi dari cookie).
  await io();
  const cookieStore = await cookies();

  return createServerClient<Database>(url, publishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        } catch {
          // Pemanggilan setAll dari Server Component diabaikan karena cookie ditulis oleh middleware.
        }
      },
    },
  });
}
