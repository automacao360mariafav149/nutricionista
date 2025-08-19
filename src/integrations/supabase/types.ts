export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instanciate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "12.2.3 (519615d)"
  }
  public: {
    Tables: {
      agua: {
        Row: {
          criado_em: string | null
          data: string
          horario: string
          id: string
          quantidade_ml: number
          usuario_id: string
        }
        Insert: {
          criado_em?: string | null
          data: string
          horario: string
          id?: string
          quantidade_ml: number
          usuario_id: string
        }
        Update: {
          criado_em?: string | null
          data?: string
          horario?: string
          id?: string
          quantidade_ml?: number
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lembretes_agua_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      analise_corporal: {
        Row: {
          criado_em: string | null
          data: string
          gordura_percentual: number | null
          id: string
          imc: number | null
          massa_muscular: number | null
          origem: string | null
          peso: number | null
          resumo: string | null
          usuario_id: string
        }
        Insert: {
          criado_em?: string | null
          data: string
          gordura_percentual?: number | null
          id?: string
          imc?: number | null
          massa_muscular?: number | null
          origem?: string | null
          peso?: number | null
          resumo?: string | null
          usuario_id: string
        }
        Update: {
          criado_em?: string | null
          data?: string
          gordura_percentual?: number | null
          id?: string
          imc?: number | null
          massa_muscular?: number | null
          origem?: string | null
          peso?: number | null
          resumo?: string | null
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "analise_corporal_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_histories: {
        Row: {
          id: number
          message: Json
          session_id: string
        }
        Insert: {
          id?: number
          message: Json
          session_id: string
        }
        Update: {
          id?: number
          message?: Json
          session_id?: string
        }
        Relationships: []
      }
      documents: {
        Row: {
          content: string | null
          created_at: string | null
          embedding: string | null
          id: number
          metadata: Json | null
          titulo: string | null
        }
        Insert: {
          content?: string | null
          created_at?: string | null
          embedding?: string | null
          id?: number
          metadata?: Json | null
          titulo?: string | null
        }
        Update: {
          content?: string | null
          created_at?: string | null
          embedding?: string | null
          id?: number
          metadata?: Json | null
          titulo?: string | null
        }
        Relationships: []
      }
      exercicios: {
        Row: {
          calorias_gastas: number | null
          criado_em: string | null
          duracao_minutos: number | null
          id: string
          nome_exercicio: string
          usuario_id: string
        }
        Insert: {
          calorias_gastas?: number | null
          criado_em?: string | null
          duracao_minutos?: number | null
          id?: string
          nome_exercicio: string
          usuario_id: string
        }
        Update: {
          calorias_gastas?: number | null
          criado_em?: string | null
          duracao_minutos?: number | null
          id?: string
          nome_exercicio?: string
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "exercicios_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      metas: {
        Row: {
          atingida: boolean | null
          criado_em: string | null
          data_limite: string | null
          descricao: string
          id: string
          tipo: string | null
          usuario_id: string
          valor_meta: string | null
        }
        Insert: {
          atingida?: boolean | null
          criado_em?: string | null
          data_limite?: string | null
          descricao: string
          id?: string
          tipo?: string | null
          usuario_id: string
          valor_meta?: string | null
        }
        Update: {
          atingida?: boolean | null
          criado_em?: string | null
          data_limite?: string | null
          descricao?: string
          id?: string
          tipo?: string | null
          usuario_id?: string
          valor_meta?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "metas_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      saldo_calorico: {
        Row: {
          calorias_consumidas: number | null
          calorias_gastas: number | null
          criado_em: string | null
          data: string
          id: string
          saldo_calorico: number | null
          usuario_id: string
        }
        Insert: {
          calorias_consumidas?: number | null
          calorias_gastas?: number | null
          criado_em?: string | null
          data: string
          id?: string
          saldo_calorico?: number | null
          usuario_id: string
        }
        Update: {
          calorias_consumidas?: number | null
          calorias_gastas?: number | null
          criado_em?: string | null
          data?: string
          id?: string
          saldo_calorico?: number | null
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "saldo_calorico_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      tokens: {
        Row: {
          cachedtokens: string | null
          completiontokens: string | null
          costusd: number | null
          id: number
          input: string | null
          output: string | null
          prompttokens: string | null
          timestamp: string | null
          workflow: string | null
        }
        Insert: {
          cachedtokens?: string | null
          completiontokens?: string | null
          costusd?: number | null
          id?: number
          input?: string | null
          output?: string | null
          prompttokens?: string | null
          timestamp?: string | null
          workflow?: string | null
        }
        Update: {
          cachedtokens?: string | null
          completiontokens?: string | null
          costusd?: number | null
          id?: number
          input?: string | null
          output?: string | null
          prompttokens?: string | null
          timestamp?: string | null
          workflow?: string | null
        }
        Relationships: []
      }
      usuarios: {
        Row: {
          altura: number | null
          circu_cintura: string | null
          circu_pescoço: string | null
          circu_quadril: string | null
          criado_em: string | null
          email: string | null
          foto_perfil: string | null
          id: string
          idade: number | null
          nome: string | null
          peso: number | null
          sessionID: string | null
          sexo: string | null
          telefone: string | null
        }
        Insert: {
          altura?: number | null
          circu_cintura?: string | null
          circu_pescoço?: string | null
          circu_quadril?: string | null
          criado_em?: string | null
          email?: string | null
          foto_perfil?: string | null
          id?: string
          idade?: number | null
          nome?: string | null
          peso?: number | null
          sessionID?: string | null
          sexo?: string | null
          telefone?: string | null
        }
        Update: {
          altura?: number | null
          circu_cintura?: string | null
          circu_pescoço?: string | null
          circu_quadril?: string | null
          criado_em?: string | null
          email?: string | null
          foto_perfil?: string | null
          id?: string
          idade?: number | null
          nome?: string | null
          peso?: number | null
          sessionID?: string | null
          sexo?: string | null
          telefone?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      add_water_intake: {
        Args: {
          p_user_id: string
          p_quantidade_ml: number
          p_data: string
          p_horario: string
        }
        Returns: undefined
      }
      get_water_total: {
        Args: { p_user_id: string; p_date: string }
        Returns: number
      }
      match_documents: {
        Args: { query_embedding: string; match_count?: number; filter?: Json }
        Returns: {
          id: number
          content: string
          metadata: Json
          similarity: number
        }[]
      }
      security_audit: {
        Args: Record<PropertyKey, never>
        Returns: {
          check_name: string
          status: string
          details: string
        }[]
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
