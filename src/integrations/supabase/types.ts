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
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      activity_log: {
        Row: {
          created_at: string
          id: string
          is_demo: boolean
          message: string
          project_id: string | null
          type: string
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_demo?: boolean
          message: string
          project_id?: string | null
          type?: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          is_demo?: boolean
          message?: string
          project_id?: string | null
          type?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "activity_log_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      characters: {
        Row: {
          age: number | null
          code: string
          created_at: string
          description: string
          id: string
          is_demo: boolean
          name: string
          portrait: string | null
          project_id: string
          reference_images: string[]
          role: string
          status: string
          traits: string
          updated_at: string
          user_id: string | null
          version: number
          voice_profile: string
        }
        ComputedFields: never
        Insert: {
          age?: number | null
          code?: string
          created_at?: string
          description?: string
          id?: string
          is_demo?: boolean
          name: string
          portrait?: string | null
          project_id: string
          reference_images?: string[]
          role?: string
          status?: string
          traits?: string
          updated_at?: string
          user_id?: string | null
          version?: number
          voice_profile?: string
        }
        Update: {
          age?: number | null
          code?: string
          created_at?: string
          description?: string
          id?: string
          is_demo?: boolean
          name?: string
          portrait?: string | null
          project_id?: string
          reference_images?: string[]
          role?: string
          status?: string
          traits?: string
          updated_at?: string
          user_id?: string | null
          version?: number
          voice_profile?: string
        }
        Relationships: [
          {
            foreignKeyName: "characters_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      cost_entries: {
        Row: {
          amount: number
          category: string
          created_at: string
          id: string
          incurred_on: string
          is_demo: boolean
          note: string
          project_id: string | null
          provider: string
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount?: number
          category?: string
          created_at?: string
          id?: string
          incurred_on?: string
          is_demo?: boolean
          note?: string
          project_id?: string | null
          provider?: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          amount?: number
          category?: string
          created_at?: string
          id?: string
          incurred_on?: string
          is_demo?: boolean
          note?: string
          project_id?: string | null
          provider?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cost_entries_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      documents: {
        Row: {
          content: string
          created_at: string
          id: string
          is_demo: boolean
          kind: string
          project_id: string
          section: string
          status: string
          updated_at: string
          user_id: string | null
          version: number
        }
        ComputedFields: never
        Insert: {
          content?: string
          created_at?: string
          id?: string
          is_demo?: boolean
          kind: string
          project_id: string
          section: string
          status?: string
          updated_at?: string
          user_id?: string | null
          version?: number
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          is_demo?: boolean
          kind?: string
          project_id?: string
          section?: string
          status?: string
          updated_at?: string
          user_id?: string | null
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "documents_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      episodes: {
        Row: {
          code: string
          created_at: string
          duration_min: number
          id: string
          is_demo: boolean
          number: number
          progress: number
          series_id: string
          status: string
          synopsis: string
          title: string
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          code?: string
          created_at?: string
          duration_min?: number
          id?: string
          is_demo?: boolean
          number?: number
          progress?: number
          series_id: string
          status?: string
          synopsis?: string
          title: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          code?: string
          created_at?: string
          duration_min?: number
          id?: string
          is_demo?: boolean
          number?: number
          progress?: number
          series_id?: string
          status?: string
          synopsis?: string
          title?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "episodes_series_id_fkey"
            columns: ["series_id"]
            isOneToOne: false
            referencedRelation: "series"
            referencedColumns: ["id"]
          },
        ]
      }
      generation_jobs: {
        Row: {
          attempts: number
          code: string
          completed_at: string | null
          created_at: string
          error: string | null
          error_code: string | null
          estimated_cost: number | null
          eta_minutes: number | null
          id: string
          input_tokens: number | null
          is_demo: boolean
          kind: string
          language: string | null
          model: string | null
          output_tokens: number | null
          params: NonNullable<Json>
          progress: number
          project_id: string | null
          provider: string
          result: Json | null
          saved_at: string | null
          scene_id: string | null
          shot_id: string | null
          started_at: string | null
          status: string
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          code?: string
          completed_at?: string | null
          created_at?: string
          error?: string | null
          error_code?: string | null
          estimated_cost?: number | null
          eta_minutes?: number | null
          id?: string
          input_tokens?: number | null
          is_demo?: boolean
          kind?: string
          language?: string | null
          model?: string | null
          output_tokens?: number | null
          params?: NonNullable<Json>
          progress?: number
          project_id?: string | null
          provider?: string
          result?: Json | null
          saved_at?: string | null
          scene_id?: string | null
          shot_id?: string | null
          started_at?: string | null
          status?: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          attempts?: number
          code?: string
          completed_at?: string | null
          created_at?: string
          error?: string | null
          error_code?: string | null
          estimated_cost?: number | null
          eta_minutes?: number | null
          id?: string
          input_tokens?: number | null
          is_demo?: boolean
          kind?: string
          language?: string | null
          model?: string | null
          output_tokens?: number | null
          params?: NonNullable<Json>
          progress?: number
          project_id?: string | null
          provider?: string
          result?: Json | null
          saved_at?: string | null
          scene_id?: string | null
          shot_id?: string | null
          started_at?: string | null
          status?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "generation_jobs_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "generation_jobs_scene_id_fkey"
            columns: ["scene_id"]
            isOneToOne: false
            referencedRelation: "scenes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "generation_jobs_shot_id_fkey"
            columns: ["shot_id"]
            isOneToOne: false
            referencedRelation: "shots"
            referencedColumns: ["id"]
          },
        ]
      }
      locations: {
        Row: {
          code: string
          color_palette: string[]
          continuity_notes: string
          created_at: string
          description: string
          environment: string
          id: string
          image: string | null
          is_demo: boolean
          lighting: string
          name: string
          project_id: string
          updated_at: string
          user_id: string | null
          weather: string
        }
        ComputedFields: never
        Insert: {
          code?: string
          color_palette?: string[]
          continuity_notes?: string
          created_at?: string
          description?: string
          environment?: string
          id?: string
          image?: string | null
          is_demo?: boolean
          lighting?: string
          name: string
          project_id: string
          updated_at?: string
          user_id?: string | null
          weather?: string
        }
        Update: {
          code?: string
          color_palette?: string[]
          continuity_notes?: string
          created_at?: string
          description?: string
          environment?: string
          id?: string
          image?: string | null
          is_demo?: boolean
          lighting?: string
          name?: string
          project_id?: string
          updated_at?: string
          user_id?: string | null
          weather?: string
        }
        Relationships: [
          {
            foreignKeyName: "locations_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      media_assets: {
        Row: {
          category: string
          created_at: string
          id: string
          is_demo: boolean
          mime_type: string
          name: string
          path: string
          project_id: string | null
          scene_id: string | null
          size_bytes: number
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          id?: string
          is_demo?: boolean
          mime_type?: string
          name: string
          path: string
          project_id?: string | null
          scene_id?: string | null
          size_bytes?: number
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          category?: string
          created_at?: string
          id?: string
          is_demo?: boolean
          mime_type?: string
          name?: string
          path?: string
          project_id?: string | null
          scene_id?: string | null
          size_bytes?: number
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "media_assets_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "media_assets_scene_id_fkey"
            columns: ["scene_id"]
            isOneToOne: false
            referencedRelation: "scenes"
            referencedColumns: ["id"]
          },
        ]
      }
      production_stages: {
        Row: {
          approved_at: string | null
          created_at: string
          id: string
          is_demo: boolean
          notes: string
          position: number
          progress: number
          project_id: string
          stage_key: string
          start_date: string | null
          status: string
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          created_at?: string
          id?: string
          is_demo?: boolean
          notes?: string
          position?: number
          progress?: number
          project_id: string
          stage_key: string
          start_date?: string | null
          status?: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          approved_at?: string | null
          created_at?: string
          id?: string
          is_demo?: boolean
          notes?: string
          position?: number
          progress?: number
          project_id?: string
          stage_key?: string
          start_date?: string | null
          status?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "production_stages_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          display_name: string
          id: string
          settings: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string
          id: string
          settings?: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string
          id?: string
          settings?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: []
      }
      projects: {
        Row: {
          archived: boolean
          aspect_ratio: string
          budget: number
          cover_image: string | null
          created_at: string
          current_stage: string
          description: string
          genre: string
          id: string
          is_demo: boolean
          language: string
          name: string
          progress: number
          project_type: string
          status: string
          target_duration_min: number
          updated_at: string
          user_id: string | null
          visual_style: string
        }
        ComputedFields: never
        Insert: {
          archived?: boolean
          aspect_ratio?: string
          budget?: number
          cover_image?: string | null
          created_at?: string
          current_stage?: string
          description?: string
          genre?: string
          id?: string
          is_demo?: boolean
          language?: string
          name: string
          progress?: number
          project_type?: string
          status?: string
          target_duration_min?: number
          updated_at?: string
          user_id?: string | null
          visual_style?: string
        }
        Update: {
          archived?: boolean
          aspect_ratio?: string
          budget?: number
          cover_image?: string | null
          created_at?: string
          current_stage?: string
          description?: string
          genre?: string
          id?: string
          is_demo?: boolean
          language?: string
          name?: string
          progress?: number
          project_type?: string
          status?: string
          target_duration_min?: number
          updated_at?: string
          user_id?: string | null
          visual_style?: string
        }
        Relationships: []
      }
      provider_secrets: {
        Row: {
          provider_key: string
          secret: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          provider_key: string
          secret: string
          updated_at?: string
          user_id: string
        }
        Update: {
          provider_key?: string
          secret?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      provider_settings: {
        Row: {
          created_at: string
          docs_url: string
          enabled: boolean
          id: string
          is_demo: boolean
          key_hint: string | null
          key_saved_at: string | null
          provider_key: string
          updated_at: string
          user_id: string
          verified_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          docs_url?: string
          enabled?: boolean
          id?: string
          is_demo?: boolean
          key_hint?: string | null
          key_saved_at?: string | null
          provider_key: string
          updated_at?: string
          user_id?: string
          verified_at?: string | null
        }
        Update: {
          created_at?: string
          docs_url?: string
          enabled?: boolean
          id?: string
          is_demo?: boolean
          key_hint?: string | null
          key_saved_at?: string | null
          provider_key?: string
          updated_at?: string
          user_id?: string
          verified_at?: string | null
        }
        Relationships: []
      }
      publish_posts: {
        Row: {
          created_at: string
          description: string
          hashtags: string[]
          id: string
          is_demo: boolean
          platform: string
          project_id: string | null
          published_at: string | null
          scheduled_at: string | null
          short_id: string | null
          status: string
          thumbnail: string | null
          title: string
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string
          hashtags?: string[]
          id?: string
          is_demo?: boolean
          platform?: string
          project_id?: string | null
          published_at?: string | null
          scheduled_at?: string | null
          short_id?: string | null
          status?: string
          thumbnail?: string | null
          title: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          description?: string
          hashtags?: string[]
          id?: string
          is_demo?: boolean
          platform?: string
          project_id?: string | null
          published_at?: string | null
          scheduled_at?: string | null
          short_id?: string | null
          status?: string
          thumbnail?: string | null
          title?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "publish_posts_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "publish_posts_short_id_fkey"
            columns: ["short_id"]
            isOneToOne: false
            referencedRelation: "shorts"
            referencedColumns: ["id"]
          },
        ]
      }
      scenes: {
        Row: {
          character_ids: string[]
          code: string
          created_at: string
          description: string
          duration_sec: number
          episode_id: string | null
          id: string
          is_demo: boolean
          lighting: string
          location_id: string | null
          position: number
          project_id: string
          script: string
          status: string
          time_of_day: string
          title: string
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          character_ids?: string[]
          code?: string
          created_at?: string
          description?: string
          duration_sec?: number
          episode_id?: string | null
          id?: string
          is_demo?: boolean
          lighting?: string
          location_id?: string | null
          position?: number
          project_id: string
          script?: string
          status?: string
          time_of_day?: string
          title: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          character_ids?: string[]
          code?: string
          created_at?: string
          description?: string
          duration_sec?: number
          episode_id?: string | null
          id?: string
          is_demo?: boolean
          lighting?: string
          location_id?: string | null
          position?: number
          project_id?: string
          script?: string
          status?: string
          time_of_day?: string
          title?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "scenes_episode_id_fkey"
            columns: ["episode_id"]
            isOneToOne: false
            referencedRelation: "episodes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "scenes_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "scenes_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      series: {
        Row: {
          code: string
          cover_image: string | null
          created_at: string
          description: string
          id: string
          is_demo: boolean
          project_id: string | null
          status: string
          title: string
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          code?: string
          cover_image?: string | null
          created_at?: string
          description?: string
          id?: string
          is_demo?: boolean
          project_id?: string | null
          status?: string
          title: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          code?: string
          cover_image?: string | null
          created_at?: string
          description?: string
          id?: string
          is_demo?: boolean
          project_id?: string | null
          status?: string
          title?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "series_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      shorts: {
        Row: {
          caption: string
          created_at: string
          duration_sec: number
          id: string
          is_demo: boolean
          project_id: string | null
          scene_id: string | null
          status: string
          thumbnail: string | null
          title: string
          updated_at: string
          user_id: string | null
          video: string | null
        }
        ComputedFields: never
        Insert: {
          caption?: string
          created_at?: string
          duration_sec?: number
          id?: string
          is_demo?: boolean
          project_id?: string | null
          scene_id?: string | null
          status?: string
          thumbnail?: string | null
          title: string
          updated_at?: string
          user_id?: string | null
          video?: string | null
        }
        Update: {
          caption?: string
          created_at?: string
          duration_sec?: number
          id?: string
          is_demo?: boolean
          project_id?: string | null
          scene_id?: string | null
          status?: string
          thumbnail?: string | null
          title?: string
          updated_at?: string
          user_id?: string | null
          video?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "shorts_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shorts_scene_id_fkey"
            columns: ["scene_id"]
            isOneToOne: false
            referencedRelation: "scenes"
            referencedColumns: ["id"]
          },
        ]
      }
      shots: {
        Row: {
          camera_angle: string
          camera_movement: string
          code: string
          created_at: string
          duration_sec: number
          generated_video: string | null
          id: string
          is_demo: boolean
          position: number
          reference_image: string | null
          scene_id: string
          shot_type: string
          status: string
          updated_at: string
          user_id: string | null
          video_prompt: string
          visual_description: string
        }
        ComputedFields: never
        Insert: {
          camera_angle?: string
          camera_movement?: string
          code?: string
          created_at?: string
          duration_sec?: number
          generated_video?: string | null
          id?: string
          is_demo?: boolean
          position?: number
          reference_image?: string | null
          scene_id: string
          shot_type?: string
          status?: string
          updated_at?: string
          user_id?: string | null
          video_prompt?: string
          visual_description?: string
        }
        Update: {
          camera_angle?: string
          camera_movement?: string
          code?: string
          created_at?: string
          duration_sec?: number
          generated_video?: string | null
          id?: string
          is_demo?: boolean
          position?: number
          reference_image?: string | null
          scene_id?: string
          shot_type?: string
          status?: string
          updated_at?: string
          user_id?: string | null
          video_prompt?: string
          visual_description?: string
        }
        Relationships: [
          {
            foreignKeyName: "shots_scene_id_fkey"
            columns: ["scene_id"]
            isOneToOne: false
            referencedRelation: "scenes"
            referencedColumns: ["id"]
          },
        ]
      }
      versions: {
        Row: {
          created_at: string
          entity_id: string
          entity_type: string
          id: string
          is_demo: boolean
          note: string
          snapshot: NonNullable<Json>
          updated_at: string
          user_id: string | null
          version: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          entity_id: string
          entity_type: string
          id?: string
          is_demo?: boolean
          note?: string
          snapshot?: NonNullable<Json>
          updated_at?: string
          user_id?: string | null
          version?: number
        }
        Update: {
          created_at?: string
          entity_id?: string
          entity_type?: string
          id?: string
          is_demo?: boolean
          note?: string
          snapshot?: NonNullable<Json>
          updated_at?: string
          user_id?: string | null
          version?: number
        }
        Relationships: []
      }
    }
    Views: {
      cost_by_project: {
        Row: {
          is_demo: boolean | null
          project_id: string | null
          total: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "cost_entries_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      cost_monthly: {
        Row: {
          category: string | null
          is_demo: boolean | null
          month: string | null
          total: number | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      remove_provider_key: { Args: { p_provider: string }; Returns: undefined }
      save_provider_key: {
        Args: { p_key: string; p_provider: string }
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
