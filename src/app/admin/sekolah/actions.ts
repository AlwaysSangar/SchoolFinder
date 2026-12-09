"use server";

import { revalidatePath } from "next/cache";
import { verifyAdminAction } from "@/lib/auth/admin";
import {
  schoolFormSchema,
  type SchoolFormValues,
} from "@/lib/validations/school";

export interface ActionResult {
  success: boolean;
  message: string;
}

function normalizeSchoolPayload(values: SchoolFormValues) {
  return {
    npsn: values.npsn.trim(),
    name: values.name.trim(),
    status: values.status === "Negeri" || values.status === "Swasta"
      ? values.status
      : null,
    province_id: values.province_id,
    regency_id: values.regency_id,
    district: values.district?.trim() || null,
    address: values.address?.trim() || null,
    phone: values.phone?.trim() || null,
    email: values.email?.trim() || null,
    website: values.website?.trim() || null,
    accreditation: values.accreditation?.trim() || null,
    student_count:
      values.student_count.trim() !== ""
        ? Number.parseInt(values.student_count.trim(), 10)
        : null,
    description: values.description?.trim() || null,
    is_published: values.is_published,
  };
}

function revalidateSchoolRoutes(npsn?: string) {
  revalidatePath("/admin/sekolah");
  revalidatePath("/admin");
  revalidatePath("/sekolah");
  revalidatePath("/statistik");
  revalidatePath("/");
  if (npsn) {
    revalidatePath(`/sekolah/${npsn}`);
  }
}

export async function createSchoolAction(
  input: SchoolFormValues
): Promise<ActionResult> {
  const auth = await verifyAdminAction();
  if (!auth.ok) {
    return { success: false, message: auth.error };
  }

  const parsed = schoolFormSchema.safeParse(input);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return {
      success: false,
      message: firstIssue?.message ?? "Data sekolah tidak valid.",
    };
  }

  const payload = normalizeSchoolPayload(parsed.data);
  const { supabase } = auth;

  // Pastikan kabupaten/kota benar-benar berasal dari provinsi yang dipilih
  const { data: regency, error: regencyError } = await supabase
    .from("regencies")
    .select("id, province_id")
    .eq("id", payload.regency_id)
    .eq("province_id", payload.province_id)
    .maybeSingle();

  if (regencyError || !regency) {
    return {
      success: false,
      message:
        "Kabupaten/kota tidak sesuai dengan provinsi yang dipilih.",
    };
  }

  // Cek duplikat NPSN sebelum insert
  const { data: existingNpsn } = await supabase
    .from("schools")
    .select("id")
    .eq("npsn", payload.npsn)
    .maybeSingle();

  if (existingNpsn) {
    return {
      success: false,
      message: `NPSN ${payload.npsn} sudah terdaftar di database.`,
    };
  }

  const { error: insertError } = await supabase.from("schools").insert(payload);

  if (insertError) {
    if (insertError.code === "23505") {
      return {
        success: false,
        message: `NPSN ${payload.npsn} sudah terdaftar di database.`,
      };
    }
    return {
      success: false,
      message: `Gagal menambahkan sekolah: ${insertError.message}`,
    };
  }

  revalidateSchoolRoutes(payload.npsn);
  return {
    success: true,
    message: `${payload.name} berhasil ditambahkan ke database.`,
  };
}

export async function updateSchoolAction(
  schoolId: string,
  input: SchoolFormValues
): Promise<ActionResult> {
  const auth = await verifyAdminAction();
  if (!auth.ok) {
    return { success: false, message: auth.error };
  }

  if (!schoolId) {
    return { success: false, message: "ID sekolah tidak valid." };
  }

  const parsed = schoolFormSchema.safeParse(input);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return {
      success: false,
      message: firstIssue?.message ?? "Data sekolah tidak valid.",
    };
  }

  const payload = normalizeSchoolPayload(parsed.data);
  const { supabase } = auth;

  const { data: existingSchool, error: lookupError } = await supabase
    .from("schools")
    .select("id, npsn")
    .eq("id", schoolId)
    .maybeSingle();

  if (lookupError || !existingSchool) {
    return {
      success: false,
      message: "Data sekolah yang akan diperbarui tidak ditemukan.",
    };
  }

  // Pastikan kabupaten/kota cocok dengan provinsi
  const { data: regency, error: regencyError } = await supabase
    .from("regencies")
    .select("id, province_id")
    .eq("id", payload.regency_id)
    .eq("province_id", payload.province_id)
    .maybeSingle();

  if (regencyError || !regency) {
    return {
      success: false,
      message:
        "Kabupaten/kota tidak sesuai dengan provinsi yang dipilih.",
    };
  }

  // Cek duplikat NPSN milik sekolah lain
  const { data: duplicateNpsn } = await supabase
    .from("schools")
    .select("id")
    .eq("npsn", payload.npsn)
    .neq("id", schoolId)
    .maybeSingle();

  if (duplicateNpsn) {
    return {
      success: false,
      message: `NPSN ${payload.npsn} sudah digunakan oleh sekolah lain.`,
    };
  }

  const { error: updateError } = await supabase
    .from("schools")
    .update(payload)
    .eq("id", schoolId);

  if (updateError) {
    if (updateError.code === "23505") {
      return {
        success: false,
        message: `NPSN ${payload.npsn} sudah digunakan oleh sekolah lain.`,
      };
    }
    return {
      success: false,
      message: `Gagal memperbarui sekolah: ${updateError.message}`,
    };
  }

  revalidateSchoolRoutes(existingSchool.npsn);
  if (payload.npsn !== existingSchool.npsn) {
    revalidateSchoolRoutes(payload.npsn);
  }

  return {
    success: true,
    message: `Perubahan pada ${payload.name} berhasil disimpan.`,
  };
}

export async function deleteSchoolAction(
  schoolId: string
): Promise<ActionResult> {
  const auth = await verifyAdminAction();
  if (!auth.ok) {
    return { success: false, message: auth.error };
  }

  if (!schoolId) {
    return { success: false, message: "ID sekolah tidak valid." };
  }

  const { supabase } = auth;

  const { data: existingSchool, error: lookupError } = await supabase
    .from("schools")
    .select("id, npsn, name")
    .eq("id", schoolId)
    .maybeSingle();

  if (lookupError || !existingSchool) {
    return {
      success: false,
      message: "Data sekolah tidak ditemukan atau sudah dihapus.",
    };
  }

  const { error: deleteError } = await supabase
    .from("schools")
    .delete()
    .eq("id", schoolId);

  if (deleteError) {
    if (deleteError.code === "23503") {
      return {
        success: false,
        message:
          "Sekolah tidak dapat dihapus karena masih direferensikan oleh data terkait.",
      };
    }
    return {
      success: false,
      message: `Gagal menghapus sekolah: ${deleteError.message}`,
    };
  }

  revalidateSchoolRoutes(existingSchool.npsn);
  return {
    success: true,
    message: `${existingSchool.name} berhasil dihapus dari database.`,
  };
}

export async function bulkSchoolAction(
  schoolIds: string[],
  action: "publish" | "draft" | "delete"
): Promise<ActionResult> {
  const auth = await verifyAdminAction();

  if (!auth.ok) {
    return { success: false, message: auth.error };
  }

  if (
    !Array.isArray(schoolIds) ||
    schoolIds.length === 0 ||
    schoolIds.length > 1000 ||
    schoolIds.some(
      (id) => typeof id !== "string" || !id.trim()
    )
  ) {
    return {
      success: false,
      message: "Pilihan sekolah tidak valid. Maksimal 1000 sekolah sekaligus.",
    };
  }

  if (!["publish", "draft", "delete"].includes(action)) {
    return {
      success: false,
      message: "Jenis aksi tidak valid.",
    };
  }

  const uniqueIds = [...new Set(schoolIds)];

  if (uniqueIds.length !== schoolIds.length) {
    return {
      success: false,
      message: "Terdapat pilihan sekolah yang duplikat.",
    };
  }

  const { supabase } = auth;

  const { data: schools, error: lookupError } = await supabase
    .from("schools")
    .select("id, npsn, name")
    .in("id", uniqueIds);

  if (lookupError || !schools || schools.length !== uniqueIds.length) {
    return {
      success: false,
      message: "Sebagian data sekolah tidak ditemukan.",
    };
  }

  if (action === "delete") {
    const { error } = await supabase
      .from("schools")
      .delete()
      .in("id", uniqueIds);

    if (error) {
      if (error.code === "23503") {
        return {
          success: false,
          message:
            "Sebagian sekolah tidak dapat dihapus karena masih memiliki data terkait.",
        };
      }

      return {
        success: false,
        message: `Gagal menghapus sekolah: ${error.message}`,
      };
    }

    schools.forEach((school) => {
      revalidateSchoolRoutes(school.npsn);
    });

    return {
      success: true,
      message: `${schools.length} sekolah berhasil dihapus.`,
    };
  }

  const isPublished = action === "publish";

  const { error } = await supabase
    .from("schools")
    .update({ is_published: isPublished })
    .in("id", uniqueIds);

  if (error) {
    return {
      success: false,
      message: `Gagal memperbarui status sekolah: ${error.message}`,
    };
  }

  schools.forEach((school) => {
    revalidateSchoolRoutes(school.npsn);
  });

  return {
    success: true,
    message:
      action === "publish"
        ? `${schools.length} sekolah berhasil dipublikasikan.`
        : `${schools.length} sekolah berhasil dijadikan Draft.`,
  };
}

