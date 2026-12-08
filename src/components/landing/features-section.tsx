import {
  BarChart3,
  FileSpreadsheet,
  Filter,
  SearchCheck,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const FEATURES = [
  {
    title: "Pencarian Nama & NPSN",
    description:
      "Temukan data SMK dengan cepat menggunakan nama sekolah maupun Nomor Pokok Sekolah Nasional (NPSN).",
    icon: SearchCheck,
  },
  {
    title: "Filter Wilayah Terstruktur",
    description:
      "Saring sekolah berdasarkan provinsi, kabupaten/kota, serta status sekolah Negeri atau Swasta.",
    icon: Filter,
  },
  {
    title: "Statistik Persebaran",
    description:
      "Visualisasi grafik perbandingan SMK Negeri vs Swasta dan persebaran per provinsi secara transparan.",
    icon: BarChart3,
  },
  {
    title: "Import CSV & Excel Aman",
    description:
      "Panel admin dilengkapi validasi baris, preview kolom, deteksi duplikat NPSN, dan riwayat import.",
    icon: FileSpreadsheet,
  },
];

export function FeaturesSection() {
  return (
    <section className="border-y border-border/70 bg-slate-50/60 py-14">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-semibold tracking-wider text-primary uppercase">
            Keunggulan SchoolFinder
          </p>
          <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Dirancang untuk pencarian informasi SMK yang cepat dan rapi
          </h2>
          <p className="text-sm text-muted-foreground sm:text-base">
            Mulai dari siswa, guru, hingga pengelola data dapat mengakses
            direktori pendidikan kejuruan dalam satu tempat.
          </p>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <Card
                key={feature.title}
                className="border-border/80 bg-background shadow-none"
              >
                <CardHeader className="space-y-3 pb-2">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Icon className="h-5 w-5" />
                  </div>
                  <CardTitle className="text-base font-semibold">
                    {feature.title}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {feature.description}
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
}
