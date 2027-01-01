export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5";
  };
  public: {
    Tables: {
      academy_progress: {
        Row: {
          best_pitch_accuracy_pct: number | null;
          completed_at: string | null;
          course_slug: string;
          created_at: string;
          id: string;
          last_practiced_at: string | null;
          lesson_slug: string;
          metadata: Json;
          pitch_accuracy_pct: number | null;
          practice_sessions: number;
          progress_pct: number;
          status: string;
          streak_days: number;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          best_pitch_accuracy_pct?: number | null;
          completed_at?: string | null;
          course_slug: string;
          created_at?: string;
          id?: string;
          last_practiced_at?: string | null;
          lesson_slug: string;
          metadata?: Json;
          pitch_accuracy_pct?: number | null;
          practice_sessions?: number;
          progress_pct?: number;
          status?: string;
          streak_days?: number;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          best_pitch_accuracy_pct?: number | null;
          completed_at?: string | null;
          course_slug?: string;
          created_at?: string;
          id?: string;
          last_practiced_at?: string | null;
          lesson_slug?: string;
          metadata?: Json;
          pitch_accuracy_pct?: number | null;
          practice_sessions?: number;
          progress_pct?: number;
          status?: string;
          streak_days?: number;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      game_scores: {
        Row: {
          completion_status: string;
          difficulty: string;
          duration_seconds: number | null;
          game_type: string;
          id: string;
          metadata: Json;
          score: number;
          submitted_at: string;
          user_id: string;
          xp_earned: number;
        };
        Insert: {
          completion_status?: string;
          difficulty?: string;
          duration_seconds?: number | null;
          game_type: string;
          id?: string;
          metadata?: Json;
          score: number;
          submitted_at?: string;
          user_id: string;
          xp_earned?: number;
        };
        Update: {
          completion_status?: string;
          difficulty?: string;
          duration_seconds?: number | null;
          game_type?: string;
          id?: string;
          metadata?: Json;
          score?: number;
          submitted_at?: string;
          user_id?: string;
          xp_earned?: number;
        };
        Relationships: [];
      };
      harmony_rooms: {
        Row: {
          created_at: string;
          current_listeners: number;
          current_track_id: string | null;
          current_track_json: Json | null;
          description: string | null;
          ended_at: string | null;
          host_id: string;
          id: string;
          invite_code: string | null;
          is_playing: boolean;
          is_public: boolean;
          last_synced_at: string;
          max_participants: number;
          name: string;
          playback_position_sec: number;
          status: string;
          updated_at: string;
          vibe: string | null;
        };
        Insert: {
          created_at?: string;
          current_listeners?: number;
          current_track_id?: string | null;
          current_track_json?: Json | null;
          description?: string | null;
          ended_at?: string | null;
          host_id: string;
          id?: string;
          invite_code?: string | null;
          is_playing?: boolean;
          is_public?: boolean;
          last_synced_at?: string;
          max_participants?: number;
          name: string;
          playback_position_sec?: number;
          status?: string;
          updated_at?: string;
          vibe?: string | null;
        };
        Update: {
          created_at?: string;
          current_listeners?: number;
          current_track_id?: string | null;
          current_track_json?: Json | null;
          description?: string | null;
          ended_at?: string | null;
          host_id?: string;
          id?: string;
          invite_code?: string | null;
          is_playing?: boolean;
          is_public?: boolean;
          last_synced_at?: string;
          max_participants?: number;
          name?: string;
          playback_position_sec?: number;
          status?: string;
          updated_at?: string;
          vibe?: string | null;
        };
        Relationships: [];
      };
      liked_songs: {
        Row: {
          id: string;
          liked_at: string;
          track: Json;
          track_id: string;
          user_id: string;
        };
        Insert: {
          id?: string;
          liked_at?: string;
          track: Json;
          track_id: string;
          user_id: string;
        };
        Update: {
          id?: string;
          liked_at?: string;
          track?: Json;
          track_id?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      playlist_items: {
        Row: {
          added_at: string;
          id: string;
          playlist_id: string;
          position: number;
          track: Json;
          track_id: string;
          user_id: string;
        };
        Insert: {
          added_at?: string;
          id?: string;
          playlist_id: string;
          position?: number;
          track: Json;
          track_id: string;
          user_id: string;
        };
        Update: {
          added_at?: string;
          id?: string;
          playlist_id?: string;
          position?: number;
          track?: Json;
          track_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "playlist_items_playlist_id_fkey";
            columns: ["playlist_id"];
            isOneToOne: false;
            referencedRelation: "playlists";
            referencedColumns: ["id"];
          },
        ];
      };
      playlists: {
        Row: {
          cover_url: string | null;
          created_at: string;
          description: string | null;
          id: string;
          is_pinned: boolean;
          is_public: boolean;
          name: string;
          sort_order: number;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          cover_url?: string | null;
          created_at?: string;
          description?: string | null;
          id?: string;
          is_pinned?: boolean;
          is_public?: boolean;
          name: string;
          sort_order?: number;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          cover_url?: string | null;
          created_at?: string;
          description?: string | null;
          id?: string;
          is_pinned?: boolean;
          is_public?: boolean;
          name?: string;
          sort_order?: number;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          avatar_url: string | null;
          bio: string | null;
          created_at: string;
          display_name: string | null;
          id: string;
          preferences: Json;
          updated_at: string;
          username: string | null;
        };
        Insert: {
          avatar_url?: string | null;
          bio?: string | null;
          created_at?: string;
          display_name?: string | null;
          id: string;
          preferences?: Json;
          updated_at?: string;
          username?: string | null;
        };
        Update: {
          avatar_url?: string | null;
          bio?: string | null;
          created_at?: string;
          display_name?: string | null;
          id?: string;
          preferences?: Json;
          updated_at?: string;
          username?: string | null;
        };
        Relationships: [];
      };
      recently_played: {
        Row: {
          id: string;
          played_at: string;
          progress_seconds: number;
          track: Json;
          track_id: string;
          user_id: string;
        };
        Insert: {
          id?: string;
          played_at?: string;
          progress_seconds?: number;
          track: Json;
          track_id: string;
          user_id: string;
        };
        Update: {
          id?: string;
          played_at?: string;
          progress_seconds?: number;
          track?: Json;
          track_id?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      reel_likes: {
        Row: {
          created_at: string;
          id: string;
          reel_id: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          reel_id: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          reel_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "reel_likes_reel_id_fkey";
            columns: ["reel_id"];
            isOneToOne: false;
            referencedRelation: "reels";
            referencedColumns: ["id"];
          },
        ];
      };
      reels: {
        Row: {
          audio_url: string | null;
          caption: string | null;
          category: string;
          comments_count: number;
          created_at: string;
          creator_id: string;
          id: string;
          likes_count: number;
          parent_reel_id: string | null;
          status: string;
          thumbnail_url: string | null;
          title: string;
          track_id: string | null;
          track_json: Json | null;
          updated_at: string;
          video_url: string | null;
          views_count: number;
          visibility: string;
        };
        Insert: {
          audio_url?: string | null;
          caption?: string | null;
          category?: string;
          comments_count?: number;
          created_at?: string;
          creator_id: string;
          id?: string;
          likes_count?: number;
          parent_reel_id?: string | null;
          status?: string;
          thumbnail_url?: string | null;
          title: string;
          track_id?: string | null;
          track_json?: Json | null;
          updated_at?: string;
          video_url?: string | null;
          views_count?: number;
          visibility?: string;
        };
        Update: {
          audio_url?: string | null;
          caption?: string | null;
          category?: string;
          comments_count?: number;
          created_at?: string;
          creator_id?: string;
          id?: string;
          likes_count?: number;
          parent_reel_id?: string | null;
          status?: string;
          thumbnail_url?: string | null;
          title?: string;
          track_id?: string | null;
          track_json?: Json | null;
          updated_at?: string;
          video_url?: string | null;
          views_count?: number;
          visibility?: string;
        };
        Relationships: [
          {
            foreignKeyName: "reels_parent_reel_id_fkey";
            columns: ["parent_reel_id"];
            isOneToOne: false;
            referencedRelation: "reels";
            referencedColumns: ["id"];
          },
        ];
      };
      room_participants: {
        Row: {
          id: string;
          joined_at: string;
          last_seen_at: string;
          role: string;
          room_id: string;
          user_id: string;
        };
        Insert: {
          id?: string;
          joined_at?: string;
          last_seen_at?: string;
          role?: string;
          room_id: string;
          user_id: string;
        };
        Update: {
          id?: string;
          joined_at?: string;
          last_seen_at?: string;
          role?: string;
          room_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "room_participants_room_id_fkey";
            columns: ["room_id"];
            isOneToOne: false;
            referencedRelation: "harmony_rooms";
            referencedColumns: ["id"];
          },
        ];
      };
      room_queue_items: {
        Row: {
          added_by: string;
          created_at: string;
          id: string;
          position: number;
          room_id: string;
          status: string;
          track_id: string;
          track_json: Json;
          updated_at: string;
          upvotes: number;
        };
        Insert: {
          added_by: string;
          created_at?: string;
          id?: string;
          position?: number;
          room_id: string;
          status?: string;
          track_id: string;
          track_json: Json;
          updated_at?: string;
          upvotes?: number;
        };
        Update: {
          added_by?: string;
          created_at?: string;
          id?: string;
          position?: number;
          room_id?: string;
          status?: string;
          track_id?: string;
          track_json?: Json;
          updated_at?: string;
          upvotes?: number;
        };
        Relationships: [
          {
            foreignKeyName: "room_queue_items_room_id_fkey";
            columns: ["room_id"];
            isOneToOne: false;
            referencedRelation: "harmony_rooms";
            referencedColumns: ["id"];
          },
        ];
      };
      song_lyrics_cache: {
        Row: {
          created_at: string;
          expires_at: string | null;
          id: string;
          lrc_lines: Json;
          original_lyrics: string;
          source_language: string;
          target_language: string;
          track_id: string;
          translated_lyrics: string | null;
          translation_metadata: Json;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          expires_at?: string | null;
          id?: string;
          lrc_lines?: Json;
          original_lyrics: string;
          source_language?: string;
          target_language?: string;
          track_id: string;
          translated_lyrics?: string | null;
          translation_metadata?: Json;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          expires_at?: string | null;
          id?: string;
          lrc_lines?: Json;
          original_lyrics?: string;
          source_language?: string;
          target_language?: string;
          track_id?: string;
          translated_lyrics?: string | null;
          translation_metadata?: Json;
          updated_at?: string;
        };
        Relationships: [];
      };
      user_roles: {
        Row: {
          created_at: string;
          id: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          role?: Database["public"]["Enums"]["app_role"];
          user_id?: string;
        };
        Relationships: [];
      };
      user_settings: {
        Row: {
          created_at: string;
          crossfade_seconds: number;
          eq: Json;
          extras: Json;
          lyrics_language: string;
          notifications: Json;
          playback_rate: number;
          privacy: Json;
          theme: string;
          updated_at: string;
          user_id: string;
          volume: number;
        };
        Insert: {
          created_at?: string;
          crossfade_seconds?: number;
          eq?: Json;
          extras?: Json;
          lyrics_language?: string;
          notifications?: Json;
          playback_rate?: number;
          privacy?: Json;
          theme?: string;
          updated_at?: string;
          user_id: string;
          volume?: number;
        };
        Update: {
          created_at?: string;
          crossfade_seconds?: number;
          eq?: Json;
          extras?: Json;
          lyrics_language?: string;
          notifications?: Json;
          playback_rate?: number;
          privacy?: Json;
          theme?: string;
          updated_at?: string;
          user_id?: string;
          volume?: number;
        };
        Relationships: [];
      };
    };
    Views: {
      game_leaderboard: {
        Row: {
          avatar_url: string | null;
          completion_status: string;
          difficulty: string;
          duration_seconds: number | null;
          game_type: string;
          id: string;
          player_name: string;
          rank: number;
          score: number;
          submitted_at: string;
          user_id: string;
          xp_earned: number;
        };
        Relationships: [];
      };
    };
    Functions: {
      can_participate_in_harmony_room: {
        Args: {
          _room_id: string;
          _user_id: string;
        };
        Returns: boolean;
      };
      can_view_harmony_room: {
        Args: {
          _room_id: string;
          _user_id: string;
        };
        Returns: boolean;
      };
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"];
          _user_id: string;
        };
        Returns: boolean;
      };
      is_harmony_room_host: {
        Args: {
          _room_id: string;
          _user_id: string;
        };
        Returns: boolean;
      };
      join_harmony_room: {
        Args: {
          _invite_code?: string;
          _room_id: string;
        };
        Returns: Database["public"]["Tables"]["harmony_rooms"]["Row"];
      };
      leave_harmony_room: {
        Args: {
          _room_id: string;
        };
        Returns: undefined;
      };
      toggle_reel_like: {
        Args: {
          _reel_id: string;
        };
        Returns: {
          liked: boolean;
          likes_count: number;
        }[];
      };
      upvote_room_queue_item: {
        Args: {
          _item_id: string;
        };
        Returns: Database["public"]["Tables"]["room_queue_items"]["Row"];
      };
    };
    Enums: {
      app_role: "guest" | "user" | "artist" | "creator" | "admin";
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
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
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
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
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
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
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
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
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
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      app_role: ["guest", "user", "artist", "creator", "admin"],
    },
  },
} as const;
