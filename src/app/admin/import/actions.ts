"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { verifyAdminAction } from "@/lib/auth/admin";
import {
  IMPORT_CHUNK_SIZE,
  IMPORT_DB_BATCH_SIZE,
  MAX_IMPORT_ROWS,
  serverImportRowSchema,
  type ServerImportRowInput,
} from "@/lib/validations/import";

export interface ImportFailureDetail {
  rowNumber: number;
  npsn: string;
  name: string;
  reason: string;
  isDuplicate: boolean;
}

export interface CheckNpsnsResult {
  ok: boolean;
  existingNpsns: string[];
  error?: string;
}

export interface ImportChunkResult {
  ok: boolean;
  insertedCount: number;
  failures: ImportFailureDetail[];
  error?: string;
}

export interface RecordImportLogResult {
  ok: boolean;
  error?: string;
}

/**
 * Memeriksa NPSN yang sudah terdaftar di tabel `schools` sebelum konfirmasi import.
 */
export async function checkExistingNpsnsAction(
  npsnList: string[]
): Promise<CheckNpsnsResult> {
  const auth = await verifyAdminAction();
  if (!auth.ok) {
    return { ok: false, existingNpsns: [], error: auth.error };
  }

  const uniqueNpsns = Array.from(
    new Set(
      npsnList
        .map((n) => n.trim())
        .filter((n) => /^\d{8}$/.test(n))
    )
  ).slice(0, MAX_IMPORT_ROWS);

  if (uniqueNpsns.length === 0) {
    return { ok: true, existingNpsns: [] };
  }

  const { supabase } = auth;
  const found: string[] = [];
  const QUERY_BATCH = 500;

  for (let i = 0; i < uniqueNpsns.length; i += QUERY_BATCH) {
    const slice = uniqueNpsns.slice(i, i + QUERY_BATCH);
    const { data, error } = await supabase
      .from("schools")
      .select("npsn")
      .in("npsn", slice);

    if (error) {
      return {
        ok: false,
        existingNpsns: [],
        error: `Gagal memeriksa duplikat NPSN di database: ${error.message}`,
      };
    }

    for (const row of data ?? []) {
      found.push(row.npsn);
    }
  }

  return { ok: true, existingNpsns: found };
}

/**
 * Mengimpor satu chunk baris sekolah ke tabel `schools` dalam batch aman.
 * Memverifikasi admin, memvalidasi ulang seluruh baris di server, mencegah
 * duplikat tanpa menimpa data lama, dan selalu menyimpan dengan is_published = false.
 */
export async function importSchoolsChunkAction(
  rawRows: ServerImportRowInput[]
): Promise<ImportChunkResult> {
  const auth = await verifyAdminAction();
  if (!auth.ok) {
    return { ok: false, insertedCount: 0, failures: [], error: auth.error };
  }

  if (!Array.isArray(rawRows) || rawRows.length === 0) {
    return {
      ok: false,
      insertedCount: 0,
      failures: [],
      error: "Tidak ada baris data yang dikirim untuk diimpor.",
    };
  }

  if (rawRows.length > IMPORT_CHUNK_SIZE) {
    return {
      ok: false,
      insertedCount: 0,
      failures: [],
      error: `Ukuran chunk melebihi batas (${IMPORT_CHUNK_SIZE} baris).`,
    };
  }

  const { supabase } = auth;
  const failures: ImportFailureDetail[] = [];
  const schemaValidRows: ServerImportRowInput[] = [];
  const seenNpsns = new Set<string>();

  for (const candidate of rawRows) {
    const parsed = serverImportRowSchema.safeParse(candidate);
    if (!parsed.success) {
      failures.push({
        rowNumber:
          typeof candidate?.rowNumber === "number" ? candidate.rowNumber : 0,
        npsn: typeof candidate?.npsn === "string" ? candidate.npsn : "-",
        name: typeof candidate?.name === "string" ? candidate.name : "-",
        reason:
          parsed.error.issues[0]?.message ??
          "Data baris tidak sesuai schema sekolah.",
        isDuplicate: false,
      });
      continue;
    }

    const row = parsed.data;
    if (seenNpsns.has(row.npsn)) {
      failures.push({
        rowNumber: row.rowNumber,
        npsn: row.npsn,
        name: row.name,
        reason: "Duplikat NPSN dalam batch import.",
        isDuplicate: true,
      });
      continue;
    }

    seenNpsns.add(row.npsn);
    schemaValidRows.push(row);
  }

  if (schemaValidRows.length === 0) {
    return { ok: true, insertedCount: 0, failures };
  }

  // Validasi kecocokan province_id + regency_id dan cek NPSN eksisting di server
  const regencyIds = Array.from(
    new Set(schemaValidRows.map((r) => r.regency_id))
  );
  const npsns = schemaValidRows.map((r) => r.npsn);

  const [regenciesRes, existingSchoolsRes] = await Promise.all([
    supabase
      .from("regencies")
      .select("id, province_id")
      .in("id", regencyIds),
    supabase.from("schools").select("npsn").in("npsn", npsns),
  ]);

  if (regenciesRes.error || existingSchoolsRes.error) {
    return {
      ok: false,
      insertedCount: 0,
      failures,
      error:
        regenciesRes.error?.message ??
        existingSchoolsRes.error?.message ??
        "Gagal memverifikasi data referensi di database.",
    };
  }

  const regencyProvinceMap = new Map<string, string>();
  for (const reg of regenciesRes.data ?? []) {
    regencyProvinceMap.set(reg.id, reg.province_id);
  }

  const existingNpsnSet = new Set(
    (existingSchoolsRes.data ?? []).map((s) => s.npsn)
  );

  const readyRows: ServerImportRowInput[] = [];
  for (const row of schemaValidRows) {
    if (existingNpsnSet.has(row.npsn)) {
      failures.push({
        rowNumber: row.rowNumber,
        npsn: row.npsn,
        name: row.name,
        reason: "NPSN sudah terdaftar di database (data lama dipertahankan).",
        isDuplicate: true,
      });
      continue;
    }

    const expectedProvinceId = regencyProvinceMap.get(row.regency_id);
    if (!expectedProvinceId || expectedProvinceId !== row.province_id) {
      failures.push({
        rowNumber: row.rowNumber,
        npsn: row.npsn,
        name: row.name,
        reason: "Kabupaten/Kota tidak cocok dengan Provinsi di database.",
        isDuplicate: false,
      });
      continue;
    }

    readyRows.push(row);
  }

  let insertedCount = 0;

  for (let i = 0; i < readyRows.length; i += IMPORT_DB_BATCH_SIZE) {
    const batch = readyRows.slice(i, i + IMPORT_DB_BATCH_SIZE);
    const dbPayloads = batch.map((row) => ({
      npsn: row.npsn,
      name: row.name,
      status: row.status,
      address: row.address,
      province_id: row.province_id,
      regency_id: row.regency_id,
      district: row.district,
      phone: row.phone,
      email: row.email,
      website: row.website,
      accreditation: row.accreditation,
      student_count: row.student_count,
      description: row.description,
      is_published: false,
    }));

    const { error: batchError } = await supabase
      .from("schools")
      .insert(dbPayloads);

    if (!batchError) {
      insertedCount += batch.length;
      continue;
    }

    // Jika sebagian baris dalam batch bermasalah, proses satu per satu agar data valid tetap tersimpan
    for (let idx = 0; idx < batch.length; idx += 1) {
      const singleRow = batch[idx];
      const singlePayload = dbPayloads[idx];
      const { error: rowError } = await supabase
        .from("schools")
        .insert(singlePayload);

      if (!rowError) {
        insertedCount += 1;
      } else {
        const isDup = rowError.code === "23505";
        failures.push({
          rowNumber: singleRow.rowNumber,
          npsn: singleRow.npsn,
          name: singleRow.name,
          reason: isDup
            ? "NPSN sudah terdaftar di database."
            : rowError.message,
          isDuplicate: isDup,
        });
      }
    }
  }

  return { ok: true, insertedCount, failures };
}

const recordLogSchema = z
  .object({
    filename: z.string().trim().min(1).max(255),
    totalRows: z.number().int().min(0).max(MAX_IMPORT_ROWS),
    successRows: z.number().int().min(0).max(MAX_IMPORT_ROWS),
    failedRows: z.number().int().min(0).max(MAX_IMPORT_ROWS),
  })
  .refine((v) => v.successRows + v.failedRows <= v.totalRows, {
    message: "Jumlah berhasil dan gagal melebihi total baris.",
  });

/**
 * Mencatat ringkasan hasil import ke tabel `import_logs` sesuai kolom schema.
 */
export async function recordImportLogAction(input: {
  filename: string;
  totalRows: number;
  successRows: number;
  failedRows: number;
}): Promise<RecordImportLogResult> {
  const auth = await verifyAdminAction();
  if (!auth.ok) {
    return { ok: false, error: auth.error };
  }

  const parsed = recordLogSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Data log import tidak valid.",
    };
  }

  const { error } = await auth.supabase.from("import_logs").insert({
    admin_id: auth.admin.id,
    filename: parsed.data.filename,
    total_rows: parsed.data.totalRows,
    success_rows: parsed.data.successRows,
    failed_rows: parsed.data.failedRows,
  });

  if (error) {
    return {
      ok: false,
      error: `Data berhasil diimpor, namun gagal mencatat riwayat: ${error.message}`,
    };
  }

  revalidatePath("/admin/import");
  revalidatePath("/admin/sekolah");
  revalidatePath("/admin");
  return { ok: true };
}
