export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never;
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      graphql: {
        Args: { extensions?: Json; operationName?: string; query?: string; variables?: Json };
        Returns: Json;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  public: {
    Tables: {
      assignment_pdfs: {
        Row: {
          assignment_id: string;
          created_at: string;
          kind: string;
          storage_path: string;
        };
        ComputedFields: never;
        Insert: {
          assignment_id: string;
          created_at?: string;
          kind: string;
          storage_path: string;
        };
        Update: {
          assignment_id?: string;
          created_at?: string;
          kind?: string;
          storage_path?: string;
        };
        Relationships: [
          {
            foreignKeyName: "assignment_pdfs_assignment_id_fkey";
            columns: ["assignment_id"];
            isOneToOne: false;
            referencedRelation: "assignments";
            referencedColumns: ["id"];
          },
        ];
      };
      assignment_problems: {
        Row: {
          assignment_id: string;
          position: number;
          problem_id: string;
        };
        ComputedFields: never;
        Insert: {
          assignment_id: string;
          position: number;
          problem_id: string;
        };
        Update: {
          assignment_id?: string;
          position?: number;
          problem_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "assignment_problems_assignment_id_fkey";
            columns: ["assignment_id"];
            isOneToOne: false;
            referencedRelation: "assignments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "assignment_problems_problem_id_fkey";
            columns: ["problem_id"];
            isOneToOne: false;
            referencedRelation: "problems";
            referencedColumns: ["id"];
          },
        ];
      };
      assignment_results: {
        Row: {
          assignment_id: string;
          problem_id: string;
          solved: boolean | null;
          student_id: string;
          understanding: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          assignment_id: string;
          problem_id: string;
          solved?: boolean | null;
          student_id: string;
          understanding: string;
          updated_at?: string;
        };
        Update: {
          assignment_id?: string;
          problem_id?: string;
          solved?: boolean | null;
          student_id?: string;
          understanding?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "assignment_results_assignment_id_problem_id_fkey";
            columns: ["assignment_id", "problem_id"];
            isOneToOne: false;
            referencedRelation: "assignment_problems";
            referencedColumns: ["assignment_id", "problem_id"];
          },
          {
            foreignKeyName: "assignment_results_assignment_id_student_id_fkey";
            columns: ["assignment_id", "student_id"];
            isOneToOne: false;
            referencedRelation: "assignment_students";
            referencedColumns: ["assignment_id", "student_id"];
          },
        ];
      };
      assignment_students: {
        Row: {
          assignment_id: string;
          student_id: string;
          progress: string;
          next_plan: string;
        };
        ComputedFields: never;
        Insert: {
          assignment_id: string;
          student_id: string;
          progress?: string;
          next_plan?: string;
        };
        Update: {
          assignment_id?: string;
          student_id?: string;
          progress?: string;
          next_plan?: string;
        };
        Relationships: [
          {
            foreignKeyName: "assignment_students_assignment_id_fkey";
            columns: ["assignment_id"];
            isOneToOne: false;
            referencedRelation: "assignments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "assignment_students_student_id_fkey";
            columns: ["student_id"];
            isOneToOne: false;
            referencedRelation: "students";
            referencedColumns: ["id"];
          },
        ];
      };
      assignments: {
        Row: {
          owner_id: string;
          archived_at: string | null;
          closed_at: string | null;
          created_at: string;
          due_on: string | null;
          id: string;
          issued_on: string;
          title: string;
        };
        ComputedFields: never;
        Insert: {
          owner_id?: string;
          archived_at?: string | null;
          closed_at?: string | null;
          created_at?: string;
          due_on?: string | null;
          id?: string;
          issued_on?: string;
          title: string;
        };
        Update: {
          owner_id?: string;
          archived_at?: string | null;
          closed_at?: string | null;
          created_at?: string;
          due_on?: string | null;
          id?: string;
          issued_on?: string;
          title?: string;
        };
        Relationships: [
          {
            foreignKeyName: "assignments_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "teachers";
            referencedColumns: ["user_id"];
          },
        ];
      };
      problems: {
        Row: {
          owner_id: string;
          shared: boolean;
          adapted: boolean;
          source_school: string;
          source_year: number | null;
          archived_at: string | null;
          body_md: string;
          created_at: string;
          difficulty: number | null;
          id: string;
          intent: string;
          more_genres: string[];
          number: number;
          purged_at: string | null;
          tags: string[];
          title: string;
          unit_id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          owner_id?: string;
          shared?: boolean;
          adapted?: boolean;
          source_school?: string;
          source_year?: number | null;
          archived_at?: string | null;
          body_md?: string;
          created_at?: string;
          difficulty?: number | null;
          id?: string;
          intent?: string;
          more_genres?: string[];
          number?: never;
          purged_at?: string | null;
          tags?: string[];
          title: string;
          unit_id: string;
          updated_at?: string;
        };
        Update: {
          owner_id?: string;
          shared?: boolean;
          adapted?: boolean;
          source_school?: string;
          source_year?: number | null;
          archived_at?: string | null;
          body_md?: string;
          created_at?: string;
          difficulty?: number | null;
          id?: string;
          intent?: string;
          more_genres?: string[];
          number?: never;
          purged_at?: string | null;
          tags?: string[];
          title?: string;
          unit_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "problems_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "teachers";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "problems_unit_id_fkey";
            columns: ["unit_id"];
            isOneToOne: false;
            referencedRelation: "units";
            referencedColumns: ["id"];
          },
        ];
      };
      solutions: {
        Row: {
          body_md: string;
          problem_id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          body_md?: string;
          problem_id: string;
          updated_at?: string;
        };
        Update: {
          body_md?: string;
          problem_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "solutions_problem_id_fkey";
            columns: ["problem_id"];
            isOneToOne: true;
            referencedRelation: "problems";
            referencedColumns: ["id"];
          },
        ];
      };
      students: {
        Row: {
          owner_id: string;
          archived_at: string | null;
          tags: string[];
          teaching_subjects: string[];
          weekly_lessons: number | null;
          course: string | null;
          created_at: string;
          discord_name: string | null;
          display_name: string;
          id: string;
          is_active: boolean;
          memo: string;
        };
        ComputedFields: never;
        Insert: {
          owner_id?: string;
          archived_at?: string | null;
          tags?: string[];
          teaching_subjects?: string[];
          weekly_lessons?: number | null;
          course?: string | null;
          created_at?: string;
          discord_name?: string | null;
          display_name: string;
          id?: string;
          is_active?: boolean;
          memo?: string;
        };
        Update: {
          owner_id?: string;
          archived_at?: string | null;
          tags?: string[];
          teaching_subjects?: string[];
          weekly_lessons?: number | null;
          course?: string | null;
          created_at?: string;
          discord_name?: string | null;
          display_name?: string;
          id?: string;
          is_active?: boolean;
          memo?: string;
        };
        Relationships: [
          {
            foreignKeyName: "students_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "teachers";
            referencedColumns: ["user_id"];
          },
        ];
      };
      subjects: {
        Row: {
          id: string;
          name: string;
          sort_order: number;
        };
        ComputedFields: never;
        Insert: {
          id?: string;
          name: string;
          sort_order?: number;
        };
        Update: {
          id?: string;
          name?: string;
          sort_order?: number;
        };
        Relationships: [];
      };
      teachers: {
        Row: {
          is_admin: boolean;
          disabled_at: string | null;
          contact_note: string | null;
          full_name: string;
          message_note: string;
          problem_notes: string | null;
          question_note: string | null;
          solution_notes: string | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          is_admin?: boolean;
          disabled_at?: string | null;
          contact_note?: string | null;
          full_name?: string;
          message_note?: string;
          problem_notes?: string | null;
          question_note?: string | null;
          solution_notes?: string | null;
          user_id: string;
        };
        Update: {
          is_admin?: boolean;
          disabled_at?: string | null;
          contact_note?: string | null;
          full_name?: string;
          message_note?: string;
          problem_notes?: string | null;
          question_note?: string | null;
          solution_notes?: string | null;
          user_id?: string;
        };
        Relationships: [];
      };
      units: {
        Row: {
          id: string;
          name: string;
          sort_order: number;
          subject_id: string;
        };
        ComputedFields: never;
        Insert: {
          id?: string;
          name: string;
          sort_order?: number;
          subject_id: string;
        };
        Update: {
          id?: string;
          name?: string;
          sort_order?: number;
          subject_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "units_subject_id_fkey";
            columns: ["subject_id"];
            isOneToOne: false;
            referencedRelation: "subjects";
            referencedColumns: ["id"];
          },
        ];
      };
      visuals: {
        Row: {
          owner_id: string;
          created_at: string;
          html: string;
          id: string;
          published: boolean;
          title: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          owner_id?: string;
          created_at?: string;
          html: string;
          id?: string;
          published?: boolean;
          title: string;
          updated_at?: string;
        };
        Update: {
          owner_id?: string;
          created_at?: string;
          html?: string;
          id?: string;
          published?: boolean;
          title?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "visuals_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "teachers";
            referencedColumns: ["user_id"];
          },
        ];
      };
    };
    Views: {
      issued_problems: {
        Row: {
          last_issued_at: string | null;
          problem_id: string;
          student_id: string;
          times: number;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "assignment_problems_problem_id_fkey";
            columns: ["problem_id"];
            isOneToOne: false;
            referencedRelation: "problems";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "assignment_students_student_id_fkey";
            columns: ["student_id"];
            isOneToOne: false;
            referencedRelation: "students";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Functions: {
      create_assignment: {
        Args: {
          p_due_on?: string;
          p_id: string;
          p_pdfs: Json;
          p_problem_ids: string[];
          p_student_ids: string[];
          p_title: string;
        };
        Returns: undefined;
      };
      create_dated_assignment: {
        Args: {
          p_due_on?: string;
          p_id: string;
          p_issued_on: string;
          p_pdfs: Json;
          p_problem_ids: string[];
          p_student_ids: string[];
          p_title: string;
        };
        Returns: undefined;
      };
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean };
      is_teacher: { Args: Record<PropertyKey, never>; Returns: boolean };
      delete_assignments: { Args: { p_ids: string[] }; Returns: string[] };
      delete_student: { Args: { p_id: string }; Returns: string[] };
      save_lesson_note: {
        Args: {
          p_assignment_id: string;
          p_next_plan: string;
          p_progress: string;
          p_student_id: string;
        };
        Returns: undefined;
      };
      set_assignment_closed: { Args: { p_closed: boolean; p_id: string }; Returns: undefined };
      set_assignment_trashed: { Args: { p_id: string; p_trashed: boolean }; Returns: undefined };
      update_assignment: {
        Args: {
          p_due_on?: string;
          p_id: string;
          p_pdfs: Json;
          p_problem_ids: string[];
          p_title: string;
        };
        Returns: string[];
      };
      update_dated_assignment: {
        Args: {
          p_due_on?: string;
          p_id: string;
          p_issued_on: string;
          p_pdfs: Json;
          p_problem_ids: string[];
          p_title: string;
        };
        Returns: string[];
      };
      published_visual: { Args: { p_id: string }; Returns: string | null };
      purge_own_problems: { Args: { p_ids: string[] }; Returns: undefined };
      purge_problems: { Args: { p_ids: string[] }; Returns: undefined };
      save_problem: {
        Args: {
          p_body: string;
          p_difficulty?: number;
          p_id?: string;
          p_solution: string;
          p_subject: string;
          p_tags?: string[];
          p_title: string;
          p_unit: string;
        };
        Returns: string;
      };
      set_teacher_disabled: {
        Args: { p_user_id: string; p_disabled: boolean };
        Returns: undefined;
      };
      save_sourced_problem: {
        Args: {
          p_adapted: boolean;
          p_source_school: string;
          p_source_year?: number;
          p_body: string;
          p_difficulty?: number;
          p_id?: string;
          p_solution: string;
          p_subject: string;
          p_tags?: string[];
          p_title: string;
          p_unit: string;
        };
        Returns: string;
      };
      save_problem_with_genres: {
        Args: {
          p_intent: string;
          p_adapted: boolean;
          p_source_school: string;
          p_source_year?: number;
          p_body: string;
          p_difficulty?: number;
          p_id?: string;
          p_solution: string;
          p_subject: string;
          p_tags?: string[];
          p_title: string;
          p_genres: string[];
        };
        Returns: string;
      };
      save_problem_with_intent: {
        Args: {
          p_intent: string;
          p_adapted: boolean;
          p_source_school: string;
          p_source_year?: number;
          p_body: string;
          p_difficulty?: number;
          p_id?: string;
          p_solution: string;
          p_subject: string;
          p_tags?: string[];
          p_title: string;
          p_unit: string;
        };
        Returns: string;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {},
  },
} as const;
