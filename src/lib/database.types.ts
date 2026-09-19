export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      activity_items: {
        Row: {
          circle_id: string
          created_at: string
          data: Json
          enabled: boolean
          id: string
          kind: string
          media_id: string | null
          sort_order: number
          title: string
        }
        Insert: {
          circle_id: string
          created_at?: string
          data?: Json
          enabled?: boolean
          id?: string
          kind: string
          media_id?: string | null
          sort_order?: number
          title: string
        }
        Update: {
          circle_id?: string
          created_at?: string
          data?: Json
          enabled?: boolean
          id?: string
          kind?: string
          media_id?: string | null
          sort_order?: number
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "activity_items_circle_id_fkey"
            columns: ["circle_id"]
            isOneToOne: false
            referencedRelation: "circles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activity_items_media_id_fkey"
            columns: ["media_id"]
            isOneToOne: false
            referencedRelation: "media"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_conversations: {
        Row: {
          circle_id: string
          created_at: string
          distress_flag: boolean
          id: string
          kind: string
          started_by: string | null
        }
        Insert: {
          circle_id: string
          created_at?: string
          distress_flag?: boolean
          id?: string
          kind: string
          started_by?: string | null
        }
        Update: {
          circle_id?: string
          created_at?: string
          distress_flag?: boolean
          id?: string
          kind?: string
          started_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ai_conversations_circle_id_fkey"
            columns: ["circle_id"]
            isOneToOne: false
            referencedRelation: "circles"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_messages: {
        Row: {
          circle_id: string | null
          completion_tokens: number | null
          content: string
          conversation_id: string | null
          cost_usd: number | null
          created_at: string
          created_by: string | null
          error: string | null
          id: string
          model: string | null
          prompt_tokens: number | null
          role: string
          task: string
        }
        Insert: {
          circle_id?: string | null
          completion_tokens?: number | null
          content: string
          conversation_id?: string | null
          cost_usd?: number | null
          created_at?: string
          created_by?: string | null
          error?: string | null
          id?: string
          model?: string | null
          prompt_tokens?: number | null
          role: string
          task: string
        }
        Update: {
          circle_id?: string | null
          completion_tokens?: number | null
          content?: string
          conversation_id?: string | null
          cost_usd?: number | null
          created_at?: string
          created_by?: string | null
          error?: string | null
          id?: string
          model?: string | null
          prompt_tokens?: number | null
          role?: string
          task?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_messages_circle_id_fkey"
            columns: ["circle_id"]
            isOneToOne: false
            referencedRelation: "circles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "ai_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_usage: {
        Row: {
          circle_id: string
          cost_usd: number
          id: string
          month: string
          requests: number
          tokens: number
        }
        Insert: {
          circle_id: string
          cost_usd?: number
          id?: string
          month: string
          requests?: number
          tokens?: number
        }
        Update: {
          circle_id?: string
          cost_usd?: number
          id?: string
          month?: string
          requests?: number
          tokens?: number
        }
        Relationships: [
          {
            foreignKeyName: "ai_usage_circle_id_fkey"
            columns: ["circle_id"]
            isOneToOne: false
            referencedRelation: "circles"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_log: {
        Row: {
          action: string
          actor_id: string | null
          circle_id: string | null
          created_at: string
          details: Json
          id: number
          record_id: string | null
          table_name: string
        }
        Insert: {
          action: string
          actor_id?: string | null
          circle_id?: string | null
          created_at?: string
          details?: Json
          id?: never
          record_id?: string | null
          table_name: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          circle_id?: string | null
          created_at?: string
          details?: Json
          id?: never
          record_id?: string | null
          table_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "audit_log_circle_id_fkey"
            columns: ["circle_id"]
            isOneToOne: false
            referencedRelation: "circles"
            referencedColumns: ["id"]
          },
        ]
      }
      behaviour_logs: {
        Row: {
          before_text: string
          behaviour_text: string
          circle_id: string
          created_at: string
          helped_text: string | null
          id: string
          intensity: number | null
          logged_by: string | null
          occurred_at: string
          triggers: string[]
        }
        Insert: {
          before_text: string
          behaviour_text: string
          circle_id: string
          created_at?: string
          helped_text?: string | null
          id?: string
          intensity?: number | null
          logged_by?: string | null
          occurred_at?: string
          triggers?: string[]
        }
        Update: {
          before_text?: string
          behaviour_text?: string
          circle_id?: string
          created_at?: string
          helped_text?: string | null
          id?: string
          intensity?: number | null
          logged_by?: string | null
          occurred_at?: string
          triggers?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "behaviour_logs_circle_id_fkey"
            columns: ["circle_id"]
            isOneToOne: false
            referencedRelation: "circles"
            referencedColumns: ["id"]
          },
        ]
      }
      circle_members: {
        Row: {
          can_manage: boolean
          circle_id: string
          created_at: string
          display_name: string | null
          health_access: boolean
          id: string
          phone: string | null
          relationship: string | null
          role: Database["public"]["Enums"]["member_role"]
          updated_at: string
          user_id: string
          whatsapp: string | null
        }
        Insert: {
          can_manage?: boolean
          circle_id: string
          created_at?: string
          display_name?: string | null
          health_access?: boolean
          id?: string
          phone?: string | null
          relationship?: string | null
          role: Database["public"]["Enums"]["member_role"]
          updated_at?: string
          user_id: string
          whatsapp?: string | null
        }
        Update: {
          can_manage?: boolean
          circle_id?: string
          created_at?: string
          display_name?: string | null
          health_access?: boolean
          id?: string
          phone?: string | null
          relationship?: string | null
          role?: Database["public"]["Enums"]["member_role"]
          updated_at?: string
          user_id?: string
          whatsapp?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "circle_members_circle_id_fkey"
            columns: ["circle_id"]
            isOneToOne: false
            referencedRelation: "circles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "circle_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users_profile"
            referencedColumns: ["id"]
          },
        ]
      }
      circles: {
        Row: {
          ai_cap_usd: number | null
          created_at: string
          created_by: string | null
          id: string
          name: string
          setup_path: string
          setup_progress: Json
          timezone: string
          updated_at: string
        }
        Insert: {
          ai_cap_usd?: number | null
          created_at?: string
          created_by?: string | null
          id?: string
          name: string
          setup_path?: string
          setup_progress?: Json
          timezone?: string
          updated_at?: string
        }
        Update: {
          ai_cap_usd?: number | null
          created_at?: string
          created_by?: string | null
          id?: string
          name?: string
          setup_path?: string
          setup_progress?: Json
          timezone?: string
          updated_at?: string
        }
        Relationships: []
      }
      companion_settings: {
        Row: {
          calm_media_id: string | null
          calm_message: string | null
          circle_id: string
          id: string
          pin_hash: string | null
          reminder_sound: boolean
          reminders_enabled: boolean
          speech_rate: number
          text_size: string
          theme: string
          tiles: Json
          updated_at: string
          voice_name: string | null
        }
        Insert: {
          calm_media_id?: string | null
          calm_message?: string | null
          circle_id: string
          id?: string
          pin_hash?: string | null
          reminder_sound?: boolean
          reminders_enabled?: boolean
          speech_rate?: number
          text_size?: string
          theme?: string
          tiles?: Json
          updated_at?: string
          voice_name?: string | null
        }
        Update: {
          calm_media_id?: string | null
          calm_message?: string | null
          circle_id?: string
          id?: string
          pin_hash?: string | null
          reminder_sound?: boolean
          reminders_enabled?: boolean
          speech_rate?: number
          text_size?: string
          theme?: string
          tiles?: Json
          updated_at?: string
          voice_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "companion_settings_calm_media_id_fkey"
            columns: ["calm_media_id"]
            isOneToOne: false
            referencedRelation: "media"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "companion_settings_circle_id_fkey"
            columns: ["circle_id"]
            isOneToOne: true
            referencedRelation: "circles"
            referencedColumns: ["id"]
          },
        ]
      }
      consents: {
        Row: {
          basis: Database["public"]["Enums"]["consent_basis"]
          circle_id: string
          created_at: string
          details: string | null
          given_by: string | null
          given_by_name: string
          id: string
          method: string
          relationship: string | null
        }
        Insert: {
          basis: Database["public"]["Enums"]["consent_basis"]
          circle_id: string
          created_at?: string
          details?: string | null
          given_by?: string | null
          given_by_name: string
          id?: string
          method: string
          relationship?: string | null
        }
        Update: {
          basis?: Database["public"]["Enums"]["consent_basis"]
          circle_id?: string
          created_at?: string
          details?: string | null
          given_by?: string | null
          given_by_name?: string
          id?: string
          method?: string
          relationship?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "consents_circle_id_fkey"
            columns: ["circle_id"]
            isOneToOne: false
            referencedRelation: "circles"
            referencedColumns: ["id"]
          },
        ]
      }
      diary_entries: {
        Row: {
          circle_id: string
          created_at: string
          entry_date: string
          id: string
          kind: string
          logged_by: string | null
          note: string | null
          score: number | null
        }
        Insert: {
          circle_id: string
          created_at?: string
          entry_date?: string
          id?: string
          kind: string
          logged_by?: string | null
          note?: string | null
          score?: number | null
        }
        Update: {
          circle_id?: string
          created_at?: string
          entry_date?: string
          id?: string
          kind?: string
          logged_by?: string | null
          note?: string | null
          score?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "diary_entries_circle_id_fkey"
            columns: ["circle_id"]
            isOneToOne: false
            referencedRelation: "circles"
            referencedColumns: ["id"]
          },
        ]
      }
      directory_contacts: {
        Row: {
          address: string | null
          circle_id: string | null
          created_at: string
          description: string | null
          email: string | null
          id: string
          name: string
          phones: string[]
          sort_order: number
          website: string | null
        }
        Insert: {
          address?: string | null
          circle_id?: string | null
          created_at?: string
          description?: string | null
          email?: string | null
          id?: string
          name: string
          phones?: string[]
          sort_order?: number
          website?: string | null
        }
        Update: {
          address?: string | null
          circle_id?: string | null
          created_at?: string
          description?: string | null
          email?: string | null
          id?: string
          name?: string
          phones?: string[]
          sort_order?: number
          website?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "directory_contacts_circle_id_fkey"
            columns: ["circle_id"]
            isOneToOne: false
            referencedRelation: "circles"
            referencedColumns: ["id"]
          },
        ]
      }
      emergency_cards: {
        Row: {
          active: boolean
          circle_id: string
          contacts: Json
          critical_notes: string | null
          first_name: string
          id: string
          token: string
          updated_at: string
        }
        Insert: {
          active?: boolean
          circle_id: string
          contacts?: Json
          critical_notes?: string | null
          first_name: string
          id?: string
          token: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          circle_id?: string
          contacts?: Json
          critical_notes?: string | null
          first_name?: string
          id?: string
          token?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "emergency_cards_circle_id_fkey"
            columns: ["circle_id"]
            isOneToOne: true
            referencedRelation: "circles"
            referencedColumns: ["id"]
          },
        ]
      }
      feature_flags: {
        Row: {
          circle_id: string
          enabled: boolean
          id: string
          module: string
          updated_at: string
        }
        Insert: {
          circle_id: string
          enabled?: boolean
          id?: string
          module: string
          updated_at?: string
        }
        Update: {
          circle_id?: string
          enabled?: boolean
          id?: string
          module?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "feature_flags_circle_id_fkey"
            columns: ["circle_id"]
            isOneToOne: false
            referencedRelation: "circles"
            referencedColumns: ["id"]
          },
        ]
      }
      guidance_articles: {
        Row: {
          body: string
          category: string
          circle_id: string | null
          created_at: string
          fts: unknown
          id: string
          published: boolean
          slug: string
          sort_order: number
          summary: string
          title: string
        }
        Insert: {
          body: string
          category: string
          circle_id?: string | null
          created_at?: string
          fts?: unknown
          id?: string
          published?: boolean
          slug: string
          sort_order?: number
          summary: string
          title: string
        }
        Update: {
          body?: string
          category?: string
          circle_id?: string | null
          created_at?: string
          fts?: unknown
          id?: string
          published?: boolean
          slug?: string
          sort_order?: number
          summary?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "guidance_articles_circle_id_fkey"
            columns: ["circle_id"]
            isOneToOne: false
            referencedRelation: "circles"
            referencedColumns: ["id"]
          },
        ]
      }
      invites: {
        Row: {
          accepted_at: string | null
          accepted_by: string | null
          circle_id: string
          code: string
          created_at: string
          email: string | null
          expires_at: string
          id: string
          invited_by: string | null
          note: string | null
          phone: string | null
          revoked_at: string | null
          role: Database["public"]["Enums"]["member_role"]
        }
        Insert: {
          accepted_at?: string | null
          accepted_by?: string | null
          circle_id: string
          code: string
          created_at?: string
          email?: string | null
          expires_at?: string
          id?: string
          invited_by?: string | null
          note?: string | null
          phone?: string | null
          revoked_at?: string | null
          role: Database["public"]["Enums"]["member_role"]
        }
        Update: {
          accepted_at?: string | null
          accepted_by?: string | null
          circle_id?: string
          code?: string
          created_at?: string
          email?: string | null
          expires_at?: string
          id?: string
          invited_by?: string | null
          note?: string | null
          phone?: string | null
          revoked_at?: string | null
          role?: Database["public"]["Enums"]["member_role"]
        }
        Relationships: [
          {
            foreignKeyName: "invites_circle_id_fkey"
            columns: ["circle_id"]
            isOneToOne: false
            referencedRelation: "circles"
            referencedColumns: ["id"]
          },
        ]
      }
      life_chapters: {
        Row: {
          body: string | null
          circle_id: string
          created_at: string
          id: string
          kind: string
          sort_order: number
          title: string
          updated_at: string
        }
        Insert: {
          body?: string | null
          circle_id: string
          created_at?: string
          id?: string
          kind?: string
          sort_order?: number
          title: string
          updated_at?: string
        }
        Update: {
          body?: string | null
          circle_id?: string
          created_at?: string
          id?: string
          kind?: string
          sort_order?: number
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "life_chapters_circle_id_fkey"
            columns: ["circle_id"]
            isOneToOne: false
            referencedRelation: "circles"
            referencedColumns: ["id"]
          },
        ]
      }
      media: {
        Row: {
          circle_id: string
          created_at: string
          duration_seconds: number | null
          id: string
          is_sensitive: boolean
          kind: Database["public"]["Enums"]["media_kind"]
          mime_type: string | null
          size_bytes: number | null
          storage_path: string
          uploaded_by: string | null
        }
        Insert: {
          circle_id: string
          created_at?: string
          duration_seconds?: number | null
          id?: string
          is_sensitive?: boolean
          kind: Database["public"]["Enums"]["media_kind"]
          mime_type?: string | null
          size_bytes?: number | null
          storage_path: string
          uploaded_by?: string | null
        }
        Update: {
          circle_id?: string
          created_at?: string
          duration_seconds?: number | null
          id?: string
          is_sensitive?: boolean
          kind?: Database["public"]["Enums"]["media_kind"]
          mime_type?: string | null
          size_bytes?: number | null
          storage_path?: string
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "media_circle_id_fkey"
            columns: ["circle_id"]
            isOneToOne: false
            referencedRelation: "circles"
            referencedColumns: ["id"]
          },
        ]
      }
      medication_dose_alerts: {
        Row: {
          circle_id: string
          created_at: string
          id: string
          medication_id: string
          scheduled_for: string
        }
        Insert: {
          circle_id: string
          created_at?: string
          id?: string
          medication_id: string
          scheduled_for: string
        }
        Update: {
          circle_id?: string
          created_at?: string
          id?: string
          medication_id?: string
          scheduled_for?: string
        }
        Relationships: [
          {
            foreignKeyName: "medication_dose_alerts_circle_id_fkey"
            columns: ["circle_id"]
            isOneToOne: false
            referencedRelation: "circles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "medication_dose_alerts_medication_id_fkey"
            columns: ["medication_id"]
            isOneToOne: false
            referencedRelation: "medications"
            referencedColumns: ["id"]
          },
        ]
      }
      medication_logs: {
        Row: {
          circle_id: string
          id: string
          logged_at: string
          logged_by: string | null
          medication_id: string
          notes: string | null
          scheduled_for: string
          status: Database["public"]["Enums"]["med_log_status"]
        }
        Insert: {
          circle_id: string
          id?: string
          logged_at?: string
          logged_by?: string | null
          medication_id: string
          notes?: string | null
          scheduled_for: string
          status: Database["public"]["Enums"]["med_log_status"]
        }
        Update: {
          circle_id?: string
          id?: string
          logged_at?: string
          logged_by?: string | null
          medication_id?: string
          notes?: string | null
          scheduled_for?: string
          status?: Database["public"]["Enums"]["med_log_status"]
        }
        Relationships: [
          {
            foreignKeyName: "medication_logs_circle_id_fkey"
            columns: ["circle_id"]
            isOneToOne: false
            referencedRelation: "circles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "medication_logs_medication_id_fkey"
            columns: ["medication_id"]
            isOneToOne: false
            referencedRelation: "medications"
            referencedColumns: ["id"]
          },
        ]
      }
      medications: {
        Row: {
          active: boolean
          circle_id: string
          created_at: string
          created_by: string | null
          dose: string
          end_date: string | null
          form: string | null
          id: string
          instructions: string | null
          name: string
          prescriber: string | null
          start_date: string | null
          times: string[]
          updated_at: string
        }
        Insert: {
          active?: boolean
          circle_id: string
          created_at?: string
          created_by?: string | null
          dose: string
          end_date?: string | null
          form?: string | null
          id?: string
          instructions?: string | null
          name: string
          prescriber?: string | null
          start_date?: string | null
          times?: string[]
          updated_at?: string
        }
        Update: {
          active?: boolean
          circle_id?: string
          created_at?: string
          created_by?: string | null
          dose?: string
          end_date?: string | null
          form?: string | null
          id?: string
          instructions?: string | null
          name?: string
          prescriber?: string | null
          start_date?: string | null
          times?: string[]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "medications_circle_id_fkey"
            columns: ["circle_id"]
            isOneToOne: false
            referencedRelation: "circles"
            referencedColumns: ["id"]
          },
        ]
      }
      memories: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          body: string | null
          caption: string | null
          chapter_id: string | null
          circle_id: string
          created_at: string
          id: string
          kind: Database["public"]["Enums"]["memory_kind"]
          media_id: string | null
          parent_memory_id: string | null
          person_ref_id: string | null
          playlist_id: string | null
          prompt_question: string | null
          source: string
          status: Database["public"]["Enums"]["memory_status"]
          submitted_by: string | null
          title: string | null
          transcript: string | null
          updated_at: string
          use_in_remember: boolean
        }
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          body?: string | null
          caption?: string | null
          chapter_id?: string | null
          circle_id: string
          created_at?: string
          id?: string
          kind: Database["public"]["Enums"]["memory_kind"]
          media_id?: string | null
          parent_memory_id?: string | null
          person_ref_id?: string | null
          playlist_id?: string | null
          prompt_question?: string | null
          source?: string
          status?: Database["public"]["Enums"]["memory_status"]
          submitted_by?: string | null
          title?: string | null
          transcript?: string | null
          updated_at?: string
          use_in_remember?: boolean
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          body?: string | null
          caption?: string | null
          chapter_id?: string | null
          circle_id?: string
          created_at?: string
          id?: string
          kind?: Database["public"]["Enums"]["memory_kind"]
          media_id?: string | null
          parent_memory_id?: string | null
          person_ref_id?: string | null
          playlist_id?: string | null
          prompt_question?: string | null
          source?: string
          status?: Database["public"]["Enums"]["memory_status"]
          submitted_by?: string | null
          title?: string | null
          transcript?: string | null
          updated_at?: string
          use_in_remember?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "memories_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "life_chapters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "memories_circle_id_fkey"
            columns: ["circle_id"]
            isOneToOne: false
            referencedRelation: "circles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "memories_media_id_fkey"
            columns: ["media_id"]
            isOneToOne: false
            referencedRelation: "media"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "memories_parent_memory_id_fkey"
            columns: ["parent_memory_id"]
            isOneToOne: false
            referencedRelation: "memories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "memories_person_ref_id_fkey"
            columns: ["person_ref_id"]
            isOneToOne: false
            referencedRelation: "people"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "memories_playlist_id_fkey"
            columns: ["playlist_id"]
            isOneToOne: false
            referencedRelation: "playlists"
            referencedColumns: ["id"]
          },
        ]
      }
      missing_packs: {
        Row: {
          checklist: Json
          circle_id: string
          clothes_today: string | null
          clothes_updated_at: string | null
          description: string | null
          gps_app_link: string | null
          gps_notes: string | null
          id: string
          photo_media_id: string | null
          updated_at: string
          usual_places: string | null
        }
        Insert: {
          checklist?: Json
          circle_id: string
          clothes_today?: string | null
          clothes_updated_at?: string | null
          description?: string | null
          gps_app_link?: string | null
          gps_notes?: string | null
          id?: string
          photo_media_id?: string | null
          updated_at?: string
          usual_places?: string | null
        }
        Update: {
          checklist?: Json
          circle_id?: string
          clothes_today?: string | null
          clothes_updated_at?: string | null
          description?: string | null
          gps_app_link?: string | null
          gps_notes?: string | null
          id?: string
          photo_media_id?: string | null
          updated_at?: string
          usual_places?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "missing_packs_circle_id_fkey"
            columns: ["circle_id"]
            isOneToOne: true
            referencedRelation: "circles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "missing_packs_photo_media_id_fkey"
            columns: ["photo_media_id"]
            isOneToOne: false
            referencedRelation: "media"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_preferences: {
        Row: {
          circle_id: string
          id: string
          prefs: Json
          user_id: string
        }
        Insert: {
          circle_id: string
          id?: string
          prefs?: Json
          user_id: string
        }
        Update: {
          circle_id?: string
          id?: string
          prefs?: Json
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_preferences_circle_id_fkey"
            columns: ["circle_id"]
            isOneToOne: false
            referencedRelation: "circles"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          circle_id: string | null
          created_at: string
          data: Json
          id: string
          push_sent_at: string | null
          read_at: string | null
          type: string
          url: string | null
          user_id: string
        }
        Insert: {
          circle_id?: string | null
          created_at?: string
          data?: Json
          id?: string
          push_sent_at?: string | null
          read_at?: string | null
          type: string
          url?: string | null
          user_id: string
        }
        Update: {
          circle_id?: string | null
          created_at?: string
          data?: Json
          id?: string
          push_sent_at?: string | null
          read_at?: string | null
          type?: string
          url?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_circle_id_fkey"
            columns: ["circle_id"]
            isOneToOne: false
            referencedRelation: "circles"
            referencedColumns: ["id"]
          },
        ]
      }
      people: {
        Row: {
          call_method: string
          circle_id: string
          created_at: string
          id: string
          name: string
          notes: string | null
          phone: string | null
          photo_media_id: string | null
          relationship: string | null
          relationship_phrase: string | null
          show_on_companion: boolean
          sort_order: number
          updated_at: string
          voice_media_id: string | null
          whatsapp: string | null
        }
        Insert: {
          call_method?: string
          circle_id: string
          created_at?: string
          id?: string
          name: string
          notes?: string | null
          phone?: string | null
          photo_media_id?: string | null
          relationship?: string | null
          relationship_phrase?: string | null
          show_on_companion?: boolean
          sort_order?: number
          updated_at?: string
          voice_media_id?: string | null
          whatsapp?: string | null
        }
        Update: {
          call_method?: string
          circle_id?: string
          created_at?: string
          id?: string
          name?: string
          notes?: string | null
          phone?: string | null
          photo_media_id?: string | null
          relationship?: string | null
          relationship_phrase?: string | null
          show_on_companion?: boolean
          sort_order?: number
          updated_at?: string
          voice_media_id?: string | null
          whatsapp?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "people_circle_id_fkey"
            columns: ["circle_id"]
            isOneToOne: false
            referencedRelation: "circles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "people_photo_media_id_fkey"
            columns: ["photo_media_id"]
            isOneToOne: false
            referencedRelation: "media"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "people_voice_media_id_fkey"
            columns: ["voice_media_id"]
            isOneToOne: false
            referencedRelation: "media"
            referencedColumns: ["id"]
          },
        ]
      }
      person_health: {
        Row: {
          allergies: string | null
          blood_group: string | null
          circle_id: string
          clinic: string | null
          conditions: string | null
          created_at: string
          diagnosis: string | null
          doctor_name: string | null
          doctor_phone: string | null
          hearing: string | null
          id: string
          medical_aid: string | null
          mobility: string | null
          notes: string | null
          stage: string | null
          updated_at: string
          vision: string | null
        }
        Insert: {
          allergies?: string | null
          blood_group?: string | null
          circle_id: string
          clinic?: string | null
          conditions?: string | null
          created_at?: string
          diagnosis?: string | null
          doctor_name?: string | null
          doctor_phone?: string | null
          hearing?: string | null
          id?: string
          medical_aid?: string | null
          mobility?: string | null
          notes?: string | null
          stage?: string | null
          updated_at?: string
          vision?: string | null
        }
        Update: {
          allergies?: string | null
          blood_group?: string | null
          circle_id?: string
          clinic?: string | null
          conditions?: string | null
          created_at?: string
          diagnosis?: string | null
          doctor_name?: string | null
          doctor_phone?: string | null
          hearing?: string | null
          id?: string
          medical_aid?: string | null
          mobility?: string | null
          notes?: string | null
          stage?: string | null
          updated_at?: string
          vision?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "person_health_circle_id_fkey"
            columns: ["circle_id"]
            isOneToOne: true
            referencedRelation: "circles"
            referencedColumns: ["id"]
          },
        ]
      }
      persons: {
        Row: {
          calms: string | null
          circle_id: string
          created_at: string
          daily_routine: Json
          date_of_birth: string | null
          dislikes: string[]
          faith: string | null
          family_summary: string | null
          favourite_things: string[]
          full_name: string
          home_description: string | null
          home_photo_media_id: string | null
          home_place: string | null
          id: string
          likes: string[]
          owner_user_id: string | null
          photo_media_id: string | null
          preferred_name: string | null
          proud_moments: string | null
          story_intro: string | null
          updated_at: string
          upsets: string | null
          work_summary: string | null
        }
        Insert: {
          calms?: string | null
          circle_id: string
          created_at?: string
          daily_routine?: Json
          date_of_birth?: string | null
          dislikes?: string[]
          faith?: string | null
          family_summary?: string | null
          favourite_things?: string[]
          full_name: string
          home_description?: string | null
          home_photo_media_id?: string | null
          home_place?: string | null
          id?: string
          likes?: string[]
          owner_user_id?: string | null
          photo_media_id?: string | null
          preferred_name?: string | null
          proud_moments?: string | null
          story_intro?: string | null
          updated_at?: string
          upsets?: string | null
          work_summary?: string | null
        }
        Update: {
          calms?: string | null
          circle_id?: string
          created_at?: string
          daily_routine?: Json
          date_of_birth?: string | null
          dislikes?: string[]
          faith?: string | null
          family_summary?: string | null
          favourite_things?: string[]
          full_name?: string
          home_description?: string | null
          home_photo_media_id?: string | null
          home_place?: string | null
          id?: string
          likes?: string[]
          owner_user_id?: string | null
          photo_media_id?: string | null
          preferred_name?: string | null
          proud_moments?: string | null
          story_intro?: string | null
          updated_at?: string
          upsets?: string | null
          work_summary?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "persons_circle_id_fkey"
            columns: ["circle_id"]
            isOneToOne: true
            referencedRelation: "circles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "persons_home_photo_media_id_fkey"
            columns: ["home_photo_media_id"]
            isOneToOne: false
            referencedRelation: "media"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "persons_photo_media_id_fkey"
            columns: ["photo_media_id"]
            isOneToOne: false
            referencedRelation: "media"
            referencedColumns: ["id"]
          },
        ]
      }
      playlists: {
        Row: {
          circle_id: string
          created_at: string
          description: string | null
          id: string
          is_calm: boolean
          name: string
          sort_order: number
        }
        Insert: {
          circle_id: string
          created_at?: string
          description?: string | null
          id?: string
          is_calm?: boolean
          name: string
          sort_order?: number
        }
        Update: {
          circle_id?: string
          created_at?: string
          description?: string | null
          id?: string
          is_calm?: boolean
          name?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "playlists_circle_id_fkey"
            columns: ["circle_id"]
            isOneToOne: false
            referencedRelation: "circles"
            referencedColumns: ["id"]
          },
        ]
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          id: string
          p256dh: string
          user_agent: string | null
          user_id: string
        }
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          id?: string
          p256dh: string
          user_agent?: string | null
          user_id: string
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          id?: string
          p256dh?: string
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      reminders: {
        Row: {
          audio_media_id: string | null
          circle_id: string
          created_at: string
          days: number[]
          enabled: boolean
          id: string
          kind: string
          message: string | null
          times: string[]
          title: string
        }
        Insert: {
          audio_media_id?: string | null
          circle_id: string
          created_at?: string
          days?: number[]
          enabled?: boolean
          id?: string
          kind?: string
          message?: string | null
          times?: string[]
          title: string
        }
        Update: {
          audio_media_id?: string | null
          circle_id?: string
          created_at?: string
          days?: number[]
          enabled?: boolean
          id?: string
          kind?: string
          message?: string | null
          times?: string[]
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "reminders_audio_media_id_fkey"
            columns: ["audio_media_id"]
            isOneToOne: false
            referencedRelation: "media"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reminders_circle_id_fkey"
            columns: ["circle_id"]
            isOneToOne: false
            referencedRelation: "circles"
            referencedColumns: ["id"]
          },
        ]
      }
      rota_shifts: {
        Row: {
          carer_name: string
          circle_id: string
          created_at: string
          created_by: string | null
          ends_at: string
          id: string
          member_id: string | null
          notes: string | null
          phone: string | null
          starts_at: string
        }
        Insert: {
          carer_name: string
          circle_id: string
          created_at?: string
          created_by?: string | null
          ends_at: string
          id?: string
          member_id?: string | null
          notes?: string | null
          phone?: string | null
          starts_at: string
        }
        Update: {
          carer_name?: string
          circle_id?: string
          created_at?: string
          created_by?: string | null
          ends_at?: string
          id?: string
          member_id?: string | null
          notes?: string | null
          phone?: string | null
          starts_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "rota_shifts_circle_id_fkey"
            columns: ["circle_id"]
            isOneToOne: false
            referencedRelation: "circles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rota_shifts_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "circle_members"
            referencedColumns: ["id"]
          },
        ]
      }
      schedule_events: {
        Row: {
          circle_id: string
          created_at: string
          created_by: string | null
          ends_at: string | null
          id: string
          kind: string
          location: string | null
          notes: string | null
          person_ref_id: string | null
          starts_at: string
          title: string
          visitor_name: string | null
        }
        Insert: {
          circle_id: string
          created_at?: string
          created_by?: string | null
          ends_at?: string | null
          id?: string
          kind?: string
          location?: string | null
          notes?: string | null
          person_ref_id?: string | null
          starts_at: string
          title: string
          visitor_name?: string | null
        }
        Update: {
          circle_id?: string
          created_at?: string
          created_by?: string | null
          ends_at?: string | null
          id?: string
          kind?: string
          location?: string | null
          notes?: string | null
          person_ref_id?: string | null
          starts_at?: string
          title?: string
          visitor_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "schedule_events_circle_id_fkey"
            columns: ["circle_id"]
            isOneToOne: false
            referencedRelation: "circles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "schedule_events_person_ref_id_fkey"
            columns: ["person_ref_id"]
            isOneToOne: false
            referencedRelation: "people"
            referencedColumns: ["id"]
          },
        ]
      }
      tracks: {
        Row: {
          artist: string | null
          circle_id: string
          created_at: string
          external_url: string | null
          id: string
          media_id: string | null
          playlist_id: string
          sort_order: number
          title: string
        }
        Insert: {
          artist?: string | null
          circle_id: string
          created_at?: string
          external_url?: string | null
          id?: string
          media_id?: string | null
          playlist_id: string
          sort_order?: number
          title: string
        }
        Update: {
          artist?: string | null
          circle_id?: string
          created_at?: string
          external_url?: string | null
          id?: string
          media_id?: string | null
          playlist_id?: string
          sort_order?: number
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "tracks_circle_id_fkey"
            columns: ["circle_id"]
            isOneToOne: false
            referencedRelation: "circles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tracks_media_id_fkey"
            columns: ["media_id"]
            isOneToOne: false
            referencedRelation: "media"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tracks_playlist_id_fkey"
            columns: ["playlist_id"]
            isOneToOne: false
            referencedRelation: "playlists"
            referencedColumns: ["id"]
          },
        ]
      }
      users_profile: {
        Row: {
          created_at: string
          display_name: string | null
          email: string | null
          id: string
          phone: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          display_name?: string | null
          email?: string | null
          id: string
          phone?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_name?: string | null
          email?: string | null
          id?: string
          phone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      weekly_updates: {
        Row: {
          circle_id: string
          content: string
          created_at: string
          id: string
          stats: Json
          week_start: string
        }
        Insert: {
          circle_id: string
          content: string
          created_at?: string
          id?: string
          stats?: Json
          week_start: string
        }
        Update: {
          circle_id?: string
          content?: string
          created_at?: string
          id?: string
          stats?: Json
          week_start?: string
        }
        Relationships: [
          {
            foreignKeyName: "weekly_updates_circle_id_fkey"
            columns: ["circle_id"]
            isOneToOne: false
            referencedRelation: "circles"
            referencedColumns: ["id"]
          },
        ]
      }
      wellbeing_checkins: {
        Row: {
          answers: number[]
          circle_id: string
          created_at: string
          id: string
          shared: boolean
          total: number
          user_id: string
          week_start: string
        }
        Insert: {
          answers: number[]
          circle_id: string
          created_at?: string
          id?: string
          shared?: boolean
          total: number
          user_id: string
          week_start: string
        }
        Update: {
          answers?: number[]
          circle_id?: string
          created_at?: string
          id?: string
          shared?: boolean
          total?: number
          user_id?: string
          week_start?: string
        }
        Relationships: [
          {
            foreignKeyName: "wellbeing_checkins_circle_id_fkey"
            columns: ["circle_id"]
            isOneToOne: false
            referencedRelation: "circles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_invite: {
        Args: {
          p_code: string
          p_display_name?: string
          p_phone?: string
          p_relationship?: string
        }
        Returns: string
      }
      admin_set_edge_config: {
        Args: { p_service_key: string; p_url: string }
        Returns: undefined
      }
      approve_memory: {
        Args: {
          p_caption?: string
          p_chapter?: string
          p_memory: string
          p_person?: string
          p_playlist?: string
          p_prompt_question?: string
          p_use_in_remember?: boolean
        }
        Returns: {
          approved_at: string | null
          approved_by: string | null
          body: string | null
          caption: string | null
          chapter_id: string | null
          circle_id: string
          created_at: string
          id: string
          kind: Database["public"]["Enums"]["memory_kind"]
          media_id: string | null
          parent_memory_id: string | null
          person_ref_id: string | null
          playlist_id: string | null
          prompt_question: string | null
          source: string
          status: Database["public"]["Enums"]["memory_status"]
          submitted_by: string | null
          title: string | null
          transcript: string | null
          updated_at: string
          use_in_remember: boolean
        }
        SetofOptions: {
          from: "*"
          to: "memories"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      circle_summary: {
        Args: { p_circle: string; p_from: string; p_to: string }
        Returns: Json
      }
      create_circle: {
        Args: {
          p_consent?: Json
          p_member?: Json
          p_person: Json
          p_setup_path: string
        }
        Returns: string
      }
      create_invite: {
        Args: {
          p_circle: string
          p_email?: string
          p_note?: string
          p_phone?: string
          p_role: Database["public"]["Enums"]["member_role"]
        }
        Returns: {
          accepted_at: string | null
          accepted_by: string | null
          circle_id: string
          code: string
          created_at: string
          email: string | null
          expires_at: string
          id: string
          invited_by: string | null
          note: string | null
          phone: string | null
          revoked_at: string | null
          role: Database["public"]["Enums"]["member_role"]
        }
        SetofOptions: {
          from: "*"
          to: "invites"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      delete_circle: {
        Args: { p_circle: string; p_confirm: string }
        Returns: undefined
      }
      get_emergency_card: { Args: { p_token: string }; Returns: Json }
      get_on_duty: { Args: { p_circle: string }; Returns: Json }
      is_circle_member: {
        Args: {
          circle_id: string
          roles?: Database["public"]["Enums"]["member_role"][]
        }
        Returns: boolean
      }
      log_view: {
        Args: {
          p_circle: string
          p_details?: Json
          p_record?: string
          p_table: string
        }
        Returns: undefined
      }
      mark_setup: {
        Args: { p_circle: string; p_section: string; p_state: string }
        Returns: Json
      }
      preview_invite: { Args: { p_code: string }; Returns: Json }
      raise_alert: {
        Args: { p_circle: string; p_kind: string; p_note?: string }
        Returns: number
      }
      regenerate_emergency_token: {
        Args: { p_circle: string }
        Returns: string
      }
      search_guidance: {
        Args: { p_circle?: string; p_limit?: number; p_query: string }
        Returns: {
          body: string
          category: string
          id: string
          rank: number
          slug: string
          summary: string
          title: string
        }[]
      }
    }
    Enums: {
      consent_basis: "self" | "family_on_behalf" | "legal_curator"
      med_log_status: "given" | "missed" | "refused"
      media_kind: "image" | "audio" | "video" | "document"
      member_role: "lead" | "family" | "carer" | "friend" | "clinician"
      memory_kind:
        | "photo"
        | "voice"
        | "audio"
        | "song"
        | "written"
        | "message"
        | "video"
      memory_status: "draft" | "pending" | "approved" | "archived"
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
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      consent_basis: ["self", "family_on_behalf", "legal_curator"],
      med_log_status: ["given", "missed", "refused"],
      media_kind: ["image", "audio", "video", "document"],
      member_role: ["lead", "family", "carer", "friend", "clinician"],
      memory_kind: [
        "photo",
        "voice",
        "audio",
        "song",
        "written",
        "message",
        "video",
      ],
      memory_status: ["draft", "pending", "approved", "archived"],
    },
  },
} as const

