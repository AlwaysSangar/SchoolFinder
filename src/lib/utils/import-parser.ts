import Papa from "papaparse";
import * as XLSX from "xlsx";
import {
  MAX_IMPORT_FILE_SIZE_BYTES,
  MAX_IMPORT_ROWS,
  type ParsedTableData,
} from "@/lib/validations/import";

function getFileExtension(filename: string): string {
  const idx = filename.lastIndexOf(".");
  return idx >= 0 ? filename.slice(idx).toLowerCase() : "";
}

function matrixToTableData(matrix: unknown[][]): ParsedTableData {
  if (!matrix || matrix.length === 0) {
    throw new Error("File kosong dan tidak memiliki baris data.");
  }

  const rawHeaders = (matrix[0] ?? []).map((cell) => String(cell ?? "").trim());

  // Hapus kolom kosong di akhir header
  while (rawHeaders.length > 0 && rawHeaders[rawHeaders.length - 1] === "") {
    rawHeaders.pop();
  }

  if (rawHeaders.length === 0 || rawHeaders.every((h) => h === "")) {
    throw new Error("Header kolom tidak ditemukan pada baris pertama file.");
  }

  const seenHeaders = new Set<string>();
  const headers = rawHeaders.map((header, idx) => {
    const clean = header || `Kolom_${idx + 1}`;
    if (seenHeaders.has(clean)) {
      throw new Error(
        `Nama kolom '${clean}' muncul lebih dari sekali pada header. Pastikan setiap kolom memiliki nama unik.`
      );
    }
    seenHeaders.add(clean);
    return clean;
  });

  const dataMatrix = matrix.slice(1).filter((row) =>
    Array.isArray(row) &&
    row.some((cell) => String(cell ?? "").trim() !== "")
  );

  if (dataMatrix.length === 0) {
    throw new Error(
      "File hanya berisi header tanpa baris data sekolah untuk diimpor."
    );
  }

  if (dataMatrix.length > MAX_IMPORT_ROWS) {
    throw new Error(
      `Jumlah baris melebihi batas maksimal (${MAX_IMPORT_ROWS.toLocaleString("id-ID")} baris per unggahan). Pecah file menjadi beberapa bagian.`
    );
  }

  const rows: Record<string, string>[] = dataMatrix.map((row) => {
    const record: Record<string, string> = {};
    headers.forEach((header, idx) => {
      const value = row[idx];
      record[header] =
        value === null || value === undefined ? "" : String(value).trim();
    });
    return record;
  });

  return { headers, rows };
}

/**
 * Membaca dan mem-parsing file .csv atau .xlsx di browser sebelum preview & konfirmasi.
 */
export async function parseSchoolImportFile(
  file: File
): Promise<ParsedTableData> {
  const ext = getFileExtension(file.name);
  if (ext !== ".csv" && ext !== ".xlsx") {
    throw new Error(
      "Format file tidak didukung. Gunakan berkas berformat .xlsx atau .csv."
    );
  }

  if (file.size === 0) {
    throw new Error("File kosong (0 byte). Pilih file yang berisi data SMK.");
  }

  if (file.size > MAX_IMPORT_FILE_SIZE_BYTES) {
    throw new Error(
      "Ukuran file melebihi batas maksimal 5 MB. Perkecil file terlebih dahulu."
    );
  }

  if (ext === ".csv") {
    const text = await file.text();
    if (!text.trim()) {
      throw new Error("Isi file CSV kosong.");
    }

    const parsed = Papa.parse<string[]>(text, {
      header: false,
      skipEmptyLines: "greedy",
    });

    if (parsed.errors && parsed.errors.length > 0 && parsed.data.length === 0) {
      throw new Error(
        `Format CSV tidak valid: ${parsed.errors[0]?.message ?? "gagal membaca baris"}`
      );
    }

    return matrixToTableData(parsed.data);
  }

  // Parsing Excel (.xlsx)
  const buffer = await file.arrayBuffer();
  let workbook: XLSX.WorkBook;
  try {
    workbook = XLSX.read(buffer, { type: "array" });
  } catch {
    throw new Error(
      "File Excel (.xlsx) tidak dapat dibaca atau file dalam kondisi rusak."
    );
  }

  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    throw new Error("Workbook Excel tidak memiliki worksheet.");
  }

  const sheet = workbook.Sheets[firstSheetName];
  const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    defval: "",
    raw: false,
  });

  return matrixToTableData(matrix);
}
