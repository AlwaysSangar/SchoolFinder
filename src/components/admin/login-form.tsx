"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  ArrowLeft,
  Eye,
  EyeOff,
  Info,
  Loader2,
  LockKeyhole,
} from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Logo } from "@/components/layout/logo";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { loginSchema, type LoginFormValues } from "@/lib/validations/auth";

interface LoginFormProps {
  initialNotice?: string | null;
  initialNoticeType?: "error" | "info" | null;
  hasNonAdminSession?: boolean;
}

function mapAuthErrorMessage(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes("invalid login credentials")) {
    return "Email atau password yang Anda masukkan salah.";
  }
  if (lower.includes("email not confirmed")) {
    return "Email belum dikonfirmasi. Pastikan akun sudah terkonfirmasi di Supabase Auth.";
  }
  if (lower.includes("too many requests")) {
    return "Terlalu banyak percobaan login. Silakan tunggu beberapa saat lalu coba lagi.";
  }
  return `Gagal masuk: ${message}`;
}

export function LoginForm({
  initialNotice = null,
  initialNoticeType = null,
  hasNonAdminSession = false,
}: LoginFormProps) {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState<string | null>(
    initialNoticeType === "error" ? initialNotice : null
  );

  // Jika ada sesi non-admin yang masih aktif, bersihkan secara otomatis
  useEffect(() => {
    if (!hasNonAdminSession) return;
    const supabase = createClient();
    void supabase.auth.signOut();
  }, [hasNonAdminSession]);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  async function onSubmit(values: LoginFormValues) {
    setFormError(null);

    try {
      const supabase = createClient();
      const { data, error } = await supabase.auth.signInWithPassword({
        email: values.email.trim(),
        password: values.password,
      });

      if (error || !data.user) {
        const message = error
          ? mapAuthErrorMessage(error.message)
          : "Login gagal. Silakan coba kembali.";
        setFormError(message);
        return;
      }

      // Verifikasi role admin langsung dari tabel profiles di database
      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", data.user.id)
        .maybeSingle();

      if (profileError || !profile || profile.role !== "admin") {
        await supabase.auth.signOut();
        const message =
          "Akses ditolak. Akun ini tidak memiliki role admin pada database.";
        setFormError(message);
        toast.error("Akses Admin Ditolak", { description: message });
        return;
      }

      toast.success("Berhasil masuk", {
        description: "Selamat datang di Dashboard Admin SchoolFinder.",
      });
      router.replace("/admin");
      router.refresh();
    } catch {
      setFormError(
        "Terjadi kesalahan koneksi saat menghubungi layanan autentikasi."
      );
    }
  }

  return (
    <div className="w-full max-w-md space-y-5">
      <div className="flex flex-col items-center space-y-2 text-center">
        <Logo href="/" subtitle="Portal Administrasi" />
      </div>

      {initialNotice && initialNoticeType === "info" ? (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-indigo-200 bg-indigo-50/70 px-4 py-3 text-xs text-indigo-950"
        >
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <p className="leading-relaxed">{initialNotice}</p>
        </div>
      ) : null}

      <Card className="border-border/80 shadow-sm">
        <CardHeader className="space-y-1">
          <div className="flex items-center gap-2 text-primary">
            <LockKeyhole className="h-4 w-4" />
            <span className="text-xs font-semibold tracking-wider uppercase">
              Akses Terbatas
            </span>
          </div>
          <CardTitle className="text-xl font-bold">
            Masuk Dashboard Admin
          </CardTitle>
          <CardDescription>
            Masukkan email dan password akun admin pengelola data SchoolFinder.
          </CardDescription>
        </CardHeader>

        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <CardContent className="space-y-4">
            {formError ? (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-xs text-destructive"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{formError}</span>
              </div>
            ) : null}

            <div className="space-y-1.5">
              <Label htmlFor="email">Email Admin</Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="admin@schoolfinder.id"
                aria-invalid={Boolean(errors.email)}
                {...register("email")}
              />
              {errors.email ? (
                <p className="text-xs text-destructive">
                  {errors.email.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="••••••••"
                  className="pr-10"
                  aria-invalid={Boolean(errors.password)}
                  {...register("password")}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  aria-label={
                    showPassword ? "Sembunyikan password" : "Lihat password"
                  }
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {errors.password ? (
                <p className="text-xs text-destructive">
                  {errors.password.message}
                </p>
              ) : null}
            </div>
          </CardContent>

          <CardFooter className="flex flex-col gap-3 border-t border-border/60 bg-muted/20 pt-4">
            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Memverifikasi akun...
                </>
              ) : (
                "Masuk ke Dashboard"
              )}
            </Button>

            <div className="flex w-full items-center justify-between text-xs text-muted-foreground">
              <Link
                href="/"
                className={cn(
                  buttonVariants({ variant: "ghost", size: "xs" }),
                  "px-1"
                )}
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Kembali ke Beranda
              </Link>
              <span>Pendaftaran publik dinonaktifkan</span>
            </div>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
