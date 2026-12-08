import Link from "next/link";
import { ArrowUpRight, Award, MapPin, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { School } from "@/types";

interface SchoolCardProps {
  school: School;
  isPreview?: boolean;
}

export function SchoolCard({ school, isPreview = false }: SchoolCardProps) {
  return (
    <Card className="group flex h-full flex-col justify-between border-border/80 bg-card transition-all hover:border-primary/40 hover:shadow-sm">
      <CardHeader className="space-y-2.5 pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge variant="outline" className="font-mono text-[11px] font-medium">
            NPSN {school.npsn}
          </Badge>
          <div className="flex items-center gap-1.5">
            {isPreview ? (
              <Badge
                variant="secondary"
                className="bg-amber-50 text-[10px] font-medium text-amber-800 border border-amber-200/80"
              >
                Preview
              </Badge>
            ) : null}
            <Badge
              variant={school.status === "Negeri" ? "default" : "secondary"}
              className="text-[11px]"
            >
              {school.status ?? "Status belum tersedia"}
            </Badge>
          </div>
        </div>

        <CardTitle className="line-clamp-2 text-base leading-snug font-semibold group-hover:text-primary">
          <Link href={`/sekolah/${school.npsn}`} className="hover:underline">
            {school.name}
          </Link>
        </CardTitle>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col justify-between space-y-4 text-sm text-muted-foreground">
        <div className="space-y-2">
          <div className="flex items-start gap-2">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary/70" />
            <div className="space-y-0.5 text-xs leading-relaxed">
              <p className="font-medium text-foreground">
                {school.regency?.name ?? "Kabupaten/Kota belum tersedia"},{" "}
                {school.province?.name ?? "Provinsi belum tersedia"}
              </p>
              <p className="line-clamp-2 text-muted-foreground">
                {school.district ? `Kec. ${school.district}` : "Kecamatan belum tersedia"}{" "}
                · {school.address || "Alamat belum tersedia"}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
            <span className="inline-flex items-center gap-1">
              <Award className="h-3.5 w-3.5 text-muted-foreground" />
              Akreditasi:{" "}
              <strong className="font-medium text-foreground">
                {school.accreditation ?? "Belum tersedia"}
              </strong>
            </span>
            <span className="inline-flex items-center gap-1">
              <Users className="h-3.5 w-3.5 text-muted-foreground" />
              Siswa:{" "}
              <strong className="font-medium text-foreground">
                {school.student_count !== null
                  ? school.student_count.toLocaleString("id-ID")
                  : "Belum tersedia"}
              </strong>
            </span>
          </div>
        </div>

        <Link
          href={`/sekolah/${school.npsn}`}
          className="inline-flex items-center gap-1 pt-1 text-xs font-medium text-primary hover:underline"
        >
          Lihat detail sekolah
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </CardContent>
    </Card>
  );
}
