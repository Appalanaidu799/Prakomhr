export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "17.1";
  };
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          email: string;
          full_name: string;
          role: "admin" | "user";
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          email: string;
          full_name?: string;
          role?: "admin" | "user";
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          full_name?: string;
          role?: "admin" | "user";
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      jobs: {
        Row: {
          id: string;
          job_title: string;
          department: string | null;
          job_description: string;
          responsibilities: string;
          qualifications: string;
          required_skills: string;
          min_experience: number | null;
          max_experience: number | null;
          location: string | null;
          employment_type: string;
          openings: number;
          salary_range: string | null;
          status: string;
          slug: string;
          job_description_storage_path: string | null;
          created_by: string | null;
          archived_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          job_title: string;
          department?: string | null;
          job_description: string;
          responsibilities?: string;
          qualifications?: string;
          required_skills?: string;
          min_experience?: number | null;
          max_experience?: number | null;
          location?: string | null;
          employment_type?: string;
          openings?: number;
          salary_range?: string | null;
          status?: string;
          slug: string;
          job_description_storage_path?: string | null;
          created_by?: string | null;
          archived_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          job_title?: string;
          department?: string | null;
          job_description?: string;
          responsibilities?: string;
          qualifications?: string;
          required_skills?: string;
          min_experience?: number | null;
          max_experience?: number | null;
          location?: string | null;
          employment_type?: string;
          openings?: number;
          salary_range?: string | null;
          status?: string;
          slug?: string;
          job_description_storage_path?: string | null;
          created_by?: string | null;
          archived_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "jobs_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      applications: {
        Row: {
          id: string;
          job_id: string;
          candidate_name: string;
          email: string;
          mobile: string;
          qualification: string;
          experience_years: number;
          location: string;
          resume_storage_path: string;
          resume_filename: string;
          resume_mime_type: string;
          resume_size_bytes: number | null;
          ats_score: number | null;
          matched_skills: string[];
          missing_skills: string[];
          ai_explanation: string | null;
          screening_status: string;
          screening_error: string | null;
          selection_status: string;
          screened_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          job_id: string;
          candidate_name: string;
          email: string;
          mobile: string;
          qualification: string;
          experience_years?: number;
          location: string;
          resume_storage_path: string;
          resume_filename: string;
          resume_mime_type: string;
          resume_size_bytes?: number | null;
          ats_score?: number | null;
          matched_skills?: string[];
          missing_skills?: string[];
          ai_explanation?: string | null;
          screening_status?: string;
          screening_error?: string | null;
          selection_status?: string;
          screened_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          job_id?: string;
          candidate_name?: string;
          email?: string;
          mobile?: string;
          qualification?: string;
          experience_years?: number;
          location?: string;
          resume_storage_path?: string;
          resume_filename?: string;
          resume_mime_type?: string;
          resume_size_bytes?: number | null;
          ats_score?: number | null;
          matched_skills?: string[];
          missing_skills?: string[];
          ai_explanation?: string | null;
          screening_status?: string;
          screening_error?: string | null;
          selection_status?: string;
          screened_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "applications_job_id_fkey";
            columns: ["job_id"];
            isOneToOne: false;
            referencedRelation: "jobs";
            referencedColumns: ["id"];
          },
        ];
      };
      shortlisted_candidates: {
        Row: {
          id: string;
          application_id: string;
          job_id: string;
          ats_score: number;
          review_stage: string;
          admin_notes: string | null;
          shortlisted_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          application_id: string;
          job_id: string;
          ats_score: number;
          review_stage?: string;
          admin_notes?: string | null;
          shortlisted_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          application_id?: string;
          job_id?: string;
          ats_score?: number;
          review_stage?: string;
          admin_notes?: string | null;
          shortlisted_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "shortlisted_candidates_application_id_fkey";
            columns: ["application_id"];
            isOneToOne: true;
            referencedRelation: "applications";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "shortlisted_candidates_job_id_fkey";
            columns: ["job_id"];
            isOneToOne: false;
            referencedRelation: "jobs";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "shortlisted_candidates_shortlisted_by_fkey";
            columns: ["shortlisted_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      hiring_campaigns: {
        Row: {
          id: string;
          job_id: string;
          campaign_name: string;
          target_audience: string | null;
          campaign_brief: string | null;
          status: string;
          starts_at: string | null;
          ends_at: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          job_id: string;
          campaign_name: string;
          target_audience?: string | null;
          campaign_brief?: string | null;
          status?: string;
          starts_at?: string | null;
          ends_at?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          job_id?: string;
          campaign_name?: string;
          target_audience?: string | null;
          campaign_brief?: string | null;
          status?: string;
          starts_at?: string | null;
          ends_at?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "hiring_campaigns_job_id_fkey";
            columns: ["job_id"];
            isOneToOne: false;
            referencedRelation: "jobs";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "hiring_campaigns_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      campaign_platform_posts: {
        Row: {
          id: string;
          campaign_id: string;
          platform: string;
          post_title: string;
          post_content: string;
          tracking_url: string | null;
          post_status: string;
          published_at: string | null;
          clicks_count: number;
          applications_count: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          campaign_id: string;
          platform: string;
          post_title: string;
          post_content: string;
          tracking_url?: string | null;
          post_status?: string;
          published_at?: string | null;
          clicks_count?: number;
          applications_count?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          campaign_id?: string;
          platform?: string;
          post_title?: string;
          post_content?: string;
          tracking_url?: string | null;
          post_status?: string;
          published_at?: string | null;
          clicks_count?: number;
          applications_count?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "campaign_platform_posts_campaign_id_fkey";
            columns: ["campaign_id"];
            isOneToOne: false;
            referencedRelation: "hiring_campaigns";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      is_authorized_admin: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
      get_public_active_job: {
        Args: { p_slug: string };
        Returns: Array<{
          id: string;
          job_title: string;
          department: string | null;
          job_description: string;
          responsibilities: string;
          qualifications: string;
          required_skills: string;
          min_experience: number | null;
          max_experience: number | null;
          location: string | null;
          employment_type: string;
          openings: number;
          salary_range: string | null;
          status: string;
          slug: string;
          created_at: string;
          updated_at: string;
        }>;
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
