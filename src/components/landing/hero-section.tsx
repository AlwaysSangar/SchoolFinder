"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Compass, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export function HeroSection() {
  const router = useRouter();
  const [query, setQuery] = useState("");

  function handleSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = query.trim();
    if (trimmed) {
      router.push(`/sekolah?q=${encodeURIComponent(trimmed)}`);
      return;
    }
    router.push("/sekolah");
  }

  return (
    <section className="relative overflow-hidden border-b border-border/70 bg-gradient-to-b from-indigo-50/70 via-background to-background">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-22">
        <div className="mx-auto max-w-3xl text-center">
          <Badge
            variant="secondary"
            className="mb-5 border border-indigo-200/80 bg-indigo-50 px-3 py-1 text-xs font-medium text-primary"
          >
            <Compass className="mr-1.5 h-3.5 w-3.5" />
            Platform Direktori SMK Indonesia
          </Badge>

          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-5xl sm:leading-[1.12]">
            Temukan Sekolah Kejuruan di Seluruh Indonesia
          </h1>

          <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            Jelajahi informasi Sekolah Menengah Kejuruan di Indonesia dengan
            mudah melalui satu platform.
          </p>

          <form
            onSubmit={handleSearch}
            className="mx-auto mt-8 flex max-w-2xl flex-col gap-2.5 rounded-xl border border-border/90 bg-background p-2 shadow-sm sm:flex-row sm:items-center"
          >
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari nama sekolah atau nomor NPSN (contoh: 20101483)..."
                aria-label="Cari sekolah berdasarkan nama atau NPSN"
                className="h-10 border-0 bg-transparent pl-9 text-sm shadow-none focus-visible:ring-0"
              />
            </div>
            <Button type="submit" size="lg" className="h-10 px-5">
              Cari Sekolah
            </Button>
          </form>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/sekolah"
              className={cn(
                buttonVariants({ variant: "default", size: "lg" }),
                "h-10 px-5"
              )}
            >
              Jelajahi Sekolah
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/statistik"
              className={cn(
                buttonVariants({ variant: "outline", size: "lg" }),
                "h-10 px-5"
              )}
            >
              Lihat Statistik Persebaran
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
