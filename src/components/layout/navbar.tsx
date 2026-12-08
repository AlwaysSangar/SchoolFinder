"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, Building2, Home, Lock, Menu } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Logo } from "@/components/layout/logo";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/", label: "Beranda", icon: Home },
  { href: "/sekolah", label: "Direktori Sekolah", icon: Building2 },
  { href: "/statistik", label: "Statistik", icon: BarChart3 },
];

function DesktopNavLinks() {
  const pathname = usePathname();

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname.startsWith(href);
  };

  return (
    <nav className="hidden items-center gap-1 md:flex" aria-label="Utama">
      {NAV_ITEMS.map((item) => {
        const active = isActive(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "rounded-lg px-3 py-2 text-sm font-medium transition-colors",
              active
                ? "bg-primary/10 text-primary"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

function MobileNavLinks({ onNavigate }: { onNavigate: () => void }) {
  const pathname = usePathname();

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname.startsWith(href);
  };

  return (
    <nav className="flex flex-col gap-1.5 p-4" aria-label="Mobile">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = isActive(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
              active
                ? "bg-primary/10 text-primary"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
          >
            <Icon className="h-4 w-4" />
            {item.label}
          </Link>
        );
      })}
      <div className="my-2 border-t border-border pt-3">
        <Link
          href="/admin/login"
          onClick={onNavigate}
          className={cn(
            buttonVariants({ variant: "default" }),
            "w-full justify-center"
          )}
        >
          <Lock className="h-4 w-4" />
          Portal Admin
        </Link>
      </div>
    </nav>
  );
}

export function Navbar() {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border/80 bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Logo subtitle="Direktori SMK Indonesia" />

        <Suspense
          fallback={
            <div className="hidden h-9 w-64 md:block" aria-hidden="true" />
          }
        >
          <DesktopNavLinks />
        </Suspense>

        <div className="flex items-center gap-2">
          <Link
            href="/admin/login"
            className={cn(
              buttonVariants({ variant: "outline", size: "sm" }),
              "hidden md:inline-flex"
            )}
          >
            <Lock className="h-3.5 w-3.5" />
            Portal Admin
          </Link>

          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger
              render={
                <Button
                  variant="outline"
                  size="icon-sm"
                  className="md:hidden"
                  aria-label="Buka menu navigasi"
                />
              }
            >
              <Menu className="h-4 w-4" />
            </SheetTrigger>
            <SheetContent side="right" className="w-72">
              <SheetHeader className="border-b border-border pb-4 text-left">
                <SheetTitle>
                  <Logo href="/" />
                </SheetTitle>
              </SheetHeader>
              <Suspense fallback={null}>
                <MobileNavLinks onNavigate={() => setOpen(false)} />
              </Suspense>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
