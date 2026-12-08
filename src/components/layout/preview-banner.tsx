import { Info } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface PreviewBannerProps {
  message?: string;
  className?: string;
}

export function PreviewBanner({
  message = "Halaman ini menampilkan data contoh untuk Preview UI (Phase 3). Koneksi ke database Supabase akan diaktifkan pada Phase 4–7.",
  className,
}: PreviewBannerProps) {
  return (
    <div
      role="status"
      className={cn(
        "flex flex-col gap-2 rounded-xl border border-indigo-200/80 bg-indigo-50/70 px-4 py-3 text-xs text-indigo-950 sm:flex-row sm:items-center sm:justify-between",
        className
      )}
    >
      <div className="flex items-start gap-2.5 sm:items-center">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary sm:mt-0" />
        <p className="leading-relaxed">{message}</p>
      </div>
      <Badge
        variant="secondary"
        className="w-fit shrink-0 border border-indigo-200 bg-white text-[11px] font-medium text-primary"
      >
        Preview UI
      </Badge>
    </div>
  );
}
