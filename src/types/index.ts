export type SchoolStatus = "Negeri" | "Swasta";

export type UserRole = "admin" | "user";

export interface Province {
  id: string;
  name: string;
  created_at: string;
}

export interface Regency {
  id: string;
  province_id: string;
  name: string;
  created_at: string;
}

export interface School {
  id: string;
  npsn: string;
  name: string;
  status: SchoolStatus | null;
  address: string | null;
  province_id: string;
  regency_id: string;
  district: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  accreditation: string | null;
  student_count: number | null;
  description: string | null;
  is_published: boolean;
  created_at: string;
  updated_at: string;
  province?: Pick<Province, "id" | "name"> | null;
  regency?: Pick<Regency, "id" | "name"> | null;
}

export interface Profile {
  id: string;
  full_name: string | null;
  role: UserRole;
  created_at: string;
  updated_at: string;
}

export interface ImportLog {
  id: string;
  admin_id: string;
  filename: string;
  total_rows: number;
  success_rows: number;
  failed_rows: number;
  created_at: string;
}
