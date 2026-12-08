import Link from "next/link";
import {
  ArrowLeft,
  Award,
  Building2,
  ExternalLink,
  Globe,
  Mail,
  MapPin,
  Phone,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import type { School } from "@/types";

interface InfoRowProps {
  icon: typeof MapPin;
  label: string;
  value: React.ReactNode;
}

function InfoRow({ icon: Icon, label, value }: InfoRowProps) {
  return (
    <div className="flex items-start gap-3 rounded-lg border border-border/70 bg-muted/20 p-3.5">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
        <Icon className="h-4 w-4" />
      </div>
      <div className="min-w-0 space-y-0.5">
        <p className="text-xs font-medium text-muted-foreground">{label}</p>
        <div className="text-sm font-medium break-words text-foreground">
          {value}
        </div>
      </div>
    </div>
  );
}

export function SchoolDetailView({ school }: { school: School }) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/sekolah"
          className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali ke Direktori
        </Link>
      </div>

      <Card className="border-border/80 shadow-xs">
        <CardHeader className="space-y-4 pb-5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline" className="font-mono text-xs">
              NPSN: {school.npsn}
            </Badge>
            <Badge variant={school.status === "Negeri" ? "default" : "secondary"}>
              {school.status ? `SMK ${school.status}` : "Status belum tersedia"}
            </Badge>
            <Badge variant="outline">
              Akreditasi: {school.accreditation ?? "Belum tersedia"}
            </Badge>
          </div>

          <div>
            <CardTitle className="text-2xl font-bold tracking-tight sm:text-3xl">
              {school.name}
            </CardTitle>
            <p className="mt-2 flex items-center gap-1.5 text-sm text-muted-foreground">
              <MapPin className="h-4 w-4 text-primary" />
              {school.regency?.name ?? "Belum tersedia"},{" "}
              {school.province?.name ?? "Belum tersedia"}
            </p>
          </div>
        </CardHeader>

        <Separator />

        <CardContent className="space-y-6 pt-6">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <InfoRow
              icon={MapPin}
              label="Provinsi"
              value={school.province?.name ?? "Belum tersedia"}
            />
            <InfoRow
              icon={Building2}
              label="Kabupaten / Kota"
              value={school.regency?.name ?? "Belum tersedia"}
            />
            <InfoRow
              icon={MapPin}
              label="Kecamatan"
              value={school.district || "Belum tersedia"}
            />
            <InfoRow
              icon={Phone}
              label="Nomor Telepon"
              value={school.phone || "Belum tersedia"}
            />
            <InfoRow
              icon={Mail}
              label="Email"
              value={school.email || "Belum tersedia"}
            />
            <InfoRow
              icon={Globe}
              label="Website"
              value={
                school.website ? (
                  <a
                    href={school.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-primary hover:underline"
                  >
                    {school.website}
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                ) : (
                  "Belum tersedia"
                )
              }
            />
            <InfoRow
              icon={Award}
              label="Akreditasi"
              value={school.accreditation || "Belum tersedia"}
            />
            <InfoRow
              icon={Users}
              label="Jumlah Peserta Didik"
              value={
                school.student_count !== null
                  ? `${school.student_count.toLocaleString("id-ID")} siswa`
                  : "Belum tersedia"
              }
            />
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-lg border border-border/70 p-4">
              <h2 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                Alamat Lengkap
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-foreground">
                {school.address || "Belum tersedia"}
              </p>
            </div>

            <div className="rounded-lg border border-border/70 p-4">
              <h2 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                Deskripsi Sekolah
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-foreground">
                {school.description || "Belum tersedia"}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
