import { z } from "zod";
import type { Province, Regency, SchoolStatus } from "@/types";

export const MAX_IMPORT_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_IMPORT_ROWS = 2000;
export const PREVIEW_ROW_LIMIT = 20;
export const IMPORT_CHUNK_SIZE = 100;
export const IMPORT_DB_BATCH_SIZE = 50;

export type ImportFieldKey =
  | "npsn"
  | "name"
  | "status"
  | "address"
  | "province"
  | "regency"
  | "district"
  | "phone"
  | "email"
  | "website"
  | "accreditation"
  | "student_count"
  | "description";

export type ColumnMapping = Record<ImportFieldKey, string>;

export interface ImportFieldDefinition {
  key: ImportFieldKey;
  label: string;
  required: boolean;
  aliases: string[];
}

export const IMPORT_FIELDS: ImportFieldDefinition[] = [
  {
    key: "npsn",
    label: "NPSN",
    required: true,
    aliases: ["npsn", "kode npsn", "no npsn", "nomor npsn"],
  },
  {
    key: "name",
    label: "Nama Sekolah",
    required: true,
    aliases: ["nama sekolah", "nama", "school name", "nama smk", "sekolah"],
  },
  {
    key: "status",
    label: "Status",
    required: false,
    aliases: ["status", "status sekolah", "kepemilikan"],
  },
  {
    key: "address",
    label: "Alamat",
    required: false,
    aliases: ["alamat", "alamat lengkap", "address", "jalan"],
  },
  {
    key: "province",
    label: "Provinsi",
    required: true,
    aliases: ["provinsi", "propinsi", "province", "nama provinsi"],
  },
  {
    key: "regency",
    label: "Kabupaten/Kota",
    required: true,
    aliases: [
      "kabupaten/kota",
      "kabupaten kota",
      "kab/kota",
      "kab kota",
      "kabupaten",
      "kota",
      "regency",
      "kota/kabupaten",
    ],
  },
  {
    key: "district",
    label: "Kecamatan",
    required: false,
    aliases: ["kecamatan", "kec", "district"],
  },
  {
    key: "phone",
    label: "Telepon",
    required: false,
    aliases: ["telepon", "no telepon", "no telp", "telp", "phone", "hp"],
  },
  {
    key: "email",
    label: "Email",
    required: false,
    aliases: ["email", "e-mail", "surel"],
  },
  {
    key: "website",
    label: "Website",
    required: false,
    aliases: ["website", "web", "situs", "url"],
  },
  {
    key: "accreditation",
    label: "Akreditasi",
    required: false,
    aliases: ["akreditasi", "accreditation", "nilai akreditasi"],
  },
  {
    key: "student_count",
    label: "Jumlah Peserta Didik",
    required: false,
    aliases: [
      "jumlah peserta didik",
      "peserta didik",
      "jumlah siswa",
      "siswa",
      "student count",
      "student_count",
    ],
  },
  {
    key: "description",
    label: "Deskripsi",
    required: false,
    aliases: ["deskripsi", "keterangan", "description", "profil"],
  },
];

export interface ParsedTableData {
  headers: string[];
  rows: Record<string, string>[];
}

export interface ValidatedImportPayload {
  rowNumber: number;
  npsn: string;
  name: string;
  status: SchoolStatus | null;
  address: string | null;
  province_id: string;
  provinceName: string;
  regency_id: string;
  regencyName: string;
  district: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  accreditation: string | null;
  student_count: number | null;
  description: string | null;
}

export interface PreviewValidationRow {
  rowNumber: number;
  npsn: string;
  name: string;
  status: string;
  province: string;
  regency: string;
  category: "valid" | "invalid" | "duplicate";
  reasons: string[];
}

export interface ImportValidationSummary {
  totalRows: number;
  validRows: ValidatedImportPayload[];
  invalidRows: PreviewValidationRow[];
  duplicateRows: PreviewValidationRow[];
  previewRows: PreviewValidationRow[];
}

export function normalizeHeaderName(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[_-]+/g, " ")
    .replace(/\s*\/\s*/g, "/")
    .replace(/\s+/g, " ");
}

export function normalizeRegionText(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/^prov\.\s*/i, "provinsi ")
    .replace(/^kab\.\s*/i, "kabupaten ");
}

export function createEmptyMapping(): ColumnMapping {
  return {
    npsn: "",
    name: "",
    status: "",
    address: "",
    province: "",
    regency: "",
    district: "",
    phone: "",
    email: "",
    website: "",
    accreditation: "",
    student_count: "",
    description: "",
  };
}

export function autoMapColumns(headers: string[]): ColumnMapping {
  const mapping = createEmptyMapping();
  const normalizedHeaders = headers.map((h) => ({
    raw: h,
    normalized: normalizeHeaderName(h),
    plain: normalizeHeaderName(h).replace(/\//g, " "),
  }));
  const usedHeaders = new Set<string>();

  for (const field of IMPORT_FIELDS) {
    const match = normalizedHeaders.find((header) => {
      if (usedHeaders.has(header.raw)) return false;
      return field.aliases.some(
        (alias) => header.normalized === alias || header.plain === alias
      );
    });

    if (match) {
      mapping[field.key] = match.raw;
      usedHeaders.add(match.raw);
    }
  }

  return mapping;
}

const optionalEmailSchema = z.string().email("Format email tidak valid");
const optionalWebsiteSchema = z
  .string()
  .url("Format website harus diawali http:// atau https://");

function parseStatusValue(raw: string): {
  valid: boolean;
  value: SchoolStatus | null;
} {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: true, value: null };
  }
  const lower = trimmed.toLowerCase();
  if (lower === "negeri") return { valid: true, value: "Negeri" };
  if (lower === "swasta") return { valid: true, value: "Swasta" };
  return { valid: false, value: null };
}

function matchProvince(
  rawProvince: string,
  provinces: Province[]
): Province | null {
  const normalized = normalizeRegionText(rawProvince);
  if (!normalized) return null;

  const exact = provinces.find(
    (p) => normalizeRegionText(p.name) === normalized
  );
  if (exact) return exact;

  // Fallback jika user menulis "Provinsi Jawa Barat" sedangkan tabel berisi "Jawa Barat"
  const withoutPrefix = normalized.replace(/^provinsi\s+/i, "").trim();
  if (withoutPrefix) {
    return (
      provinces.find(
        (p) =>
          normalizeRegionText(p.name).replace(/^provinsi\s+/i, "").trim() ===
          withoutPrefix
      ) ?? null
    );
  }

  return null;
}

function matchRegency(
  rawRegency: string,
  provinceId: string,
  regencies: Regency[]
): Regency | null {
  const normalized = normalizeRegionText(rawRegency);
  if (!normalized) return null;

  return (
    regencies.find(
      (r) =>
        r.province_id === provinceId &&
        normalizeRegionText(r.name) === normalized
    ) ?? null
  );
}

/**
 * Memvalidasi seluruh baris hasil pembacaan CSV/Excel terhadap aturan schema
 * `schools`, referensi `provinces`/`regencies`, duplikat file, dan duplikat DB.
 */
export function validateImportRows(params: {
  rows: Record<string, string>[];
  mapping: ColumnMapping;
  provinces: Province[];
  regencies: Regency[];
  existingNpsns: Set<string>;
}): ImportValidationSummary {
  const { rows, mapping, provinces, regencies, existingNpsns } = params;

  const validRows: ValidatedImportPayload[] = [];
  const invalidRows: PreviewValidationRow[] = [];
  const duplicateRows: PreviewValidationRow[] = [];
  const allClassified: PreviewValidationRow[] = [];

  const seenNpsnsInFile = new Map<string, number>();

  rows.forEach((rawRow, index) => {
    const rowNumber = index + 2; // Baris 1 adalah header
    const readCell = (field: ImportFieldKey) => {
      const header = mapping[field];
      if (!header) return "";
      return (rawRow[header] ?? "").trim();
    };

    const rawNpsn = readCell("npsn");
    const rawName = readCell("name");
    const rawStatus = readCell("status");
    const rawAddress = readCell("address");
    const rawProvince = readCell("province");
    const rawRegency = readCell("regency");
    const rawDistrict = readCell("district");
    const rawPhone = readCell("phone");
    const rawEmail = readCell("email");
    const rawWebsite = readCell("website");
    const rawAccreditation = readCell("accreditation");
    const rawStudentCount = readCell("student_count");
    const rawDescription = readCell("description");

    const reasons: string[] = [];
    let isDuplicate = false;

    if (!rawNpsn) {
      reasons.push("NPSN wajib diisi");
    } else if (!/^\d{8}$/.test(rawNpsn)) {
      reasons.push("NPSN harus tepat 8 digit angka");
    } else {
      const firstSeenRow = seenNpsnsInFile.get(rawNpsn);
      if (firstSeenRow !== undefined) {
        isDuplicate = true;
        reasons.push(`NPSN duplikat di dalam file (sudah muncul di baris #${firstSeenRow})`);
      } else {
        seenNpsnsInFile.set(rawNpsn, rowNumber);
        if (existingNpsns.has(rawNpsn)) {
          isDuplicate = true;
          reasons.push("NPSN sudah terdaftar di database");
        }
      }
    }

    if (!rawName) {
      reasons.push("Nama sekolah wajib diisi");
    } else if (rawName.length < 3 || rawName.length > 150) {
      reasons.push("Nama sekolah harus 3–150 karakter");
    }

    const parsedStatus = parseStatusValue(rawStatus);
    if (!parsedStatus.valid) {
      reasons.push("Status harus bernilai 'Negeri', 'Swasta', atau kosong");
    }

    const matchedProvince = matchProvince(rawProvince, provinces);
    if (!rawProvince) {
      reasons.push("Provinsi wajib diisi");
    } else if (!matchedProvince) {
      reasons.push(`Provinsi '${rawProvince}' tidak ditemukan di database`);
    }

    const matchedRegency = matchedProvince
      ? matchRegency(rawRegency, matchedProvince.id, regencies)
      : null;
    if (!rawRegency) {
      reasons.push("Kabupaten/Kota wajib diisi");
    } else if (matchedProvince && !matchedRegency) {
      reasons.push(
        `Kabupaten/Kota '${rawRegency}' tidak cocok dengan provinsi '${matchedProvince.name}'`
      );
    }

    if (rawEmail) {
      const emailCheck = optionalEmailSchema.safeParse(rawEmail);
      if (!emailCheck.success) {
        reasons.push("Format email tidak valid");
      }
    }

    if (rawWebsite) {
      const webCheck = optionalWebsiteSchema.safeParse(rawWebsite);
      if (!webCheck.success) {
        reasons.push("Format website harus diawali http:// atau https://");
      }
    }

    let parsedStudentCount: number | null = null;
    if (rawStudentCount) {
      if (!/^\d+$/.test(rawStudentCount)) {
        reasons.push("Jumlah peserta didik harus berupa angka bulat positif");
      } else {
        const num = Number.parseInt(rawStudentCount, 10);
        if (!Number.isSafeInteger(num) || num < 0 || num > 100000) {
          reasons.push("Jumlah peserta didik tidak valid");
        } else {
          parsedStudentCount = num;
        }
      }
    }

    if (reasons.length === 0 && matchedProvince && matchedRegency) {
      validRows.push({
        rowNumber,
        npsn: rawNpsn,
        name: rawName,
        status: parsedStatus.value,
        address: rawAddress || null,
        province_id: matchedProvince.id,
        provinceName: matchedProvince.name,
        regency_id: matchedRegency.id,
        regencyName: matchedRegency.name,
        district: rawDistrict || null,
        phone: rawPhone || null,
        email: rawEmail || null,
        website: rawWebsite || null,
        accreditation: rawAccreditation || null,
        student_count: parsedStudentCount,
        description: rawDescription || null,
      });

      allClassified.push({
        rowNumber,
        npsn: rawNpsn,
        name: rawName,
        status: parsedStatus.value ?? "Belum tersedia",
        province: matchedProvince.name,
        regency: matchedRegency.name,
        category: "valid",
        reasons: ["Siap diimpor sebagai Draft"],
      });
    } else {
      const category = isDuplicate && reasons.length === 1 ? "duplicate" : isDuplicate ? "duplicate" : "invalid";
      const entry: PreviewValidationRow = {
        rowNumber,
        npsn: rawNpsn || "-",
        name: rawName || "-",
        status: rawStatus || "Belum tersedia",
        province: rawProvince || "-",
        regency: rawRegency || "-",
        category,
        reasons,
      };
      if (category === "duplicate") {
        duplicateRows.push(entry);
      } else {
        invalidRows.push(entry);
      }
      allClassified.push(entry);
    }
  });

  return {
    totalRows: rows.length,
    validRows,
    invalidRows,
    duplicateRows,
    previewRows: allClassified.slice(0, PREVIEW_ROW_LIMIT),
  };
}

export const serverImportRowSchema = z.object({
  rowNumber: z.number().int().positive(),
  npsn: z.string().regex(/^\d{8}$/, "NPSN harus tepat 8 digit angka"),
  name: z.string().trim().min(3).max(150),
  status: z.enum(["Negeri", "Swasta"]).nullable(),
  address: z.string().max(500).nullable(),
  province_id: z.string().uuid(),
  regency_id: z.string().uuid(),
  district: z.string().max(150).nullable(),
  phone: z.string().max(50).nullable(),
  email: z.string().email().max(150).nullable(),
  website: z.string().url().max(255).nullable(),
  accreditation: z.string().max(20).nullable(),
  student_count: z.number().int().min(0).max(100000).nullable(),
  description: z.string().max(2000).nullable(),
});

export type ServerImportRowInput = z.infer<typeof serverImportRowSchema>;
