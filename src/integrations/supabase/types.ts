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
    PostgrestVersion: "13.0.4"
  }
  public: {
    Tables: {
      alerts: {
        Row: {
          bucket: string
          created_at: string
          id: number
          level: string
          message: string
          scope: string
          scope_id: string
          shop_id: string
        }
        Insert: {
          bucket: string
          created_at?: string
          id?: number
          level: string
          message: string
          scope: string
          scope_id: string
          shop_id: string
        }
        Update: {
          bucket?: string
          created_at?: string
          id?: number
          level?: string
          message?: string
          scope?: string
          scope_id?: string
          shop_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "alerts_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_log: {
        Row: {
          action: string
          actor: string | null
          created_at: string
          entity: string | null
          entity_id: string | null
          id: number
          meta: Json | null
        }
        Insert: {
          action: string
          actor?: string | null
          created_at?: string
          entity?: string | null
          entity_id?: string | null
          id?: number
          meta?: Json | null
        }
        Update: {
          action?: string
          actor?: string | null
          created_at?: string
          entity?: string | null
          entity_id?: string | null
          id?: number
          meta?: Json | null
        }
        Relationships: []
      }
      commission_plans: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          name: string
          shop_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
          shop_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          shop_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "commission_plans_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
        ]
      }
      commission_rules: {
        Row: {
          created_at: string
          id: string
          max_commission: number
          min_commission: number
          plan_id: string
          provider: Database["public"]["Enums"]["provider_enum"]
          rate_type: string
          rate_value: number
          txn_type: Database["public"]["Enums"]["txn_type_enum"]
        }
        Insert: {
          created_at?: string
          id?: string
          max_commission?: number
          min_commission?: number
          plan_id: string
          provider: Database["public"]["Enums"]["provider_enum"]
          rate_type: string
          rate_value?: number
          txn_type: Database["public"]["Enums"]["txn_type_enum"]
        }
        Update: {
          created_at?: string
          id?: string
          max_commission?: number
          min_commission?: number
          plan_id?: string
          provider?: Database["public"]["Enums"]["provider_enum"]
          rate_type?: string
          rate_value?: number
          txn_type?: Database["public"]["Enums"]["txn_type_enum"]
        }
        Relationships: [
          {
            foreignKeyName: "commission_rules_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "commission_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      lines: {
        Row: {
          created_at: string
          daily_limit: number
          id: string
          is_active: boolean
          label: string | null
          monthly_limit: number
          msisdn: string
          provider: Database["public"]["Enums"]["provider_enum"]
          shop_id: string
        }
        Insert: {
          created_at?: string
          daily_limit?: number
          id?: string
          is_active?: boolean
          label?: string | null
          monthly_limit?: number
          msisdn: string
          provider: Database["public"]["Enums"]["provider_enum"]
          shop_id: string
        }
        Update: {
          created_at?: string
          daily_limit?: number
          id?: string
          is_active?: boolean
          label?: string | null
          monthly_limit?: number
          msisdn?: string
          provider?: Database["public"]["Enums"]["provider_enum"]
          shop_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lines_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
        ]
      }
      merchant_commission_plan: {
        Row: {
          effective_from: string
          merchant_user_id: string
          plan_id: string
        }
        Insert: {
          effective_from?: string
          merchant_user_id: string
          plan_id: string
        }
        Update: {
          effective_from?: string
          merchant_user_id?: string
          plan_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "merchant_commission_plan_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "commission_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      merchant_wallets: {
        Row: {
          created_at: string
          daily_limit: number
          id: string
          is_active: boolean
          label: string | null
          merchant_user_id: string
          monthly_limit: number
          msisdn: string
          provider: Database["public"]["Enums"]["provider_enum"]
        }
        Insert: {
          created_at?: string
          daily_limit?: number
          id?: string
          is_active?: boolean
          label?: string | null
          merchant_user_id: string
          monthly_limit?: number
          msisdn: string
          provider: Database["public"]["Enums"]["provider_enum"]
        }
        Update: {
          created_at?: string
          daily_limit?: number
          id?: string
          is_active?: boolean
          label?: string | null
          merchant_user_id?: string
          monthly_limit?: number
          msisdn?: string
          provider?: Database["public"]["Enums"]["provider_enum"]
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          full_name: string | null
          phone: string | null
          role: Database["public"]["Enums"]["role_enum"]
          shop_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          full_name?: string | null
          phone?: string | null
          role: Database["public"]["Enums"]["role_enum"]
          shop_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          full_name?: string | null
          phone?: string | null
          role?: Database["public"]["Enums"]["role_enum"]
          shop_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
        ]
      }
      shop_commission_plan: {
        Row: {
          effective_from: string
          plan_id: string
          shop_id: string
        }
        Insert: {
          effective_from?: string
          plan_id: string
          shop_id: string
        }
        Update: {
          effective_from?: string
          plan_id?: string
          shop_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "shop_commission_plan_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "commission_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shop_commission_plan_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: true
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
        ]
      }
      shops: {
        Row: {
          created_at: string
          id: string
          logo_url: string | null
          name: string
        }
        Insert: {
          created_at?: string
          id?: string
          logo_url?: string | null
          name: string
        }
        Update: {
          created_at?: string
          id?: string
          logo_url?: string | null
          name?: string
        }
        Relationships: []
      }
      transactions: {
        Row: {
          amount: number
          commission: number
          confirmed_at: string | null
          created_at: string
          created_by: string
          fee: number
          id: string
          line_id: string
          merchant_user_id: string
          provider: Database["public"]["Enums"]["provider_enum"]
          reference: string | null
          shop_id: string
          status: Database["public"]["Enums"]["txn_status_enum"]
          txn_type: Database["public"]["Enums"]["txn_type_enum"]
          wallet_id: string
          profit: number
        }
        Insert: {
          amount: number
          commission?: number
          confirmed_at?: string | null
          created_at?: string
          created_by: string
          fee?: number
          profit?: number
          id?: string
          line_id: string
          merchant_user_id: string
          provider: Database["public"]["Enums"]["provider_enum"]
          reference?: string | null
          shop_id: string
          status?: Database["public"]["Enums"]["txn_status_enum"]
          txn_type: Database["public"]["Enums"]["txn_type_enum"]
          wallet_id: string
        }
        Update: {
          amount?: number
          commission?: number
          confirmed_at?: string | null
          created_at?: string
          created_by?: string
          fee?: number
          id?: string
          line_id?: string
          merchant_user_id?: string
          provider?: Database["public"]["Enums"]["provider_enum"]
          reference?: string | null
          shop_id?: string
          status?: Database["public"]["Enums"]["txn_status_enum"]
          txn_type?: Database["public"]["Enums"]["txn_type_enum"]
          wallet_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "transactions_line_id_fkey"
            columns: ["line_id"]
            isOneToOne: false
            referencedRelation: "lines"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_wallet_id_fkey"
            columns: ["wallet_id"]
            isOneToOne: false
            referencedRelation: "merchant_wallets"
            referencedColumns: ["id"]
          },
        ]
      }
      transfer_requests: {
        Row: {
          amount: number
          approved_by: string | null
          created_at: string
          id: string
          note: string | null
          provider: Database["public"]["Enums"]["provider_enum"]
          requested_by: string
          shop_id: string
          status: string
          txn_type: Database["public"]["Enums"]["txn_type_enum"]
          updated_at: string
          wallet_id: string
        }
        Insert: {
          amount: number
          approved_by?: string | null
          created_at?: string
          id?: string
          note?: string | null
          provider: Database["public"]["Enums"]["provider_enum"]
          requested_by: string
          shop_id: string
          status?: string
          txn_type: Database["public"]["Enums"]["txn_type_enum"]
          updated_at?: string
          wallet_id: string
        }
        Update: {
          amount?: number
          approved_by?: string | null
          created_at?: string
          id?: string
          note?: string | null
          provider?: Database["public"]["Enums"]["provider_enum"]
          requested_by?: string
          shop_id?: string
          status?: string
          txn_type?: Database["public"]["Enums"]["txn_type_enum"]
          updated_at?: string
          wallet_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "transfer_requests_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transfer_requests_wallet_id_fkey"
            columns: ["wallet_id"]
            isOneToOne: false
            referencedRelation: "merchant_wallets"
            referencedColumns: ["id"]
          },
        ]
      }
      usage_counters: {
        Row: {
          bucket: string
          id: number
          period_date: string
          received_total: number
          scope: string
          scope_id: string
          sent_total: number
        }
        Insert: {
          bucket: string
          id?: number
          period_date: string
          received_total?: number
          scope: string
          scope_id: string
          sent_total?: number
        }
        Update: {
          bucket?: string
          id?: number
          period_date?: string
          received_total?: number
          scope?: string
          scope_id?: string
          sent_total?: number
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      fn_bump_usage: {
        Args: {
          p_amount: number
          p_created_at: string
          p_scope: string
          p_scope_id: string
          p_txn_type: Database["public"]["Enums"]["txn_type_enum"]
        }
        Returns: undefined
      }
      fn_effective_plan_for_merchant: {
        Args: { p_user: string }
        Returns: string
      }
      fn_get_commission: {
        Args: {
          p_amount: number
          p_plan: string
          p_provider: Database["public"]["Enums"]["provider_enum"]
          p_txn_type: Database["public"]["Enums"]["txn_type_enum"]
        }
        Returns: number
      }
      rpc_record_transaction: {
        Args: {
          p_amount: number
          p_line_id: string
          p_merchant_user: string
          p_reference?: string
          p_txn_type: Database["public"]["Enums"]["txn_type_enum"]
          p_wallet_id: string
        }
        Returns: {
          amount: number
          commission: number
          confirmed_at: string | null
          created_at: string
          created_by: string
          fee: number
          id: string
          line_id: string
          merchant_user_id: string
          provider: Database["public"]["Enums"]["provider_enum"]
          reference: string | null
          shop_id: string
          status: Database["public"]["Enums"]["txn_status_enum"]
          txn_type: Database["public"]["Enums"]["txn_type_enum"]
          wallet_id: string
        }
      }
    }
    Enums: {
      provider_enum:
        | "vodafone_cash"
        | "etisalat_cash"
        | "orange_cash"
        | "instapay"
      role_enum: "staff" | "merchant" | "user"
      txn_status_enum:
        | "pending"
        | "approved"
        | "confirmed"
        | "failed"
        | "cancelled"
      txn_type_enum: "send" | "receive"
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
    Enums: {
      provider_enum: [
        "vodafone_cash",
        "etisalat_cash",
        "orange_cash",
        "instapay",
      ],
      role_enum: ["staff", "merchant", "user"],
      txn_status_enum: [
        "pending",
        "approved",
        "confirmed",
        "failed",
        "cancelled",
      ],
      txn_type_enum: ["send", "receive"],
    },
  },
} as const
