"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Building2,
  ExternalLink,
  FileSpreadsheet,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { Logo } from "@/components/layout/logo";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import type { AdminSessionUser } from "@/lib/auth/admin";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

const ADMIN_NAV = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  {
    href: "/admin/sekolah",
    label: "Manajemen Sekolah",
    icon: Building2,
    exact: false,
  },
  {
    href: "/admin/import",
    label: "Import CSV / Excel",
    icon: FileSpreadsheet,
    exact: false,
  },
];

interface AdminShellProps {
  title: string;
  description?: string;
  admin: AdminSessionUser;
  children: React.ReactNode;
}

function AdminNavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();

  function isActive(href: string, exact: boolean) {
    if (exact) return pathname === href;
    return pathname.startsWith(href);
  }

  return (
    <nav className="space-y-1" aria-label="Navigasi Admin">
      {ADMIN_NAV.map((item) => {
        const Icon = item.icon;
        const active = isActive(item.href, item.exact);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={cn(
              "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
              active
                ? "bg-primary text-primary-foreground shadow-xs"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
          >
            <Icon className="h-4 w-4 shrink-0" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function AdminShell({
  title,
  description,
  admin,
  children,
}: AdminShellProps) {
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  async function handleLogout() {
    setIsLoggingOut(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signOut();
      if (error) {
        toast.error("Gagal logout", { description: error.message });
        return;
      }

      toast.success("Berhasil keluar", {
        description: "Sesi admin telah diakhiri.",
      });
      router.replace("/admin/login?reason=logged_out");
      router.refresh();
    } catch {
      toast.error("Gagal mengakhiri sesi");
    } finally {
      setIsLoggingOut(false);
    }
  }

  const displayName = admin.fullName?.trim() || admin.email;

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between">
      <div className="space-y-6 p-4">
        <div className="px-1 pt-1">
          <Logo href="/admin" subtitle="Admin Panel" />
        </div>

        <Suspense fallback={null}>
          <AdminNavLinks onNavigate={() => setMobileOpen(false)} />
        </Suspense>
      </div>

      <div className="space-y-3 border-t border-border p-4">
        <div className="rounded-lg border border-border/80 bg-muted/30 p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-xs font-semibold text-foreground">
              {displayName}
            </span>
            <Badge
              variant="secondary"
              className="shrink-0 bg-indigo-50 text-[10px] font-medium text-primary border border-indigo-200/70"
            >
              {admin.role}
            </Badge>
          </div>
          <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
            {admin.email}
          </p>
        </div>

        <div className="space-y-1.5">
          <Link
            href="/"
            className={cn(
              buttonVariants({ variant: "outline", size: "sm" }),
              "w-full justify-start"
            )}
          >
            <ExternalLink className="h-4 w-4" />
            Lihat Situs Publik
          </Link>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={isLoggingOut}
            onClick={handleLogout}
            className="w-full justify-start text-muted-foreground hover:text-destructive"
          >
            {isLoggingOut ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <LogOut className="h-4 w-4" />
            )}
            {isLoggingOut ? "Keluar..." : "Keluar"}
          </Button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50/70">
      {/* Sidebar Desktop */}
      <aside className="hidden w-64 shrink-0 border-r border-border bg-background lg:block">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Area Konten */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-background/90 px-4 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3">
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger
                render={
                  <Button
                    variant="outline"
                    size="icon-sm"
                    className="lg:hidden"
                    aria-label="Buka menu admin"
                  />
                }
              >
                <Menu className="h-4 w-4" />
              </SheetTrigger>
              <SheetContent side="left" className="w-64 p-0">
                <SheetHeader className="sr-only">
                  <SheetTitle>Navigasi Admin SchoolFinder</SheetTitle>
                </SheetHeader>
                {sidebarContent}
              </SheetContent>
            </Sheet>

            <div>
              <h1 className="text-base font-semibold tracking-tight sm:text-lg">
                {title}
              </h1>
              {description ? (
                <p className="hidden text-xs text-muted-foreground sm:block">
                  {description}
                </p>
              ) : null}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Badge
              variant="secondary"
              className="hidden items-center gap-1 border border-emerald-200 bg-emerald-50 text-[11px] text-emerald-800 sm:inline-flex"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              {admin.email}
            </Badge>
            <Link
              href="/sekolah"
              className={cn(
                buttonVariants({ variant: "ghost", size: "sm" }),
                "hidden sm:inline-flex"
              )}
            >
              Direktori Publik
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
