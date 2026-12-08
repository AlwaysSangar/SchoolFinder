import { z } from "zod";

export const schoolFormSchema = z.object({
  npsn: z
    .string()
    .trim()
    .regex(/^\d{8}$/, "NPSN harus terdiri dari tepat 8 digit angka"),
  name: z
    .string()
    .trim()
    .min(3, "Nama sekolah minimal 3 karakter")
    .max(150, "Nama sekolah maksimal 150 karakter"),
  status: z.enum(["Negeri", "Swasta", ""]),
  province_id: z.string().min(1, "Provinsi wajib dipilih"),
  regency_id: z.string().min(1, "Kabupaten/kota wajib dipilih"),
  district: z.string().trim().optional().or(z.literal("")),
  address: z.string().trim().optional().or(z.literal("")),
  phone: z.string().trim().optional().or(z.literal("")),
  email: z
    .string()
    .trim()
    .email("Format email sekolah tidak valid")
    .optional()
    .or(z.literal("")),
  website: z
    .string()
    .trim()
    .url("URL website harus diawali http:// atau https://")
    .optional()
    .or(z.literal("")),
  accreditation: z.string().trim().optional().or(z.literal("")),
  student_count: z
    .string()
    .trim()
    .refine(
      (val) => val === "" || (/^\d+$/.test(val) && Number(val) >= 0),
      "Jumlah peserta didik harus berupa angka positif"
    ),
  description: z.string().trim().optional().or(z.literal("")),
  is_published: z.boolean(),
});

export type SchoolFormValues = z.infer<typeof schoolFormSchema>;
