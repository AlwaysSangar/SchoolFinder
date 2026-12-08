"use client";

import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, Loader2 } from "lucide-react";
import { Controller, useForm, useWatch } from "react-hook-form";
import type { ActionResult } from "@/app/admin/sekolah/actions";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  schoolFormSchema,
  type SchoolFormValues,
} from "@/lib/validations/school";
import type { Province, Regency, School } from "@/types";

interface SchoolFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingSchool: School | null;
  provinces: Province[];
  regencies: Regency[];
  onSave: (values: SchoolFormValues) => Promise<ActionResult>;
}

export function SchoolFormDialog({
  open,
  onOpenChange,
  editingSchool,
  provinces,
  regencies,
  onSave,
}: SchoolFormDialogProps) {
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    control,
    handleSubmit,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<SchoolFormValues>({
    resolver: zodResolver(schoolFormSchema),
    defaultValues: {
      npsn: "",
      name: "",
      status: "",
      province_id: "",
      regency_id: "",
      district: "",
      address: "",
      phone: "",
      email: "",
      website: "",
      accreditation: "",
      student_count: "",
      description: "",
      is_published: false,
    },
  });

  const selectedProvinceId = useWatch({ control, name: "province_id" });
  const filteredRegencies = regencies.filter(
    (reg) => reg.province_id === selectedProvinceId
  );

  useEffect(() => {
    if (!open) return;
    if (editingSchool) {
      reset({
        npsn: editingSchool.npsn,
        name: editingSchool.name,
        status: editingSchool.status ?? "",
        province_id: editingSchool.province_id,
        regency_id: editingSchool.regency_id,
        district: editingSchool.district ?? "",
        address: editingSchool.address ?? "",
        phone: editingSchool.phone ?? "",
        email: editingSchool.email ?? "",
        website: editingSchool.website ?? "",
        accreditation: editingSchool.accreditation ?? "",
        student_count:
          editingSchool.student_count !== null
            ? String(editingSchool.student_count)
            : "",
        description: editingSchool.description ?? "",
        is_published: editingSchool.is_published,
      });
    } else {
      reset({
        npsn: "",
        name: "",
        status: "",
        province_id: "",
        regency_id: "",
        district: "",
        address: "",
        phone: "",
        email: "",
        website: "",
        accreditation: "",
        student_count: "",
        description: "",
        is_published: false,
      });
    }
  }, [open, editingSchool, reset]);

  async function handleFormSubmit(values: SchoolFormValues) {
    setServerError(null);
    const result = await onSave(values);
    if (!result.success) {
      setServerError(result.message);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!isSubmitting) {
          setServerError(null);
          onOpenChange(nextOpen);
        }
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {editingSchool ? "Edit Data Sekolah" : "Tambah Sekolah Baru"}
          </DialogTitle>
          <DialogDescription>
            Lengkapi profil SMK di bawah ini. Data baru secara default berstatus
            Draft (belum dipublikasikan) sebelum diperiksa.
          </DialogDescription>
        </DialogHeader>

        {provinces.length === 0 ? (
          <div
            role="status"
            className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs text-amber-900"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <span>
              Data master wilayah (<code>provinces</code> dan{" "}
              <code>regencies</code>) di Supabase masih kosong. Isi data
              provinsi dan kabupaten/kota terlebih dahulu sebelum menambahkan
              sekolah.
            </span>
          </div>
        ) : null}

        {serverError ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-xs text-destructive"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{serverError}</span>
          </div>
        ) : null}

        <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="npsn">NPSN *</Label>
              <Input
                id="npsn"
                placeholder="8 digit angka"
                maxLength={8}
                aria-invalid={Boolean(errors.npsn)}
                disabled={isSubmitting}
                {...register("npsn")}
              />
              {errors.npsn ? (
                <p className="text-xs text-destructive">{errors.npsn.message}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="status">Status Sekolah</Label>
              <Controller
                name="status"
                control={control}
                render={({ field }) => (
                  <Select
                    value={field.value || "none"}
                    onValueChange={(val) =>
                      field.onChange(
                        val === "Negeri" || val === "Swasta" ? val : ""
                      )
                    }
                    disabled={isSubmitting}
                  >
                    <SelectTrigger id="status" className="w-full">
                      <SelectValue placeholder="Belum tersedia / Pilih status">
                        {(val: string | null) =>
                          val === "Negeri" || val === "Swasta"
                            ? val
                            : "Belum tersedia"
                        }
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Belum tersedia</SelectItem>
                      <SelectItem value="Negeri">Negeri</SelectItem>
                      <SelectItem value="Swasta">Swasta</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
              {errors.status ? (
                <p className="text-xs text-destructive">
                  {errors.status.message}
                </p>
              ) : null}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="name">Nama Sekolah *</Label>
            <Input
              id="name"
              placeholder="Contoh: SMKN 1 Jakarta"
              aria-invalid={Boolean(errors.name)}
              disabled={isSubmitting}
              {...register("name")}
            />
            {errors.name ? (
              <p className="text-xs text-destructive">{errors.name.message}</p>
            ) : null}
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="province_id">Provinsi *</Label>
              <Controller
                name="province_id"
                control={control}
                render={({ field }) => (
                  <Select
                    value={field.value}
                    onValueChange={(val) => {
                      field.onChange(val ?? "");
                      setValue("regency_id", "");
                    }}
                    disabled={isSubmitting || provinces.length === 0}
                  >
                    <SelectTrigger id="province_id" className="w-full">
                      <SelectValue placeholder="Pilih provinsi">
                        {(val: string | null) =>
                          (val && provinces.find((p) => p.id === val)?.name) ||
                          "Pilih provinsi"
                        }
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {provinces.map((prov) => (
                        <SelectItem key={prov.id} value={prov.id}>
                          {prov.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              {errors.province_id ? (
                <p className="text-xs text-destructive">
                  {errors.province_id.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="regency_id">Kabupaten/Kota *</Label>
              <Controller
                name="regency_id"
                control={control}
                render={({ field }) => (
                  <Select
                    value={field.value}
                    onValueChange={(val) => field.onChange(val ?? "")}
                    disabled={
                      isSubmitting ||
                      !selectedProvinceId ||
                      filteredRegencies.length === 0
                    }
                  >
                    <SelectTrigger id="regency_id" className="w-full">
                      <SelectValue
                        placeholder={
                          !selectedProvinceId
                            ? "Pilih provinsi dulu"
                            : filteredRegencies.length === 0
                              ? "Belum ada kab/kota"
                              : "Pilih kab/kota"
                        }
                      >
                        {(val: string | null) =>
                          (val &&
                            filteredRegencies.find((r) => r.id === val)
                              ?.name) ||
                          (!selectedProvinceId
                            ? "Pilih provinsi dulu"
                            : filteredRegencies.length === 0
                              ? "Belum ada kab/kota"
                              : "Pilih kab/kota")
                        }
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {filteredRegencies.map((reg) => (
                        <SelectItem key={reg.id} value={reg.id}>
                          {reg.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              {errors.regency_id ? (
                <p className="text-xs text-destructive">
                  {errors.regency_id.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="district">Kecamatan</Label>
              <Input
                id="district"
                placeholder="Nama kecamatan (opsional)"
                aria-invalid={Boolean(errors.district)}
                disabled={isSubmitting}
                {...register("district")}
              />
              {errors.district ? (
                <p className="text-xs text-destructive">
                  {errors.district.message}
                </p>
              ) : null}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="address">Alamat Lengkap</Label>
            <Textarea
              id="address"
              rows={2}
              placeholder="Jalan, nomor, kelurahan/desa (opsional)..."
              aria-invalid={Boolean(errors.address)}
              disabled={isSubmitting}
              {...register("address")}
            />
            {errors.address ? (
              <p className="text-xs text-destructive">
                {errors.address.message}
              </p>
            ) : null}
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="phone">Telepon</Label>
              <Input
                id="phone"
                placeholder="(021) ..."
                disabled={isSubmitting}
                {...register("phone")}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="info@sekolah.sch.id"
                aria-invalid={Boolean(errors.email)}
                disabled={isSubmitting}
                {...register("email")}
              />
              {errors.email ? (
                <p className="text-xs text-destructive">{errors.email.message}</p>
              ) : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="website">Website</Label>
              <Input
                id="website"
                placeholder="https://..."
                aria-invalid={Boolean(errors.website)}
                disabled={isSubmitting}
                {...register("website")}
              />
              {errors.website ? (
                <p className="text-xs text-destructive">
                  {errors.website.message}
                </p>
              ) : null}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="accreditation">Akreditasi</Label>
              <Input
                id="accreditation"
                placeholder="Contoh: A / B / C"
                disabled={isSubmitting}
                {...register("accreditation")}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="student_count">Jumlah Peserta Didik</Label>
              <Input
                id="student_count"
                type="text"
                inputMode="numeric"
                placeholder="Contoh: 1200"
                aria-invalid={Boolean(errors.student_count)}
                disabled={isSubmitting}
                {...register("student_count")}
              />
              {errors.student_count ? (
                <p className="text-xs text-destructive">
                  {errors.student_count.message}
                </p>
              ) : null}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="description">Deskripsi</Label>
            <Textarea
              id="description"
              rows={2}
              placeholder="Ringkasan profil atau kompetensi keahlian sekolah..."
              disabled={isSubmitting}
              {...register("description")}
            />
          </div>

          <label className="flex items-center gap-2.5 rounded-lg border border-border/80 bg-muted/30 p-3 text-sm">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-border accent-primary"
              disabled={isSubmitting}
              {...register("is_published")}
            />
            <span>
              Publikasikan ke direktori publik{" "}
              <span className="text-xs text-muted-foreground">
                (hapus centang untuk menyimpan sebagai Draft)
              </span>
            </span>
          </label>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              disabled={isSubmitting}
              onClick={() => onOpenChange(false)}
            >
              Batal
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting || provinces.length === 0}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Menyimpan...
                </>
              ) : editingSchool ? (
                "Simpan Perubahan"
              ) : (
                "Simpan Sekolah"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
