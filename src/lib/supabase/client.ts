import { createBrowserClient } from "@supabase/ssr";
import { getSupabasePublicEnv } from "@/lib/env";
import type { Database } from "@/types/database";

/**
 * Membuat Supabase client untuk Browser / Client Components.
 * Hanya menggunakan URL project dan Publishable Key dari environment variables.
 */
export function createClient() {
  const { url, publishableKey, isConfigured } = getSupabasePublicEnv();

  if (!isConfigured) {
    throw new Error(
      "Konfigurasi Supabase (.env.local) belum lengkap: pastikan NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY terisi."
    );
  }

  return createBrowserClient<Database>(url, publishableKey);
}
