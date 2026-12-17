/**
 * Types generated from the current academy Supabase schema.
 * Regenerate with the Supabase CLI instead of editing this file by hand.
 */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      academic_policies: {
        Row: {
          description: string | null
          key: string
          updated_at: string
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          description?: string | null
          key: string
          updated_at?: string
          value: NonNullable<Json>
        }
        Update: {
          description?: string | null
          key?: string
          updated_at?: string
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      academic_years: {
        Row: {
          closed_at: string | null
          code: string
          created_at: string
          id: number
          label: string
          starts_at: string
          status: string
        }
        ComputedFields: never
        Insert: {
          closed_at?: string | null
          code: string
          created_at?: string
          id?: number
          label: string
          starts_at?: string
          status?: string
        }
        Update: {
          closed_at?: string | null
          code?: string
          created_at?: string
          id?: number
          label?: string
          starts_at?: string
          status?: string
        }
        Relationships: []
      }
      ai_conversations: {
        Row: {
          created_at: string
          id: number
          title: string
          updated_at: string
          user_id: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: number
          title: string
          updated_at?: string
          user_id: number
        }
        Update: {
          created_at?: string
          id?: number
          title?: string
          updated_at?: string
          user_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "ai_conversations_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_messages: {
        Row: {
          content: string
          conversation_id: number | null
          created_at: string
          id: number
          role: string
          user_id: number
        }
        ComputedFields: never
        Insert: {
          content: string
          conversation_id?: number | null
          created_at?: string
          id?: number
          role: string
          user_id: number
        }
        Update: {
          content?: string
          conversation_id?: number | null
          created_at?: string
          id?: number
          role?: string
          user_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "ai_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "ai_conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_messages_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      archived_records: {
        Row: {
          archived_at: string
          archived_by: number | null
          data: Json | null
          id: number
          is_restorable: boolean
          label: string | null
          record_id: number | null
          restored_at: string | null
          restored_by: number | null
          table_name: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string
          archived_by?: number | null
          data?: Json | null
          id?: number
          is_restorable?: boolean
          label?: string | null
          record_id?: number | null
          restored_at?: string | null
          restored_by?: number | null
          table_name: string
        }
        Update: {
          archived_at?: string
          archived_by?: number | null
          data?: Json | null
          id?: number
          is_restorable?: boolean
          label?: string | null
          record_id?: number | null
          restored_at?: string | null
          restored_by?: number | null
          table_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "archived_records_archived_by_fkey"
            columns: ["archived_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "archived_records_restored_by_fkey"
            columns: ["restored_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      assignments: {
        Row: {
          course_id: number
          created_at: string
          description: string | null
          due_at: string | null
          id: number
          max_points: number
          title: string
        }
        ComputedFields: never
        Insert: {
          course_id: number
          created_at?: string
          description?: string | null
          due_at?: string | null
          id?: number
          max_points?: number
          title: string
        }
        Update: {
          course_id?: number
          created_at?: string
          description?: string | null
          due_at?: string | null
          id?: number
          max_points?: number
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "assignments_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      attendance: {
        Row: {
          code_used: string | null
          created_at: string
          id: number
          lecture_id: number
          method: string | null
          student_id: number
        }
        ComputedFields: never
        Insert: {
          code_used?: string | null
          created_at?: string
          id?: number
          lecture_id: number
          method?: string | null
          student_id: number
        }
        Update: {
          code_used?: string | null
          created_at?: string
          id?: number
          lecture_id?: number
          method?: string | null
          student_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "attendance_lecture_id_fkey"
            columns: ["lecture_id"]
            isOneToOne: false
            referencedRelation: "lectures"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_lecture_id_fkey"
            columns: ["lecture_id"]
            isOneToOne: false
            referencedRelation: "lectures_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_logs: {
        Row: {
          action: string
          actor_id: number | null
          created_at: string
          id: number
          new_data: Json | null
          old_data: Json | null
          record_id: number | null
          table_name: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: number | null
          created_at?: string
          id?: number
          new_data?: Json | null
          old_data?: Json | null
          record_id?: number | null
          table_name?: string | null
        }
        Update: {
          action?: string
          actor_id?: number | null
          created_at?: string
          id?: number
          new_data?: Json | null
          old_data?: Json | null
          record_id?: number | null
          table_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "audit_logs_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_messages: {
        Row: {
          author_name: string | null
          body: string
          created_at: string
          id: number
          room_id: number
          user_id: number
        }
        ComputedFields: never
        Insert: {
          author_name?: string | null
          body: string
          created_at?: string
          id?: number
          room_id: number
          user_id: number
        }
        Update: {
          author_name?: string | null
          body?: string
          created_at?: string
          id?: number
          room_id?: number
          user_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "chat_messages_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "chat_rooms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_messages_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_rooms: {
        Row: {
          course_id: number | null
          created_at: string
          created_by: number | null
          id: number
          kind: string
          name: string
        }
        ComputedFields: never
        Insert: {
          course_id?: number | null
          created_at?: string
          created_by?: number | null
          id?: number
          kind?: string
          name: string
        }
        Update: {
          course_id?: number | null
          created_at?: string
          created_by?: number | null
          id?: number
          kind?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_rooms_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_rooms_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      course_semester_results: {
        Row: {
          course_id: number
          created_at: string
          decided_at: string | null
          decided_by: number | null
          id: number
          owner_decision: string | null
          points: number
          reason: string | null
          semester_id: number
          status: string
          student_id: number
          teacher_recommendation: string | null
          updated_at: string
          year_id: number
        }
        ComputedFields: never
        Insert: {
          course_id: number
          created_at?: string
          decided_at?: string | null
          decided_by?: number | null
          id?: number
          owner_decision?: string | null
          points?: number
          reason?: string | null
          semester_id: number
          status?: string
          student_id: number
          teacher_recommendation?: string | null
          updated_at?: string
          year_id: number
        }
        Update: {
          course_id?: number
          created_at?: string
          decided_at?: string | null
          decided_by?: number | null
          id?: number
          owner_decision?: string | null
          points?: number
          reason?: string | null
          semester_id?: number
          status?: string
          student_id?: number
          teacher_recommendation?: string | null
          updated_at?: string
          year_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "course_semester_results_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "course_semester_results_decided_by_fkey"
            columns: ["decided_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "course_semester_results_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "course_semester_results_year_id_semester_id_fkey"
            columns: ["year_id", "semester_id"]
            isOneToOne: false
            referencedRelation: "semesters"
            referencedColumns: ["year_id", "id"]
          },
        ]
      }
      courses: {
        Row: {
          archived: boolean
          assignments_weight: number
          attendance_weight: number
          code: string
          color: string | null
          created_at: string
          description: string | null
          exams_weight: number
          id: number
          level: number | null
          parent_course_id: number | null
          teacher_id: number
          title: string
          track: string
        }
        ComputedFields: never
        Insert: {
          archived?: boolean
          assignments_weight?: number
          attendance_weight?: number
          code: string
          color?: string | null
          created_at?: string
          description?: string | null
          exams_weight?: number
          id?: number
          level?: number | null
          parent_course_id?: number | null
          teacher_id: number
          title: string
          track?: string
        }
        Update: {
          archived?: boolean
          assignments_weight?: number
          attendance_weight?: number
          code?: string
          color?: string | null
          created_at?: string
          description?: string | null
          exams_weight?: number
          id?: number
          level?: number | null
          parent_course_id?: number | null
          teacher_id?: number
          title?: string
          track?: string
        }
        Relationships: [
          {
            foreignKeyName: "courses_parent_course_id_fkey"
            columns: ["parent_course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "courses_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      enrollments: {
        Row: {
          course_id: number
          created_at: string
          semester_id: number
          status: string
          student_id: number
          year_id: number
        }
        ComputedFields: never
        Insert: {
          course_id: number
          created_at?: string
          semester_id?: number
          status?: string
          student_id: number
          year_id?: number
        }
        Update: {
          course_id?: number
          created_at?: string
          semester_id?: number
          status?: string
          student_id?: number
          year_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "enrollments_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enrollments_period_fkey"
            columns: ["year_id", "semester_id"]
            isOneToOne: false
            referencedRelation: "semesters"
            referencedColumns: ["year_id", "id"]
          },
          {
            foreignKeyName: "enrollments_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      exam_answers: {
        Row: {
          attempt_id: number
          choice_index: number | null
          choice_indices: Json | null
          feedback: string | null
          id: number
          points: number | null
          question_id: number
          text: string | null
        }
        ComputedFields: never
        Insert: {
          attempt_id: number
          choice_index?: number | null
          choice_indices?: Json | null
          feedback?: string | null
          id?: number
          points?: number | null
          question_id: number
          text?: string | null
        }
        Update: {
          attempt_id?: number
          choice_index?: number | null
          choice_indices?: Json | null
          feedback?: string | null
          id?: number
          points?: number | null
          question_id?: number
          text?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "exam_answers_attempt_id_fkey"
            columns: ["attempt_id"]
            isOneToOne: false
            referencedRelation: "exam_attempts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exam_answers_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "exam_questions"
            referencedColumns: ["id"]
          },
        ]
      }
      exam_attempts: {
        Row: {
          attempt_number: number
          exam_id: number
          graded_at: string | null
          id: number
          score: number | null
          started_at: string
          status: string
          student_id: number
          submitted_at: string | null
        }
        ComputedFields: never
        Insert: {
          attempt_number?: number
          exam_id: number
          graded_at?: string | null
          id?: number
          score?: number | null
          started_at?: string
          status?: string
          student_id: number
          submitted_at?: string | null
        }
        Update: {
          attempt_number?: number
          exam_id?: number
          graded_at?: string | null
          id?: number
          score?: number | null
          started_at?: string
          status?: string
          student_id?: number
          submitted_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "exam_attempts_exam_id_fkey"
            columns: ["exam_id"]
            isOneToOne: false
            referencedRelation: "exams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exam_attempts_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      exam_questions: {
        Row: {
          correct_index: number | null
          correct_indices: Json | null
          exam_id: number
          id: number
          options: Json | null
          points: number
          position: number
          text: string
          type: string
        }
        ComputedFields: never
        Insert: {
          correct_index?: number | null
          correct_indices?: Json | null
          exam_id: number
          id?: number
          options?: Json | null
          points?: number
          position?: number
          text: string
          type: string
        }
        Update: {
          correct_index?: number | null
          correct_indices?: Json | null
          exam_id?: number
          id?: number
          options?: Json | null
          points?: number
          position?: number
          text?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "exam_questions_exam_id_fkey"
            columns: ["exam_id"]
            isOneToOne: false
            referencedRelation: "exams"
            referencedColumns: ["id"]
          },
        ]
      }
      exams: {
        Row: {
          audience: string
          course_id: number
          created_at: string
          description: string | null
          duration_min: number | null
          ends_at: string | null
          exam_kind: string
          id: number
          is_published: boolean
          lecture_id: number | null
          max_attempts: number
          passing_score: number | null
          shuffle_options: boolean
          shuffle_questions: boolean
          show_correct_answers: boolean
          show_score: boolean
          starts_at: string | null
          target_points: number | null
          title: string
        }
        ComputedFields: never
        Insert: {
          audience?: string
          course_id: number
          created_at?: string
          description?: string | null
          duration_min?: number | null
          ends_at?: string | null
          exam_kind?: string
          id?: number
          is_published?: boolean
          lecture_id?: number | null
          max_attempts?: number
          passing_score?: number | null
          shuffle_options?: boolean
          shuffle_questions?: boolean
          show_correct_answers?: boolean
          show_score?: boolean
          starts_at?: string | null
          target_points?: number | null
          title: string
        }
        Update: {
          audience?: string
          course_id?: number
          created_at?: string
          description?: string | null
          duration_min?: number | null
          ends_at?: string | null
          exam_kind?: string
          id?: number
          is_published?: boolean
          lecture_id?: number | null
          max_attempts?: number
          passing_score?: number | null
          shuffle_options?: boolean
          shuffle_questions?: boolean
          show_correct_answers?: boolean
          show_score?: boolean
          starts_at?: string | null
          target_points?: number | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "exams_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exams_lecture_id_fkey"
            columns: ["lecture_id"]
            isOneToOne: false
            referencedRelation: "lectures"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exams_lecture_id_fkey"
            columns: ["lecture_id"]
            isOneToOne: false
            referencedRelation: "lectures_public"
            referencedColumns: ["id"]
          },
        ]
      }
      files: {
        Row: {
          assignment_id: number | null
          course_id: number | null
          created_at: string
          filename: string
          id: number
          kind: string | null
          lecture_id: number | null
          mime: string | null
          original_name: string | null
          size: number | null
          uploader_id: number | null
        }
        ComputedFields: never
        Insert: {
          assignment_id?: number | null
          course_id?: number | null
          created_at?: string
          filename: string
          id?: number
          kind?: string | null
          lecture_id?: number | null
          mime?: string | null
          original_name?: string | null
          size?: number | null
          uploader_id?: number | null
        }
        Update: {
          assignment_id?: number | null
          course_id?: number | null
          created_at?: string
          filename?: string
          id?: number
          kind?: string | null
          lecture_id?: number | null
          mime?: string | null
          original_name?: string | null
          size?: number | null
          uploader_id?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "files_assignment_id_fkey"
            columns: ["assignment_id"]
            isOneToOne: false
            referencedRelation: "assignments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "files_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "files_lecture_id_fkey"
            columns: ["lecture_id"]
            isOneToOne: false
            referencedRelation: "lectures"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "files_lecture_id_fkey"
            columns: ["lecture_id"]
            isOneToOne: false
            referencedRelation: "lectures_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "files_uploader_id_fkey"
            columns: ["uploader_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      graduation_approvals: {
        Row: {
          approver_id: number
          decided_at: string
          decision: string
          id: number
          reason: string
          student_id: number
          year_id: number
        }
        ComputedFields: never
        Insert: {
          approver_id: number
          decided_at?: string
          decision: string
          id?: number
          reason: string
          student_id: number
          year_id: number
        }
        Update: {
          approver_id?: number
          decided_at?: string
          decision?: string
          id?: number
          reason?: string
          student_id?: number
          year_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "graduation_approvals_approver_id_fkey"
            columns: ["approver_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "graduation_approvals_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "graduation_approvals_year_id_fkey"
            columns: ["year_id"]
            isOneToOne: false
            referencedRelation: "academic_years"
            referencedColumns: ["id"]
          },
        ]
      }
      lecture_presence: {
        Row: {
          last_heartbeat_at: string | null
          lecture_id: number
          student_id: number
          total_seconds: number
        }
        ComputedFields: never
        Insert: {
          last_heartbeat_at?: string | null
          lecture_id: number
          student_id: number
          total_seconds?: number
        }
        Update: {
          last_heartbeat_at?: string | null
          lecture_id?: number
          student_id?: number
          total_seconds?: number
        }
        Relationships: [
          {
            foreignKeyName: "lecture_presence_lecture_id_fkey"
            columns: ["lecture_id"]
            isOneToOne: false
            referencedRelation: "lectures"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lecture_presence_lecture_id_fkey"
            columns: ["lecture_id"]
            isOneToOne: false
            referencedRelation: "lectures_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lecture_presence_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      lectures: {
        Row: {
          attendance_code: string | null
          attendance_open: boolean
          broadcast_media: string | null
          broadcast_mode: string | null
          course_id: number
          created_at: string
          description: string | null
          duration_min: number
          id: number
          lecture_type: string
          live_url: string | null
          recording_note: string | null
          scheduled_at: string | null
          status: string
          title: string
          youtube_url: string | null
        }
        ComputedFields: never
        Insert: {
          attendance_code?: string | null
          attendance_open?: boolean
          broadcast_media?: string | null
          broadcast_mode?: string | null
          course_id: number
          created_at?: string
          description?: string | null
          duration_min?: number
          id?: number
          lecture_type?: string
          live_url?: string | null
          recording_note?: string | null
          scheduled_at?: string | null
          status?: string
          title: string
          youtube_url?: string | null
        }
        Update: {
          attendance_code?: string | null
          attendance_open?: boolean
          broadcast_media?: string | null
          broadcast_mode?: string | null
          course_id?: number
          created_at?: string
          description?: string | null
          duration_min?: number
          id?: number
          lecture_type?: string
          live_url?: string | null
          recording_note?: string | null
          scheduled_at?: string | null
          status?: string
          title?: string
          youtube_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lectures_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      library_favorites: {
        Row: {
          created_at: string
          item_id: number
          user_id: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          item_id: number
          user_id: number
        }
        Update: {
          created_at?: string
          item_id?: number
          user_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "library_favorites_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "library_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "library_favorites_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      library_items: {
        Row: {
          abstract: string | null
          created_at: string
          created_by: number | null
          description: string | null
          doi: string | null
          filename: string | null
          id: number
          journal: string | null
          kind: string | null
          mime: string | null
          original_name: string | null
          publish_year: number | null
          researcher: string | null
          section_id: number
          size: number | null
          title: string
        }
        ComputedFields: never
        Insert: {
          abstract?: string | null
          created_at?: string
          created_by?: number | null
          description?: string | null
          doi?: string | null
          filename?: string | null
          id?: number
          journal?: string | null
          kind?: string | null
          mime?: string | null
          original_name?: string | null
          publish_year?: number | null
          researcher?: string | null
          section_id: number
          size?: number | null
          title: string
        }
        Update: {
          abstract?: string | null
          created_at?: string
          created_by?: number | null
          description?: string | null
          doi?: string | null
          filename?: string | null
          id?: number
          journal?: string | null
          kind?: string | null
          mime?: string | null
          original_name?: string | null
          publish_year?: number | null
          researcher?: string | null
          section_id?: number
          size?: number | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "library_items_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "library_items_section_id_fkey"
            columns: ["section_id"]
            isOneToOne: false
            referencedRelation: "library_sections"
            referencedColumns: ["id"]
          },
        ]
      }
      library_sections: {
        Row: {
          created_at: string
          icon: string | null
          id: number
          name: string
          position: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          icon?: string | null
          id?: number
          name: string
          position?: number
        }
        Update: {
          created_at?: string
          icon?: string | null
          id?: number
          name?: string
          position?: number
        }
        Relationships: []
      }
      login_attempts_log: {
        Row: {
          attempted_at: string
          id: number
          identifier: string
          reason: string
        }
        ComputedFields: never
        Insert: {
          attempted_at?: string
          id?: never
          identifier: string
          reason: string
        }
        Update: {
          attempted_at?: string
          id?: never
          identifier?: string
          reason?: string
        }
        Relationships: []
      }
      notification_reads: {
        Row: {
          dismissed_at: string | null
          notification_id: number
          read_at: string | null
          starred: boolean
          user_id: number
        }
        ComputedFields: never
        Insert: {
          dismissed_at?: string | null
          notification_id: number
          read_at?: string | null
          starred?: boolean
          user_id: number
        }
        Update: {
          dismissed_at?: string | null
          notification_id?: number
          read_at?: string | null
          starred?: boolean
          user_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "notification_reads_notification_id_fkey"
            columns: ["notification_id"]
            isOneToOne: false
            referencedRelation: "notifications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notification_reads_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          audience: string
          body: string | null
          course_id: number | null
          created_at: string
          created_by: number | null
          id: number
          link: string | null
          title: string
          type: string
          user_id: number | null
        }
        ComputedFields: never
        Insert: {
          audience?: string
          body?: string | null
          course_id?: number | null
          created_at?: string
          created_by?: number | null
          id?: number
          link?: string | null
          title: string
          type?: string
          user_id?: number | null
        }
        Update: {
          audience?: string
          body?: string | null
          course_id?: number | null
          created_at?: string
          created_by?: number | null
          id?: number
          link?: string | null
          title?: string
          type?: string
          user_id?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "notifications_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      points_ledger: {
        Row: {
          course_id: number
          created_at: string
          id: number
          points: number
          source_detail: string | null
          source_id: number | null
          source_type: string
          user_id: number
        }
        ComputedFields: never
        Insert: {
          course_id: number
          created_at?: string
          id?: number
          points?: number
          source_detail?: string | null
          source_id?: number | null
          source_type: string
          user_id: number
        }
        Update: {
          course_id?: number
          created_at?: string
          id?: number
          points?: number
          source_detail?: string | null
          source_id?: number | null
          source_type?: string
          user_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "points_ledger_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "points_ledger_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      publication_review_assignments: {
        Row: {
          anonymized_packet: NonNullable<Json>
          assigned_at: string
          assigned_by: number
          average_recommendation: number | null
          decision_deadline_at: string
          final_status: string | null
          final_total_score: number | null
          finalized_at: string | null
          id: number
          publication_id: number
          reviewer1_id: number
          reviewer1_rank: string
          reviewer1_specialization: string
          reviewer2_id: number
          reviewer2_rank: string
          reviewer2_specialization: string
          revision_deadline_at: string | null
          round: number
        }
        ComputedFields: never
        Insert: {
          anonymized_packet: NonNullable<Json>
          assigned_at?: string
          assigned_by: number
          average_recommendation?: number | null
          decision_deadline_at: string
          final_status?: string | null
          final_total_score?: number | null
          finalized_at?: string | null
          id?: number
          publication_id: number
          reviewer1_id: number
          reviewer1_rank: string
          reviewer1_specialization: string
          reviewer2_id: number
          reviewer2_rank: string
          reviewer2_specialization: string
          revision_deadline_at?: string | null
          round?: number
        }
        Update: {
          anonymized_packet?: NonNullable<Json>
          assigned_at?: string
          assigned_by?: number
          average_recommendation?: number | null
          decision_deadline_at?: string
          final_status?: string | null
          final_total_score?: number | null
          finalized_at?: string | null
          id?: number
          publication_id?: number
          reviewer1_id?: number
          reviewer1_rank?: string
          reviewer1_specialization?: string
          reviewer2_id?: number
          reviewer2_rank?: string
          reviewer2_specialization?: string
          revision_deadline_at?: string | null
          round?: number
        }
        Relationships: [
          {
            foreignKeyName: "publication_review_assignments_assigned_by_fkey"
            columns: ["assigned_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "publication_review_assignments_publication_id_fkey"
            columns: ["publication_id"]
            isOneToOne: false
            referencedRelation: "publications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "publication_review_assignments_publication_id_fkey"
            columns: ["publication_id"]
            isOneToOne: false
            referencedRelation: "publications_author"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "publication_review_assignments_reviewer1_id_fkey"
            columns: ["reviewer1_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "publication_review_assignments_reviewer2_id_fkey"
            columns: ["reviewer2_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      publication_review_decisions: {
        Row: {
          assignment_id: number
          decided_at: string
          id: number
          notes: string | null
          publication_id: number
          recommendation: string
          reviewer_id: number
          scores: NonNullable<Json>
          total_score: number
        }
        ComputedFields: never
        Insert: {
          assignment_id: number
          decided_at?: string
          id?: number
          notes?: string | null
          publication_id: number
          recommendation: string
          reviewer_id: number
          scores: NonNullable<Json>
          total_score: number
        }
        Update: {
          assignment_id?: number
          decided_at?: string
          id?: number
          notes?: string | null
          publication_id?: number
          recommendation?: string
          reviewer_id?: number
          scores?: NonNullable<Json>
          total_score?: number
        }
        Relationships: [
          {
            foreignKeyName: "publication_review_decisions_assignment_id_fkey"
            columns: ["assignment_id"]
            isOneToOne: false
            referencedRelation: "publication_review_assignments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "publication_review_decisions_publication_id_fkey"
            columns: ["publication_id"]
            isOneToOne: false
            referencedRelation: "publications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "publication_review_decisions_publication_id_fkey"
            columns: ["publication_id"]
            isOneToOne: false
            referencedRelation: "publications_author"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "publication_review_decisions_reviewer_id_fkey"
            columns: ["reviewer_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      publication_reviewer_credentials: {
        Row: {
          academic_rank: string
          specialization: string
          user_id: number
          verified_at: string
          verified_by: number
        }
        ComputedFields: never
        Insert: {
          academic_rank: string
          specialization: string
          user_id: number
          verified_at?: string
          verified_by: number
        }
        Update: {
          academic_rank?: string
          specialization?: string
          user_id?: number
          verified_at?: string
          verified_by?: number
        }
        Relationships: [
          {
            foreignKeyName: "publication_reviewer_credentials_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "publication_reviewer_credentials_verified_by_fkey"
            columns: ["verified_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      publication_reviews: {
        Row: {
          comments: string | null
          created_at: string
          id: number
          publication_id: number
          reviewer_id: number
          score_analysis: number | null
          score_authenticity: number | null
          score_citation: number | null
          score_clarity: number | null
          score_methodology: number | null
          total_score: number | null
          verdict: string | null
        }
        ComputedFields: never
        Insert: {
          comments?: string | null
          created_at?: string
          id?: number
          publication_id: number
          reviewer_id: number
          score_analysis?: number | null
          score_authenticity?: number | null
          score_citation?: number | null
          score_clarity?: number | null
          score_methodology?: number | null
          total_score?: number | null
          verdict?: string | null
        }
        Update: {
          comments?: string | null
          created_at?: string
          id?: number
          publication_id?: number
          reviewer_id?: number
          score_analysis?: number | null
          score_authenticity?: number | null
          score_citation?: number | null
          score_clarity?: number | null
          score_methodology?: number | null
          total_score?: number | null
          verdict?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "publication_reviews_publication_id_fkey"
            columns: ["publication_id"]
            isOneToOne: false
            referencedRelation: "publications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "publication_reviews_publication_id_fkey"
            columns: ["publication_id"]
            isOneToOne: false
            referencedRelation: "publications_author"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "publication_reviews_reviewer_id_fkey"
            columns: ["reviewer_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      publication_revisions: {
        Row: {
          author_id: number
          created_at: string
          id: number
          manuscript_file: string
          note: string | null
          publication_id: number
        }
        ComputedFields: never
        Insert: {
          author_id: number
          created_at?: string
          id?: number
          manuscript_file: string
          note?: string | null
          publication_id: number
        }
        Update: {
          author_id?: number
          created_at?: string
          id?: number
          manuscript_file?: string
          note?: string | null
          publication_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "publication_revisions_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "publication_revisions_publication_id_fkey"
            columns: ["publication_id"]
            isOneToOne: false
            referencedRelation: "publications"
            referencedColumns: ["id"]
          },
        ]
      }
      publications: {
        Row: {
          abstract_ar: string | null
          abstract_en: string | null
          anonymized_file: string | null
          assigned_reviewers: number[] | null
          author_id: number
          created_at: string
          decision_note: string | null
          doi: string | null
          editor_note: string | null
          id: number
          issue: string | null
          keywords: string | null
          manuscript_file: string | null
          pages: string | null
          published_at: string | null
          status: string
          title: string
          updated_at: string
          volume: string | null
        }
        ComputedFields: never
        Insert: {
          abstract_ar?: string | null
          abstract_en?: string | null
          anonymized_file?: string | null
          assigned_reviewers?: number[] | null
          author_id: number
          created_at?: string
          decision_note?: string | null
          doi?: string | null
          editor_note?: string | null
          id?: number
          issue?: string | null
          keywords?: string | null
          manuscript_file?: string | null
          pages?: string | null
          published_at?: string | null
          status?: string
          title: string
          updated_at?: string
          volume?: string | null
        }
        Update: {
          abstract_ar?: string | null
          abstract_en?: string | null
          anonymized_file?: string | null
          assigned_reviewers?: number[] | null
          author_id?: number
          created_at?: string
          decision_note?: string | null
          doi?: string | null
          editor_note?: string | null
          id?: number
          issue?: string | null
          keywords?: string | null
          manuscript_file?: string | null
          pages?: string | null
          published_at?: string | null
          status?: string
          title?: string
          updated_at?: string
          volume?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "publications_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      question_answers: {
        Row: {
          choice_index: number | null
          choice_indices: Json | null
          created_at: string
          id: number
          question_id: number
          student_id: number
          text: string | null
        }
        ComputedFields: never
        Insert: {
          choice_index?: number | null
          choice_indices?: Json | null
          created_at?: string
          id?: number
          question_id: number
          student_id: number
          text?: string | null
        }
        Update: {
          choice_index?: number | null
          choice_indices?: Json | null
          created_at?: string
          id?: number
          question_id?: number
          student_id?: number
          text?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "question_answers_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "questions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "question_answers_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "questions_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "question_answers_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      questions: {
        Row: {
          correct_index: number | null
          correct_indices: Json | null
          created_at: string
          id: number
          is_open: boolean
          lecture_id: number
          options: Json | null
          text: string
          type: string
        }
        ComputedFields: never
        Insert: {
          correct_index?: number | null
          correct_indices?: Json | null
          created_at?: string
          id?: number
          is_open?: boolean
          lecture_id: number
          options?: Json | null
          text: string
          type: string
        }
        Update: {
          correct_index?: number | null
          correct_indices?: Json | null
          created_at?: string
          id?: number
          is_open?: boolean
          lecture_id?: number
          options?: Json | null
          text?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "questions_lecture_id_fkey"
            columns: ["lecture_id"]
            isOneToOne: false
            referencedRelation: "lectures"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "questions_lecture_id_fkey"
            columns: ["lecture_id"]
            isOneToOne: false
            referencedRelation: "lectures_public"
            referencedColumns: ["id"]
          },
        ]
      }
      semesters: {
        Row: {
          id: number
          status: string
          term_no: number
          year_id: number
        }
        ComputedFields: never
        Insert: {
          id?: number
          status?: string
          term_no: number
          year_id: number
        }
        Update: {
          id?: number
          status?: string
          term_no?: number
          year_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "semesters_year_id_fkey"
            columns: ["year_id"]
            isOneToOne: false
            referencedRelation: "academic_years"
            referencedColumns: ["id"]
          },
        ]
      }
      sessions: {
        Row: {
          created_at: string
          expires_at: string
          token_hash: string
          user_id: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at: string
          token_hash: string
          user_id: number
        }
        Update: {
          created_at?: string
          expires_at?: string
          token_hash?: string
          user_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "sessions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      settings: {
        Row: {
          key: string
          value: string | null
        }
        ComputedFields: never
        Insert: {
          key: string
          value?: string | null
        }
        Update: {
          key?: string
          value?: string | null
        }
        Relationships: []
      }
      submissions: {
        Row: {
          assignment_id: number
          feedback: string | null
          file_id: number | null
          graded_at: string | null
          id: number
          points: number | null
          student_id: number
          submitted_at: string
          text: string | null
        }
        ComputedFields: never
        Insert: {
          assignment_id: number
          feedback?: string | null
          file_id?: number | null
          graded_at?: string | null
          id?: number
          points?: number | null
          student_id: number
          submitted_at?: string
          text?: string | null
        }
        Update: {
          assignment_id?: number
          feedback?: string | null
          file_id?: number | null
          graded_at?: string | null
          id?: number
          points?: number | null
          student_id?: number
          submitted_at?: string
          text?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "submissions_assignment_id_fkey"
            columns: ["assignment_id"]
            isOneToOne: false
            referencedRelation: "assignments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "submissions_file_id_fkey"
            columns: ["file_id"]
            isOneToOne: false
            referencedRelation: "files"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "submissions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      user_notification_prefs: {
        Row: {
          category: string
          enabled: boolean
          updated_at: string
          user_id: number
        }
        ComputedFields: never
        Insert: {
          category: string
          enabled?: boolean
          updated_at?: string
          user_id: number
        }
        Update: {
          category?: string
          enabled?: boolean
          updated_at?: string
          user_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "user_notification_prefs_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      users: {
        Row: {
          academic_status: string
          auth_id: string | null
          avatar_path: string | null
          created_at: string
          email: string | null
          failed_attempts: number
          gender: string | null
          id: number
          is_active: boolean
          is_staff: boolean
          last_login: string | null
          level: number | null
          locked_until: string | null
          must_change_password: boolean
          name: string
          password_hash: string | null
          phone: string | null
          platform_id: string | null
          position: string | null
          role: string
          track: string | null
          university_id: string | null
        }
        ComputedFields: never
        Insert: {
          academic_status?: string
          auth_id?: string | null
          avatar_path?: string | null
          created_at?: string
          email?: string | null
          failed_attempts?: number
          gender?: string | null
          id?: number
          is_active?: boolean
          is_staff?: boolean
          last_login?: string | null
          level?: number | null
          locked_until?: string | null
          must_change_password?: boolean
          name: string
          password_hash?: string | null
          phone?: string | null
          platform_id?: string | null
          position?: string | null
          role: string
          track?: string | null
          university_id?: string | null
        }
        Update: {
          academic_status?: string
          auth_id?: string | null
          avatar_path?: string | null
          created_at?: string
          email?: string | null
          failed_attempts?: number
          gender?: string | null
          id?: number
          is_active?: boolean
          is_staff?: boolean
          last_login?: string | null
          level?: number | null
          locked_until?: string | null
          must_change_password?: boolean
          name?: string
          password_hash?: string | null
          phone?: string | null
          platform_id?: string | null
          position?: string | null
          role?: string
          track?: string | null
          university_id?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      lectures_public: {
        Row: {
          broadcast_media: string | null
          broadcast_mode: string | null
          course_id: number | null
          created_at: string | null
          description: string | null
          duration_min: number | null
          id: number | null
          lecture_type: string | null
          live_url: string | null
          recording_note: string | null
          scheduled_at: string | null
          status: string | null
          title: string | null
          youtube_url: string | null
        }
        ComputedFields: never
        Insert: {
          broadcast_media?: string | null
          broadcast_mode?: string | null
          course_id?: number | null
          created_at?: string | null
          description?: string | null
          duration_min?: number | null
          id?: number | null
          lecture_type?: string | null
          live_url?: string | null
          recording_note?: string | null
          scheduled_at?: string | null
          status?: string | null
          title?: string | null
          youtube_url?: string | null
        }
        Update: {
          broadcast_media?: string | null
          broadcast_mode?: string | null
          course_id?: number | null
          created_at?: string | null
          description?: string | null
          duration_min?: number | null
          id?: number | null
          lecture_type?: string | null
          live_url?: string | null
          recording_note?: string | null
          scheduled_at?: string | null
          status?: string | null
          title?: string | null
          youtube_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lectures_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      publications_author: {
        Row: {
          abstract_ar: string | null
          abstract_en: string | null
          created_at: string | null
          id: number | null
          keywords: string | null
          published_at: string | null
          status: string | null
          title: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          abstract_ar?: string | null
          abstract_en?: string | null
          created_at?: string | null
          id?: number | null
          keywords?: string | null
          published_at?: string | null
          status?: string | null
          title?: string | null
          updated_at?: string | null
        }
        Update: {
          abstract_ar?: string | null
          abstract_en?: string | null
          created_at?: string | null
          id?: number | null
          keywords?: string | null
          published_at?: string | null
          status?: string | null
          title?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      questions_public: {
        Row: {
          created_at: string | null
          id: number | null
          is_open: boolean | null
          lecture_id: number | null
          options: Json | null
          text: string | null
          type: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: number | null
          is_open?: boolean | null
          lecture_id?: number | null
          options?: Json | null
          text?: string | null
          type?: string | null
        }
        Update: {
          created_at?: string | null
          id?: number | null
          is_open?: boolean | null
          lecture_id?: number | null
          options?: Json | null
          text?: string | null
          type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "questions_lecture_id_fkey"
            columns: ["lecture_id"]
            isOneToOne: false
            referencedRelation: "lectures"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "questions_lecture_id_fkey"
            columns: ["lecture_id"]
            isOneToOne: false
            referencedRelation: "lectures_public"
            referencedColumns: ["id"]
          },
        ]
      }
      settings_public: {
        Row: {
          key: string | null
          value: string | null
        }
        ComputedFields: never
        Insert: {
          key?: string | null
          value?: string | null
        }
        Update: {
          key?: string | null
          value?: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      academic_close_year_and_open_next: {
        Args: {
          p_archive_other_tracks?: boolean
          p_code: string
          p_label: string
          p_reason: string
        }
        Returns: Json
      }
      academic_open_second_semester: {
        Args: { p_year_id?: number }
        Returns: Json
      }
      academic_owner_decide_course_result: {
        Args: { p_decision: string; p_reason: string; p_result_id: number }
        Returns: Json
      }
      academic_owner_decide_graduation: {
        Args: {
          p_decision: string
          p_reason: string
          p_student_id: number
          p_year_id: number
        }
        Returns: Json
      }
      academic_owner_enroll_in_semester: {
        Args: {
          p_course_id?: number | null
          p_enforce_scope?: boolean
          p_include_family?: boolean
          p_level?: number | null
          p_notify?: boolean
          p_semester_id: number
          p_student_id: number
          p_track?: string | null
        }
        Returns: Json
      }
      academic_owner_list_course_results: {
        Args: { p_semester_id?: number; p_status?: string; p_year_id?: number }
        Returns: Json
      }
      academic_owner_list_graduation_candidates: {
        Args: { p_year_id?: number }
        Returns: Json
      }
      academic_owner_set_academic_status: {
        Args: { p_reason: string; p_status: string; p_student_id: number }
        Returns: Json
      }
      academic_preview_close_year: {
        Args: { p_year_id?: number }
        Returns: Json
      }
      academic_rebuild_course_results: {
        Args: { p_year_id?: number }
        Returns: Json
      }
      assessment_create: {
        Args: {
          p_audience?: string | null
          p_course_id: number
          p_description?: string | null
          p_duration_min?: number | null
          p_ends_at?: string | null
          p_lecture_id?: number | null
          p_max_attempts?: number
          p_passing_score?: number | null
          p_shuffle_options?: boolean
          p_shuffle_questions?: boolean
          p_show_correct_answers?: boolean
          p_show_score?: boolean
          p_starts_at?: string | null
          p_title: string
        }
        Returns: Json
      }
      assessment_delete: { Args: { p_exam_id: number }; Returns: Json }
      assessment_force_delete: { Args: { p_exam_id: number }; Returns: Json }
      assessment_delete_question: {
        Args: { p_question_id: number }
        Returns: Json
      }
      assessment_detail: { Args: { p_exam_id: number }; Returns: Json }
      assessment_reorder_questions: {
        Args: { p_exam_id: number; p_question_ids: number[] }
        Returns: Json
      }
      assessment_save_question: {
        Args: {
          p_correct_index?: number | null
          p_correct_indices?: Json | null
          p_exam_id: number
          p_options?: Json | null
          p_points?: number
          p_position?: number | null
          p_question_id?: number | null
          p_text: string
          p_type?: string
        }
        Returns: Json
      }
      assessment_list: { Args: { p_course_id: number }; Returns: Json }
      assessment_set_published: {
        Args: { p_exam_id: number; p_published: boolean }
        Returns: Json
      }
      assessment_update: {
        Args: {
          p_description?: string | null
          p_duration_min?: number | null
          p_ends_at?: string | null
          p_exam_id: number
          p_lecture_id?: number | null
          p_max_attempts?: number
          p_passing_score?: number | null
          p_shuffle_options?: boolean
          p_shuffle_questions?: boolean
          p_show_correct_answers?: boolean
          p_show_score?: boolean
          p_starts_at?: string | null
          p_title: string
        }
        Returns: Json
      }
      ai_append_user_message: {
        Args: { p_content: string; p_conversation_id: number }
        Returns: {
          content: string
          created_at: string
          id: number
          role: string
        }[]
      }
      ai_clear_history: { Args: Record<PropertyKey, never>; Returns: undefined }
      ai_conversation_messages: {
        Args: { p_conversation_id: number }
        Returns: {
          content: string
          created_at: string
          id: number
          role: string
        }[]
      }
      ai_conversations: {
        Args: Record<PropertyKey, never>
        Returns: {
          created_at: string
          id: number
          last_message: string
          message_count: number
          title: string
          updated_at: string
        }[]
      }
      ai_create_conversation: { Args: { p_title: string }; Returns: number }
      ai_delete_conversation: {
        Args: { p_conversation_id: number }
        Returns: undefined
      }
      ai_delete_last_assistant_message: {
        Args: { p_conversation_id: number }
        Returns: undefined
      }
      ai_essay_review_context: {
        Args: { p_attempt_id: number; p_question_id: number }
        Returns: Json
      }
      ai_essay_review_quota: {
        Args: { p_attempt_id: number; p_question_id: number }
        Returns: Json
      }
      ai_essay_review_record: {
        Args: { p_attempt_id: number; p_question_id: number }
        Returns: Json
      }
      ai_generation_quota: {
        Args: { p_exam_id: number }
        Returns: Json
      }
      ai_record_generation: {
        Args: { p_exam_id: number; p_question_count: number }
        Returns: Json
      }
      ai_public_settings: {
        Args: Record<PropertyKey, never>
        Returns: {
          enabled: boolean
          model: string
          provider: string
        }[]
      }
      auth_login_guard_check: { Args: { p_identifier: string }; Returns: Json }
      auth_record_login_attempt: {
        Args: { p_identifier: string; p_reason?: string; p_success: boolean }
        Returns: Json
      }
      can_see_course_notification: {
        Args: { p_course_id: number }
        Returns: boolean
      }
      course_for_student_lecture: {
        Args: { p_lecture_id: number; p_student_id: number }
        Returns: number
      }
      course_taught_by_current_user: {
        Args: { p_course_id: number }
        Returns: boolean
      }
      current_academic_year_id: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      current_semester_id: { Args: { p_term?: number }; Returns: number }
      current_user_id: { Args: Record<PropertyKey, never>; Returns: number }
      current_user_role: { Args: Record<PropertyKey, never>; Returns: string }
      forum_can_access_room: {
        Args: { p_room_id: number }
        Returns: boolean
      }
      forum_delete_message: {
        Args: { p_message_id: number }
        Returns: Json
      }
      forum_post_message: {
        Args: { p_body: string; p_room_id: number }
        Returns: Json
      }
      is_active_user: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_assistant: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_enrolled: { Args: { p_course: number }; Returns: boolean }
      is_owner: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_owner_by_auth_uid: { Args: { p_auth_uid: string }; Returns: boolean }
      is_self_or_owner: { Args: { p_user: number }; Returns: boolean }
      is_student: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_teacher: { Args: Record<PropertyKey, never>; Returns: boolean }
      lecture_points_award: {
        Args: {
          p_course_id: number
          p_lecture_id: number
          p_student_id: number
        }
        Returns: Json
      }
      login_email_for_identifier: {
        Args: { p_identifier: string }
        Returns: string
      }
      management_add_exam_question: {
        Args: {
          p_correct_index?: number
          p_exam_id: number
          p_options?: Json
          p_points?: number
          p_text: string
          p_type: string
        }
        Returns: Json
      }
      management_add_lecture: {
        Args: {
          p_broadcast_media?: string
          p_broadcast_mode?: string
          p_course_id: number
          p_description?: string
          p_duration_min?: number
          p_lecture_type?: string
          p_live_url?: string
          p_scheduled_at?: string
          p_title: string
          p_youtube_url?: string
        }
        Returns: Json
      }
      management_allocate_platform_id: {
        Args: { p_role: string; p_track?: string }
        Returns: string
      }
      management_assign_course_teacher: {
        Args: { p_course_id: number; p_teacher_id: number }
        Returns: Json
      }
      management_assign_publication_reviewers: {
        Args: {
          p_publication_id: number
          p_reviewer1: number
          p_reviewer2: number
        }
        Returns: Json
      }
      management_assign_publication_reviewers_v2: {
        Args: {
          p_deadline_days?: number
          p_publication_id: number
          p_reviewer1: number
          p_reviewer2: number
        }
        Returns: Json
      }
      management_extend_publication_review_deadline: {
        Args: { p_days?: number; p_publication_id: number }
        Returns: Json
      }
      management_publication_statistics: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      management_reassign_publication_reviewer: {
        Args: {
          p_publication_id: number
          p_reviewer: number
          p_slot: number
        }
        Returns: Json
      }
      management_send_publication_review_reminders: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      management_change_student_track: {
        Args: {
          p_level?: number
          p_student_id: number
          p_sync_enrollments?: boolean
          p_track: string
        }
        Returns: Json
      }
      management_create_course: {
        Args: {
          p_assignments_weight?: number
          p_attendance_weight?: number
          p_branch_track?: string
          p_code: string
          p_color?: string
          p_description?: string
          p_exams_weight?: number
          p_level?: number
          p_parent_course_id?: number
          p_teacher_id?: number
          p_title: string
          p_track?: string
        }
        Returns: Json
      }
      management_create_course_family: {
        Args: {
          p_assignments_weight?: number
          p_attendance_weight?: number
          p_color?: string
          p_description?: string
          p_exams_weight?: number
          p_level: number
          p_teacher_id?: number
          p_title: string
        }
        Returns: Json
      }
      management_create_exam: {
        Args: {
          p_course_id: number
          p_description?: string
          p_duration_min?: number
          p_ends_at?: string
          p_exam_kind?: string
          p_is_published?: boolean
          p_starts_at?: string
          p_title: string
        }
        Returns: Json
      }
      management_create_user_profile: {
        Args: {
          p_auth_id: string
          p_email?: string | null
          p_gender?: string
          p_level?: number
          p_name: string
          p_phone?: string
          p_platform_id: string
          p_position?: string
          p_role: string
          p_track?: string
          p_university_id?: string
        }
        Returns: Json
      }
      management_delete_course: { Args: { p_course_id: number }; Returns: Json }
      management_force_delete_course: {
        Args: { p_course_id: number }
        Returns: Json
      }
      management_force_delete_lecture: {
        Args: { p_lecture_id: number }
        Returns: Json
      }
      management_force_delete_user_cleanup: {
        Args: { p_user_id: number }
        Returns: Json
      }
      management_delete_exam_question: {
        Args: { p_question_id: number }
        Returns: Json
      }
      management_delete_lecture: {
        Args: { p_lecture_id: number }
        Returns: Json
      }
      management_delete_user_finalize: {
        Args: { p_expected_auth_id?: string; p_user_id: number }
        Returns: Json
      }
      management_bulk_enroll_students: {
        Args: {
          p_all_matching?: boolean
          p_archive?: boolean
          p_course_ids: number[]
          p_enforce_scope?: boolean
          p_include_family?: boolean
          p_level_filter?: number | null
          p_notify?: boolean
          p_reactivate?: boolean
          p_search?: string | null
          p_student_ids?: number[] | null
          p_track_filter?: string | null
        }
        Returns: Json
      }
      management_enroll_student: {
        Args: {
          p_course_id: number
          p_enforce_scope?: boolean
          p_identifier: string
          p_include_family?: boolean
          p_notify?: boolean
        }
        Returns: Json
      }
      management_enroll_student_in_track: {
        Args: { p_level?: number; p_student_id: number; p_track: string }
        Returns: Json
      }
      management_flag_password_change: {
        Args: { p_user_id: number; p_value: boolean }
        Returns: Json
      }
      management_generate_course_code: {
        Args: {
          p_branch_track?: string
          p_level: number
          p_parent_course_id?: number
        }
        Returns: string
      }
      management_get_lecture: { Args: { p_lecture_id: number }; Returns: Json }
      management_grade_submission: {
        Args: { p_feedback?: string; p_points: number; p_submission_id: number }
        Returns: Json
      }
      management_link_auth_id: {
        Args: { p_auth_id: string; p_user_id: number }
        Returns: Json
      }
      management_list_exam_questions: {
        Args: { p_exam_id: number }
        Returns: Json
      }
      management_log_auth_delete: {
        Args: { p_auth_id: string; p_user_id: number }
        Returns: Json
      }
      management_post_announcement: {
        Args: {
          p_audience?: string
          p_body?: string
          p_course_id: number
          p_link?: string
          p_title: string
        }
        Returns: Json
      }
      management_preflight_delete_course: {
        Args: { p_course_id: number }
        Returns: Json
      }
      management_preflight_delete_lecture: {
        Args: { p_lecture_id: number }
        Returns: Json
      }
      management_preflight_delete_user: {
        Args: { p_user_id: number }
        Returns: Json
      }
      management_decide_publication: {
        Args: {
          p_note?: string | null
          p_publication_id: number
          p_status: string
        }
        Returns: Json
      }
      management_clear_publication_reviewer_credentials: {
        Args: { p_user_id: number }
        Returns: Json
      }
      management_publication_review_queue: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      management_publication_reviewer_candidates: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      management_publication_reviewer_conflicts: {
        Args: { p_publication_id: number }
        Returns: Json
      }
      management_restore_archive: {
        Args: { p_archive_id: number }
        Returns: Json
      }
      management_save_publication_reviewer_credentials: {
        Args: {
          p_academic_rank: string
          p_specialization: string
          p_user_id: number
        }
        Returns: Json
      }
      management_remove_enrollment: {
        Args: { p_course_id: number; p_student_id: number }
        Returns: Json
      }
      management_set_attendance: {
        Args: { p_code?: string; p_lecture_id: number; p_open: boolean }
        Returns: Json
      }
      management_set_enrollment_status: {
        Args: { p_course_id: number; p_status: string; p_student_id: number }
        Returns: Json
      }
      management_set_publication_anonymized_file: {
        Args: { p_file: string; p_publication_id: number }
        Returns: Json
      }
      management_set_publication_bibliographic: {
        Args: {
          p_doi?: string | null
          p_issue?: string | null
          p_pages?: string | null
          p_publication_id: number
          p_volume?: string | null
        }
        Returns: Json
      }
      management_set_publication_reviewer_credentials: {
        Args: {
          p_academic_rank: string
          p_reviewer_id: number
          p_specialization: string
        }
        Returns: Json
      }
      management_set_user_active: {
        Args: { p_active: boolean; p_user_id: number }
        Returns: Json
      }
      management_student_points: {
        Args: Record<PropertyKey, never>
        Returns: {
          student_id: number
          total_points: number
          attendance_points: number
          interaction_points: number
          assignment_points: number
          exam_points: number
        }[]
      }
      management_transfer_student: {
        Args: {
          p_from_course_id: number
          p_student_id: number
          p_to_course_id: number
        }
        Returns: Json
      }
      management_update_course: {
        Args: {
          p_archived?: boolean
          p_assignments_weight?: number
          p_attendance_weight?: number
          p_code?: string
          p_color?: string
          p_course_id: number
          p_description?: string
          p_exams_weight?: number
          p_level?: number
          p_teacher_id?: number
          p_title: string
          p_track?: string
        }
        Returns: Json
      }
      management_update_setting: {
        Args: { p_key: string; p_value: string }
        Returns: Json
      }
      management_update_settings: {
        Args: { p_settings: Json }
        Returns: Json
      }
      management_update_academic_policies: {
        Args: { p_policies: Json }
        Returns: Json
      }
      management_update_user: {
        Args: {
          p_email?: string | null
          p_gender?: string
          p_level?: number
          p_name: string
          p_phone?: string
          p_platform_id?: string
          p_position?: string
          p_role?: string
          p_track?: string
          p_university_id?: string
          p_user_id: number
        }
        Returns: Json
      }
      mark_password_changed: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      my_account_stats: {
        Args: Record<PropertyKey, never>
        Returns: {
          courses_count: number
          unread_count: number
        }[]
      }
      my_notification_preferences: {
        Args: Record<PropertyKey, never>
        Returns: {
          category: string
          enabled: boolean
        }[]
      }
      my_notifications: {
        Args: Record<PropertyKey, never>
        Returns: {
          audience: string
          body: string
          course_id: number
          course_title: string
          created_at: string
          creator_name: string
          id: number
          is_read: boolean
          is_starred: boolean
          link: string
          title: string
          type: string
        }[]
      }
      my_profile: {
        Args: Record<PropertyKey, never>
        Returns: {
          avatar_path: string | null
          email: string
          id: number
          is_staff: boolean
          job_position: string
          level: string
          must_change_password: boolean
          name: string
          phone: string
          platform_id: string
          role: string
          track: string
          university_id: string
        }[]
      }
      owner_assessment_overview: {
        Args: { p_level?: number | null; p_track?: string | null }
        Returns: Json
      }
      publication_catalog: {
        Args: {
          p_limit?: number | null
          p_offset?: number | null
          p_search?: string | null
        }
        Returns: Json
      }
      publication_my_submissions: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      publication_submit: {
        Args: {
          p_abstract_ar?: string | null
          p_abstract_en?: string | null
          p_keywords?: string | null
          p_manuscript_file?: string | null
          p_title: string
        }
        Returns: Json
      }
      publication_submit_revision: {
        Args: {
          p_manuscript_file?: string | null
          p_note?: string | null
          p_publication_id: number
        }
        Returns: Json
      }
      publication_timeline: {
        Args: { p_publication_id: number }
        Returns: Json
      }
      reviewer_declare_publication_conflict: {
        Args: {
          p_publication_id: number
          p_reason: string
        }
        Returns: Json
      }
      reviewer_publication_assignments: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      reviewer_publication_blob: {
        Args: { p_publication_id: number }
        Returns: Json
      }
      reviewer_record_publication_decision: {
        Args: {
          p_notes: string
          p_publication_id: number
          p_recommendation: string
          p_scores: Json
        }
        Returns: Json
      }
      set_notification_preference: {
        Args: { p_category: string; p_enabled: boolean }
        Returns: undefined
      }
      student_assignment_submit: {
        Args: { p_assignment_id: number; p_text: string }
        Returns: Json
      }
      student_assignment_quiz_submit: {
        Args: { p_attempt_id: number }
        Returns: Json
      }
      student_assignment_save_answer: {
        Args: {
          p_attempt_id: number
          p_choice_index?: number
          p_choice_indices?: Json
          p_question_id: number
          p_text?: string
        }
        Returns: Json
      }
      student_assignment_quizzes: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      student_assignment_take: {
        Args: { p_exam_id: number }
        Returns: Json
      }
      student_assignments: { Args: Record<PropertyKey, never>; Returns: Json }
      student_dashboard: { Args: Record<PropertyKey, never>; Returns: Json }
      student_exam_result: { Args: { p_attempt_id: number }; Returns: Json }
      student_exam_save_answer: {
        Args: {
          p_attempt_id: number
          p_choice_index?: number
          p_choice_indices?: Json
          p_question_id: number
          p_text?: string
        }
        Returns: Json
      }
      student_exam_submit: { Args: { p_attempt_id: number }; Returns: Json }
      student_exam_take: { Args: { p_exam_id: number }; Returns: Json }
      student_exams: { Args: Record<PropertyKey, never>; Returns: Json }
      student_grades: { Args: Record<PropertyKey, never>; Returns: Json }
      student_lecture_attendance: {
        Args: { p_code: string; p_lecture_id: number }
        Returns: Json
      }
      student_lecture_detail: { Args: { p_lecture_id: number }; Returns: Json }
      student_lecture_points: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      student_lecture_interaction_answer: {
        Args: {
          p_choice_index?: number
          p_choice_indices?: Json
          p_question_id: number
          p_text?: string
        }
        Returns: Json
      }
      student_lecture_presence_heartbeat: {
        Args: { p_lecture_id: number; p_seconds: number }
        Returns: Json
      }
      student_lectures: { Args: Record<PropertyKey, never>; Returns: Json }
      student_points: { Args: Record<PropertyKey, never>; Returns: Json }
      teacher_course_detail: { Args: { p_course_id: number }; Returns: Json }
      teacher_courses: { Args: Record<PropertyKey, never>; Returns: Json }
      teacher_create_assignment: {
        Args: {
          p_course_id: number
          p_description?: string
          p_due_at?: string
          p_max_points?: number
          p_title: string
        }
        Returns: Json
      }
      teacher_dashboard: { Args: Record<PropertyKey, never>; Returns: Json }
      teacher_grading_detail: {
        Args: { p_attempt_id: number }
        Returns: Json
      }
      teacher_grade_essay: {
        Args: {
          p_attempt_id: number
          p_feedback?: string | null
          p_points: number
          p_question_id: number
        }
        Returns: Json
      }
      teacher_list_grading_queue: {
        Args: { p_course_id?: number | null }
        Returns: Json
      }
      teacher_list_my_course_results: {
        Args: { p_semester_id?: number; p_year_id?: number }
        Returns: Json
      }
      teacher_record_result_recommendation: {
        Args: { p_recommendation: string; p_result_id: number }
        Returns: Json
      }
      teaches_course: { Args: { p_course: number }; Returns: boolean }
      set_my_avatar: {
        Args: { p_path: string | null }
        Returns: Json
      }
      update_my_profile: {
        Args: { p_email: string; p_name: string; p_phone: string }
        Returns: undefined
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
