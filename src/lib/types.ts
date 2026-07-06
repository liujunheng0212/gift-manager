// ── Row Types ──────────────────────────────────────────────

export interface Profile {
  id: string;
  name: string;
  phone: string;
  email: string;
  role: "marketing_manager" | "sales_consultant";
  status: "active" | "inactive";
  created_at: string;
  updated_at: string;
}

export interface Gift {
  id: string;
  name: string;
  category:
    | "visit_gift"
    | "test_drive_gift"
    | "order_gift"
    | "delivery_gift"
    | "event_gift"
    | "other";
  unit: string;
  unit_price: number;
  current_stock: number;
  warning_stock: number;
  image_url: string | null;
  status: "active" | "inactive";
  remark: string | null;
  created_at: string;
  updated_at: string;
}

export interface GiftInbound {
  id: string;
  gift_id: string;
  quantity: number;
  unit_price: number;
  total_amount: number;
  supplier: string | null;
  inbound_date: string;
  operator_id: string;
  remark: string | null;
  created_at: string;
}

export interface GiftRequest {
  id: string;
  request_no: string;
  applicant_id: string;
  gift_id: string;
  quantity: number;
  unit_price: number;
  total_amount: number;
  scene: string;
  customer_name: string;
  customer_phone_last4: string;
  customer_stage: string;
  order_no: string | null;
  delivery_date: string | null;
  reason: string;
  status:
    | "pending_approval"
    | "rejected"
    | "approved"
    | "issued"
    | "completed"
    | "voided";
  approved_by: string | null;
  approved_at: string | null;
  rejected_reason: string | null;
  issued_by: string | null;
  issued_at: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface StockMovement {
  id: string;
  gift_id: string;
  movement_type:
    | "inbound"
    | "issued"
    | "adjustment_plus"
    | "adjustment_minus"
    | "void_reverse";
  quantity: number;
  before_stock: number;
  after_stock: number;
  related_request_id: string | null;
  operator_id: string;
  reason: string | null;
  created_at: string;
}

// ── Insert Types ───────────────────────────────────────────

export interface GiftInsert {
  name: string;
  category: Gift["category"];
  unit: string;
  unit_price: number;
  current_stock?: number;
  warning_stock?: number;
  image_url?: string | null;
  status?: "active" | "inactive";
  remark?: string | null;
}

export interface GiftInboundInsert {
  gift_id: string;
  quantity: number;
  unit_price: number;
  total_amount: number;
  supplier?: string | null;
  inbound_date: string;
  operator_id: string;
  remark?: string | null;
}

export interface GiftRequestInsert {
  applicant_id: string;
  gift_id: string;
  quantity: number;
  unit_price: number;
  total_amount: number;
  scene: string;
  customer_name: string;
  customer_phone_last4: string;
  customer_stage: string;
  order_no?: string | null;
  delivery_date?: string | null;
  reason: string;
}

export interface StockMovementInsert {
  gift_id: string;
  movement_type: StockMovement["movement_type"];
  quantity: number;
  before_stock: number;
  after_stock: number;
  related_request_id?: string | null;
  operator_id: string;
  reason?: string | null;
}

// ── Update Types ───────────────────────────────────────────

export type GiftUpdate = Partial<
  Omit<Gift, "id" | "created_at" | "updated_at">
>;

// ── Supabase Database Type ─────────────────────────────────
// Shape matching @supabase/supabase-js GenericSchema expectations

interface DBRelationship {
  foreignKeyName: string;
  columns: string[];
  isOneToOne?: boolean;
  referencedRelation: string;
  referencedColumns: string[];
}

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: Profile;
        Insert: Omit<Profile, "created_at" | "updated_at">;
        Update: Partial<Omit<Profile, "id" | "created_at" | "updated_at">>;
        Relationships: DBRelationship[];
      };
      gifts: {
        Row: Gift;
        Insert: GiftInsert;
        Update: GiftUpdate;
        Relationships: DBRelationship[];
      };
      gift_inbounds: {
        Row: GiftInbound;
        Insert: GiftInboundInsert;
        Update: Partial<GiftInboundInsert>;
        Relationships: DBRelationship[];
      };
      gift_requests: {
        Row: GiftRequest;
        Insert: GiftRequestInsert;
        Update: Partial<Omit<GiftRequestInsert, "applicant_id">>;
        Relationships: DBRelationship[];
      };
      stock_movements: {
        Row: StockMovement;
        Insert: StockMovementInsert;
        Update: Partial<StockMovementInsert>;
        Relationships: DBRelationship[];
      };
    };
    Views: {};
    Functions: {
      get_request_no: {
        Args: Record<string, never>;
        Returns: string;
      };
    };
  };
};
