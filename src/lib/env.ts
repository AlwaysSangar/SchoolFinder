/**
 * Mengambil konfigurasi publik Supabase dari environment variables.
 * Hanya menggunakan URL project dan Publishable Key (aman untuk browser & SSR).
 */
export function getSupabasePublicEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const publishableKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";

  return {
    url,
    publishableKey,
    isConfigured: Boolean(url.trim() && publishableKey.trim()),
  };
}
