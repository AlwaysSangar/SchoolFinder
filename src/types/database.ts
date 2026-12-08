export interface Database {
  public: {
    Tables: {
      provinces: {
        Row: {
          id: string;
          name: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      regencies: {
        Row: {
          id: string;
          province_id: string;
          name: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          province_id: string;
          name: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          province_id?: string;
          name?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "regencies_province_id_fkey";
            columns: ["province_id"];
            isOneToOne: false;
            referencedRelation: "provinces";
            referencedColumns: ["id"];
          },
        ];
      };
      schools: {
        Row: {
          id: string;
          npsn: string;
          name: string;
          status: "Negeri" | "Swasta" | null;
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
        };
        Insert: {
          id?: string;
          npsn: string;
          name: string;
          status?: "Negeri" | "Swasta" | null;
          address?: string | null;
          province_id: string;
          regency_id: string;
          district?: string | null;
          phone?: string | null;
          email?: string | null;
          website?: string | null;
          accreditation?: string | null;
          student_count?: number | null;
          description?: string | null;
          is_published?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          npsn?: string;
          name?: string;
          status?: "Negeri" | "Swasta" | null;
          address?: string | null;
          province_id?: string;
          regency_id?: string;
          district?: string | null;
          phone?: string | null;
          email?: string | null;
          website?: string | null;
          accreditation?: string | null;
          student_count?: number | null;
          description?: string | null;
          is_published?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "schools_province_id_fkey";
            columns: ["province_id"];
            isOneToOne: false;
            referencedRelation: "provinces";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "schools_regency_id_fkey";
            columns: ["regency_id"];
            isOneToOne: false;
            referencedRelation: "regencies";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          id: string;
          full_name: string | null;
          role: "admin" | "user";
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          full_name?: string | null;
          role?: "admin" | "user";
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          full_name?: string | null;
          role?: "admin" | "user";
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      import_logs: {
        Row: {
          id: string;
          admin_id: string;
          filename: string;
          total_rows: number;
          success_rows: number;
          failed_rows: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          admin_id: string;
          filename: string;
          total_rows: number;
          success_rows: number;
          failed_rows: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          admin_id?: string;
          filename?: string;
          total_rows?: number;
          success_rows?: number;
          failed_rows?: number;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "import_logs_admin_id_fkey";
            columns: ["admin_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: Record<string, never>;
    Functions: {
      is_admin: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
