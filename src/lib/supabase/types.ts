// Bu dosya Supabase MCP `generate_typescript_types` ile üretildi.
// Elle düzenlemeyin — şema değiştiğinde yeniden üretin.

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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      admin_audit_log: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          detail: Json
          id: number
          resource_id: string | null
          resource_type: string
        }
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          detail?: Json
          id?: never
          resource_id?: string | null
          resource_type: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          detail?: Json
          id?: never
          resource_id?: string | null
          resource_type?: string
        }
        Relationships: []
      }
      platform_admins: {
        Row: {
          created_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          user_id?: string
        }
        Relationships: []
      }
      contract_shares: {
        Row: {
          contract_id: string
          created_at: string
          created_by: string | null
          expires_at: string | null
          id: string
          revoked_at: string | null
          token: string
        }
        Insert: {
          contract_id: string
          created_at?: string
          created_by?: string | null
          expires_at?: string | null
          id?: string
          revoked_at?: string | null
          token: string
        }
        Update: {
          contract_id?: string
          created_at?: string
          created_by?: string | null
          expires_at?: string | null
          id?: string
          revoked_at?: string | null
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "contract_shares_contract_id_fkey"
            columns: ["contract_id"]
            isOneToOne: false
            referencedRelation: "contracts"
            referencedColumns: ["id"]
          },
        ]
      }
      contract_documents: {
        Row: {
          contract_id: string
          created_at: string
          created_by: string | null
          id: string
          storage_path: string
          version_id: string
        }
        Insert: {
          contract_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          storage_path: string
          version_id: string
        }
        Update: {
          contract_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          storage_path?: string
          version_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "contract_documents_contract_id_fkey"
            columns: ["contract_id"]
            isOneToOne: false
            referencedRelation: "contracts"
            referencedColumns: ["id"]
          },
          {
            // 20260908100000: contract_documents_version_id_fkey →
            // contract_documents_version_fkey (bileşik FK — version_id
            // TEK BAŞINA değil, contract_id ile birlikte doğrulanır; bir
            // sözleşmenin, BAŞKA bir sözleşmenin sürümüne işaret eden bir
            // belge satırı açması artık DB seviyesinde imkânsız).
            foreignKeyName: "contract_documents_version_fkey"
            columns: ["version_id", "contract_id"]
            isOneToOne: true
            referencedRelation: "contract_versions"
            referencedColumns: ["id", "contract_id"]
          },
        ]
      }
      contract_findings: {
        Row: {
          code: string
          contract_id: string
          created_at: string
          detail: string
          id: number
          section_key: string | null
          severity: Database["public"]["Enums"]["finding_severity"]
          version_id: string | null
        }
        Insert: {
          code: string
          contract_id: string
          created_at?: string
          detail?: string
          id?: never
          section_key?: string | null
          severity: Database["public"]["Enums"]["finding_severity"]
          version_id?: string | null
        }
        Update: {
          code?: string
          contract_id?: string
          created_at?: string
          detail?: string
          id?: never
          section_key?: string | null
          severity?: Database["public"]["Enums"]["finding_severity"]
          version_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "contract_findings_contract_id_fkey"
            columns: ["contract_id"]
            isOneToOne: false
            referencedRelation: "contracts"
            referencedColumns: ["id"]
          },
          {
            // 20260908100000: bileşik FK, bkz. contract_documents yorumu.
            foreignKeyName: "contract_findings_version_fkey"
            columns: ["version_id", "contract_id"]
            isOneToOne: false
            referencedRelation: "contract_versions"
            referencedColumns: ["id", "contract_id"]
          },
        ]
      }
      // 20260913190000 uygulandı (2026-09-14). Bu blok o sırada elle yazılmıştı;
      // uygulandıktan sonra `generate_typescript_types` çıktısıyla KARŞILAŞTIRILDI
      // ve birebir aynı çıktı — o yüzden olduğu gibi bırakıldı.
      contract_interviews: {
        Row: {
          contract_id: string
          created_at: string
          revision: number
          state: Json
          updated_at: string
        }
        Insert: {
          contract_id: string
          created_at?: string
          revision?: number
          state: Json
          updated_at?: string
        }
        Update: {
          contract_id?: string
          created_at?: string
          revision?: number
          state?: Json
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "contract_interviews_contract_id_fkey"
            columns: ["contract_id"]
            isOneToOne: true
            referencedRelation: "contracts"
            referencedColumns: ["id"]
          },
        ]
      }
      contract_messages: {
        Row: {
          content: string
          contract_id: string
          created_at: string
          id: number
          role: Database["public"]["Enums"]["contract_message_role"]
        }
        Insert: {
          content: string
          contract_id: string
          created_at?: string
          id?: never
          role: Database["public"]["Enums"]["contract_message_role"]
        }
        Update: {
          content?: string
          contract_id?: string
          created_at?: string
          id?: never
          role?: Database["public"]["Enums"]["contract_message_role"]
        }
        Relationships: [
          {
            foreignKeyName: "contract_messages_contract_id_fkey"
            columns: ["contract_id"]
            isOneToOne: false
            referencedRelation: "contracts"
            referencedColumns: ["id"]
          },
        ]
      }
      contract_types: {
        Row: {
          code: string
          form_requirement: string
          name_key: string
          section_keys: string[]
        }
        Insert: {
          code: string
          form_requirement?: string
          name_key: string
          section_keys: string[]
        }
        Update: {
          code?: string
          form_requirement?: string
          name_key?: string
          section_keys?: string[]
        }
        Relationships: []
      }
      contract_versions: {
        Row: {
          contract_id: string
          created_at: string
          created_by: string | null
          id: string
          sections: Json
          source: Database["public"]["Enums"]["contract_version_source"]
          version_no: number
        }
        Insert: {
          contract_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          sections?: Json
          source: Database["public"]["Enums"]["contract_version_source"]
          version_no: number
        }
        Update: {
          contract_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          sections?: Json
          source?: Database["public"]["Enums"]["contract_version_source"]
          version_no?: number
        }
        Relationships: [
          {
            foreignKeyName: "contract_versions_contract_id_fkey"
            columns: ["contract_id"]
            isOneToOne: false
            referencedRelation: "contracts"
            referencedColumns: ["id"]
          },
        ]
      }
      contracts: {
        Row: {
          archived_at: string | null
          contract_type: string | null
          created_at: string
          created_by: string | null
          current_version_id: string | null
          id: string
          /** 'ai' | 'template' — DEĞİŞMEZ (contracts_immutable_origin,
           *  20260915100000). Jeneratör `string` üretiyor: bir CHECK, enum değil.
           *  Fiyatlamada rolü yok (2026-09-20'den beri tek fiyat). */
          origin: string
          status: Database["public"]["Enums"]["contract_status"]
          title: string
          updated_at: string
          workspace_id: string
        }
        Insert: {
          archived_at?: string | null
          contract_type?: string | null
          created_at?: string
          created_by?: string | null
          current_version_id?: string | null
          id?: string
          /** Opsiyonel çünkü kolonun default'u var ('ai'); yine de her
           *  oluşturma yolu AÇIKÇA yazmalı (20260915100000'in notu). */
          origin?: string
          status?: Database["public"]["Enums"]["contract_status"]
          title?: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          archived_at?: string | null
          contract_type?: string | null
          created_at?: string
          created_by?: string | null
          current_version_id?: string | null
          id?: string
          /** UPDATE tip düzeyinde mümkün ama DB reddeder: trigger
           *  `immutable_column` (42501) atar. Fiyatı belirleyen kolon. */
          origin?: string
          status?: Database["public"]["Enums"]["contract_status"]
          title?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "contracts_contract_type_fkey"
            columns: ["contract_type"]
            isOneToOne: false
            referencedRelation: "contract_types"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "contracts_current_version_id_fkey"
            columns: ["current_version_id"]
            isOneToOne: false
            referencedRelation: "contract_versions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contracts_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      // 20260930120000: AI işlemlerinin sözleşme başına sayacı (append-only).
      // Tek yazma yolu `record_contract_operation`; contract_id FK'siz düz uuid.
      contract_operation_runs: {
        Row: {
          actor_id: string | null
          contract_id: string
          created_at: string
          id: number
          idempotency_key: string | null
          operation: string
          workspace_id: string
        }
        Insert: {
          actor_id?: string | null
          contract_id: string
          created_at?: string
          id?: never
          idempotency_key?: string | null
          operation: string
          workspace_id: string
        }
        Update: {
          actor_id?: string | null
          contract_id?: string
          created_at?: string
          id?: never
          idempotency_key?: string | null
          operation?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "contract_operation_runs_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      // 20260930120000: bir sözleşmenin ilk PDF'inin ödemesi (kolon adı paddle_transaction_id kaldı). `status`
      // 'paid' | 'refunded' (CHECK, enum değil). Üyeler yalnızca okur; yazma
      // service_role RPC'leriyle (record_contract_payment / _refund).
      contract_payments: {
        Row: {
          contract_id: string
          created_at: string
          first_delivered_at: string | null
          id: string
          paddle_transaction_id: string
          paid_at: string
          refunded_at: string | null
          right_purchase_id: string | null
          status: string
          subscription_id: string | null
          workspace_id: string
        }
        Insert: {
          contract_id: string
          created_at?: string
          first_delivered_at?: string | null
          id?: string
          paddle_transaction_id: string
          paid_at?: string
          refunded_at?: string | null
          right_purchase_id?: string | null
          status?: string
          subscription_id?: string | null
          workspace_id: string
        }
        Update: {
          contract_id?: string
          created_at?: string
          first_delivered_at?: string | null
          id?: string
          paddle_transaction_id?: string
          paid_at?: string
          refunded_at?: string | null
          right_purchase_id?: string | null
          status?: string
          subscription_id?: string | null
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "contract_payments_right_purchase_id_fkey"
            columns: ["right_purchase_id"]
            isOneToOne: false
            referencedRelation: "contract_right_purchases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contract_payments_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "workspace_subscriptions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contract_payments_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      // 20261015120000: sözleşme hakkı alımı. `status` 'pending' (checkout öncesi
      // niyet) | 'paid' | 'partially_refunded' | 'refunded' (CHECK). Kalan =
      // quantity − used. Üyeler yalnızca okur; yazma RPC'lerle
      // (create_rights_intent, record_rights_*, spend_contract_right).
      contract_right_purchases: {
        Row: {
          consent_policy_version: string
          consented_at: string
          contract_id: string | null
          created_at: string
          id: string
          last_used_at: string | null
          order_ref: string | null
          paid_at: string | null
          pdf_consent_id: string | null
          quantity: number
          refunded_at: string | null
          status: string
          unit_price_kurus: number | null
          used: number
          user_id: string
          workspace_id: string
        }
        Insert: {
          consent_policy_version: string
          consented_at?: string
          contract_id?: string | null
          created_at?: string
          id?: string
          last_used_at?: string | null
          order_ref?: string | null
          paid_at?: string | null
          pdf_consent_id?: string | null
          quantity: number
          refunded_at?: string | null
          status?: string
          unit_price_kurus?: number | null
          used?: number
          user_id: string
          workspace_id: string
        }
        Update: {
          consent_policy_version?: string
          consented_at?: string
          contract_id?: string | null
          created_at?: string
          id?: string
          last_used_at?: string | null
          order_ref?: string | null
          paid_at?: string | null
          pdf_consent_id?: string | null
          quantity?: number
          refunded_at?: string | null
          status?: string
          unit_price_kurus?: number | null
          used?: number
          user_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "contract_right_purchases_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      // 20261015120000: Aylık Sınırsız abonelik. `status` 'pending' (checkout
      // öncesi niyet) ya da Lemon Squeezy aboneliğinin durumu (CHECK). Yalnızca
      // webhook yazar (record_subscription_state); üyeler okur.
      workspace_subscriptions: {
        Row: {
          consent_policy_version: string
          consented_at: string
          created_at: string
          ended_early_at: string | null
          ends_at: string | null
          id: string
          ls_updated_at: string | null
          renews_at: string | null
          status: string
          subscription_ref: string | null
          updated_at: string
          user_id: string
          workspace_id: string
        }
        Insert: {
          consent_policy_version: string
          consented_at?: string
          created_at?: string
          ended_early_at?: string | null
          ends_at?: string | null
          id?: string
          ls_updated_at?: string | null
          renews_at?: string | null
          status?: string
          subscription_ref?: string | null
          updated_at?: string
          user_id: string
          workspace_id: string
        }
        Update: {
          consent_policy_version?: string
          consented_at?: string
          created_at?: string
          ended_early_at?: string | null
          ends_at?: string | null
          id?: string
          ls_updated_at?: string | null
          renews_at?: string | null
          status?: string
          subscription_ref?: string | null
          updated_at?: string
          user_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workspace_subscriptions_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      llm_usage: {
        Row: {
          cached_input_tokens: number
          contract_id: string | null
          created_at: string
          id: number
          input_tokens: number
          model: string
          operation: string
          output_tokens: number
          provider: string
          workspace_id: string
        }
        Insert: {
          cached_input_tokens?: number
          contract_id?: string | null
          created_at?: string
          id?: never
          input_tokens: number
          model: string
          operation: string
          output_tokens: number
          provider: string
          workspace_id: string
        }
        Update: {
          cached_input_tokens?: number
          contract_id?: string | null
          created_at?: string
          id?: never
          input_tokens?: number
          model?: string
          operation?: string
          output_tokens?: number
          provider?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "llm_usage_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      // 20260930120000: operation_costs yeniden adlandırıldı, `credits` kolonu
      // düşürüldü — yalnızca sözleşme başına sınır kaldı.
      operation_limits: {
        Row: {
          is_placeholder: boolean
          operation: string
          per_contract_limit: number | null
        }
        Insert: {
          is_placeholder?: boolean
          operation: string
          per_contract_limit?: number | null
        }
        Update: {
          is_placeholder?: boolean
          operation?: string
          per_contract_limit?: number | null
        }
        Relationships: []
      }
      // 20260930120000: ödeme öncesi cayma onayı. Yazma `record_pdf_consent`;
      // işlem kimliğini ödeme kaydı bağlar.
      pdf_payment_consents: {
        Row: {
          consented_at: string
          contract_id: string
          id: string
          paddle_transaction_id: string | null
          policy_version: string
          user_id: string
          workspace_id: string
        }
        Insert: {
          consented_at?: string
          contract_id: string
          id?: string
          paddle_transaction_id?: string | null
          policy_version: string
          user_id: string
          workspace_id: string
        }
        Update: {
          consented_at?: string
          contract_id?: string
          id?: string
          paddle_transaction_id?: string | null
          policy_version?: string
          user_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pdf_payment_consents_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      // plan_defaults ve subscriptions 20260910120000_pay_as_you_go.sql ile,
      // bakiye ve defter tabloları 20260930120000 ile düşürüldü.
      profiles: {
        Row: {
          created_at: string
          email: string
          full_name: string
          id: string
          locale: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          email: string
          full_name?: string
          id: string
          locale?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string
          full_name?: string
          id?: string
          locale?: string
          updated_at?: string
        }
        Relationships: []
      }
      workspace_activity: {
        Row: {
          actor_id: string | null
          created_at: string
          id: number
          is_important: boolean
          kind: Database["public"]["Enums"]["activity_kind"]
          metadata: Json
          subject_id: string | null
          workspace_id: string
        }
        Insert: {
          actor_id?: string | null
          created_at?: string
          id?: never
          is_important?: boolean
          kind: Database["public"]["Enums"]["activity_kind"]
          metadata?: Json
          subject_id?: string | null
          workspace_id: string
        }
        Update: {
          actor_id?: string | null
          created_at?: string
          id?: never
          is_important?: boolean
          kind?: Database["public"]["Enums"]["activity_kind"]
          metadata?: Json
          subject_id?: string | null
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workspace_activity_actor_id_profiles_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workspace_activity_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      workspace_members: {
        Row: {
          created_at: string
          role: Database["public"]["Enums"]["workspace_role"]
          user_id: string
          workspace_id: string
        }
        Insert: {
          created_at?: string
          role?: Database["public"]["Enums"]["workspace_role"]
          user_id: string
          workspace_id: string
        }
        Update: {
          created_at?: string
          role?: Database["public"]["Enums"]["workspace_role"]
          user_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workspace_members_user_id_profiles_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workspace_members_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      workspaces: {
        Row: {
          created_at: string
          id: string
          is_personal: boolean
          name: string
          owner_id: string
          slug: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_personal?: boolean
          name: string
          owner_id: string
          slug: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          is_personal?: boolean
          name?: string
          owner_id?: string
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_llm_usage_summary: {
        Args: { p_since: string }
        Returns: {
          cached_input_tokens: number
          calls: number
          input_tokens: number
          model: string
          operation: string
          output_tokens: number
          provider: string
        }[]
      }
      admin_usage_stats: {
        Args: Record<PropertyKey, never>
        Returns: {
          pdfs_paid: number
          total_contracts: number
          total_messages: number
          total_users: number
          total_versions: number
          total_workspaces: number
        }[]
      }
      // 20260926120000: e-posta gönderim kotası (share / contact).
      claim_email_send: {
        Args: { p_kind: string; p_key: string }
        Returns: boolean
      }
      // 20261211120000: Gmail'de idempotency başlığı yok; webhook bildirimi
      // anahtar başına bir kez gönderir. Yalnızca service_role.
      claim_email_delivery: {
        Args: { p_key: string }
        Returns: boolean
      }
      release_email_delivery: {
        Args: { p_key: string }
        Returns: undefined
      }
      // 20260908120000: sayaç satırı + sürüm yazımını TEK transaction'da
      // birleştiren RPC — contract_versions'ın tek yazma yolu (B6).
      // 20260930120000: dönüşten `balance` kalktı.
      create_contract_version: {
        Args: {
          p_contract_id: string
          p_idempotency_key?: string | null
          p_sections: Json
          p_source: Database["public"]["Enums"]["contract_version_source"]
        }
        Returns: { version_id: string; version_no: number }[]
      }
      ensure_user_bootstrap: { Args: { p_user_id: string }; Returns: string }
      // 20260908130000: oturumsuz /s/[token] sayfasının service-role
      // istemcisi yerine geçen, YALNIZCA tek bir paylaşımı döndürebilen RPC.
      get_shared_contract: {
        Args: { p_token: string }
        Returns: {
          contract_id: string
          title: string
          status: Database["public"]["Enums"]["contract_status"]
          version_id: string | null
          sections: Json | null
          storage_path: string | null
        }[]
      }
      contract_operation_quota: {
        Args: { p_contract_id: string; p_operation: string }
        Returns: {
          used: number
          quota: number | null
          allowed: boolean
        }[]
      }
      // 20260930120000: ödeme / iade yazımı — yalnızca service_role.
      // 20261009120000: ödeme onaya (p_user_id) bağlı; iade satır yoksa iz bırakır.
      record_contract_payment: {
        Args: { p_consent_id: string; p_contract_id: string; p_transaction_id: string; p_user_id: string }
        Returns: boolean
      }
      record_contract_refund: {
        Args: { p_transaction_id: string; p_contract_id?: string | null }
        Returns: boolean
      }
      // 20261015120000: sözleşme hakkı + abonelik. record_* yalnızca service_role;
      // niyet/harcama/açma authenticated (admin/editor); billing_state invoker (RLS).
      create_rights_intent: {
        Args: {
          p_workspace_id: string
          p_quantity: number
          p_policy_version: string
          p_contract_id?: string | null
          p_pdf_consent_id?: string | null
        }
        Returns: string
      }
      record_rights_purchase: {
        Args: {
          p_order_ref: string
          p_purchase_id: string
          p_user_id: string
          p_quantity: number
          p_unit_price_kurus: number
        }
        Returns: {
          newly_paid: boolean
          spent_contract_id: string | null
        }[]
      }
      record_rights_refund: {
        Args: { p_order_ref: string; p_full: boolean; p_purchase_id?: string | null }
        Returns: boolean
      }
      spend_contract_right: {
        Args: { p_contract_id: string; p_consent_id: string }
        Returns: {
          payment_id: string
          remaining: number
        }[]
      }
      create_subscription_intent: {
        Args: { p_workspace_id: string; p_policy_version: string }
        Returns: string
      }
      record_subscription_state: {
        Args: {
          p_subscription_ref: string
          p_intent_id: string | null
          p_user_id: string | null
          p_status: string
          p_renews_at: string | null
          p_ends_at: string | null
          p_ls_updated_at: string
        }
        Returns: {
          changed: boolean
          previous_status: string
          ended_early: boolean
          subscriber_id: string
        }[]
      }
      request_subscription_end_now: {
        Args: { p_workspace_id: string }
        Returns: string
      }
      unlock_contract_with_subscription: {
        Args: { p_contract_id: string }
        Returns: string
      }
      workspace_billing_state: {
        Args: { p_workspace_id: string }
        Returns: {
          balance: number
          subscription_active: boolean
          subscription_status: string | null
          renews_at: string | null
          ends_at: string | null
        }[]
      }
      // 20261013120000: yalnızca service_role; tek çağıran scripts/close-account.mjs.
      record_account_closure: {
        Args: { p_user: string; p_detail: Json }
        Returns: undefined
      }
      // 20261010120000: contract_findings'in tek yazma yolu (doğrudan INSERT/DELETE kapalı).
      replace_contract_findings: {
        Args: { p_contract_id: string; p_findings: Json; p_version_id: string }
        Returns: {
          id: number
          code: string
          severity: Database["public"]["Enums"]["finding_severity"]
          section_key: string | null
          detail: string
        }[]
      }
      // 20261009120000: kota ayırma — sayar ve satırı sağlayıcı çağrısından ÖNCE yazar.
      reserve_contract_operation: {
        Args: { p_contract_id: string; p_idempotency_key: string; p_operation: string }
        Returns: {
          used: number
          quota: number | null
          allowed: boolean
        }[]
      }
      // 20260930120000: AI işlem sayacının tek yazma yolu.
      record_contract_operation: {
        Args: { p_contract_id: string; p_idempotency_key?: string | null; p_operation: string }
        Returns: undefined
      }
      // 20260930120000: ödeme öncesi cayma onayı; yeni satırın kimliği.
      record_pdf_consent: {
        Args: { p_contract_id: string; p_policy_version: string }
        Returns: string
      }
      // 20260930120000: ilk PDF teslim anı (yalnızca bir kez yazılır).
      mark_pdf_delivered: {
        Args: { p_contract_id: string }
        Returns: undefined
      }
      record_llm_usage: {
        Args: {
          p_cached_input_tokens?: number
          p_contract_id: string
          p_input_tokens: number
          p_model: string
          p_operation: string
          p_output_tokens: number
          p_provider: string
          p_workspace_id: string
        }
        Returns: undefined
      }
    }
    Enums: {
      activity_kind:
        | "member_joined"
        | "contract_created"
        | "contract_status_changed"
        | "plan_changed"
        | "pdf_refunded"
        | "pdf_paid"
      contract_message_role: "user" | "assistant"
      contract_status: "draft" | "review" | "ready" | "shared" | "error"
      contract_version_source: "ai_draft" | "ai_edit" | "manual"
      finding_severity: "info" | "warning" | "error"
      workspace_role: "admin" | "editor" | "viewer"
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
    Enums: {
      activity_kind: [
        "member_joined",
        "contract_created",
        "contract_status_changed",
        "plan_changed",
        "pdf_refunded",
        "pdf_paid",
      ],
      contract_message_role: ["user", "assistant"],
      contract_status: ["draft", "review", "ready", "shared", "error"],
      contract_version_source: ["ai_draft", "ai_edit", "manual"],
      finding_severity: ["info", "warning", "error"],
      workspace_role: ["admin", "editor", "viewer"],
    },
  },
} as const
