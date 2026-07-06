-- ============================================================
-- 4S Gift Management System — Schema & Seed Data
-- ============================================================

-- ── Helper: auto-update `updated_at` ─────────────────────

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ── Helper: generate request number GIFT-YYYYMMDD-XXX ───

CREATE OR REPLACE FUNCTION get_request_no()
RETURNS TEXT AS $$
DECLARE
  today_prefix TEXT;
  seq_num      INT;
  result       TEXT;
BEGIN
  today_prefix := 'GIFT-' || to_char(now(), 'YYYYMMDD');
  seq_num := COALESCE(
    (SELECT MAX(CAST(SUBSTRING(request_no FROM '\d{3}$') AS INT))
       FROM gift_requests
      WHERE request_no LIKE today_prefix || '-%'), 0) + 1;
  result := today_prefix || '-' || LPAD(seq_num::TEXT, 3, '0');
  RETURN result;
END;
$$ LANGUAGE plpgsql;

-- ── Enums ─────────────────────────────────────────────────

DO $$ BEGIN
  CREATE TYPE user_role AS ENUM ('marketing_manager', 'sales_consultant');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE user_status AS ENUM ('active', 'inactive');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE gift_category AS ENUM ('visit_gift', 'test_drive_gift', 'order_gift', 'delivery_gift', 'event_gift', 'other');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE gift_status AS ENUM ('active', 'inactive');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE request_status AS ENUM ('pending_approval', 'rejected', 'approved', 'issued', 'completed', 'voided');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE movement_type AS ENUM ('inbound', 'issued', 'adjustment_plus', 'adjustment_minus', 'void_reverse');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- ── Tables ────────────────────────────────────────────────

-- Profiles (linked to auth.users via id)
CREATE TABLE IF NOT EXISTS profiles (
  id         UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name       TEXT NOT NULL,
  phone      TEXT NOT NULL,
  email      TEXT NOT NULL,
  role       user_role NOT NULL DEFAULT 'sales_consultant',
  status     user_status NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TRIGGER set_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Gifts
CREATE TABLE IF NOT EXISTS gifts (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name          TEXT NOT NULL,
  category      gift_category NOT NULL,
  unit          TEXT NOT NULL DEFAULT '个',
  unit_price    NUMERIC(10, 2) NOT NULL DEFAULT 0,
  current_stock INTEGER NOT NULL DEFAULT 0,
  warning_stock INTEGER NOT NULL DEFAULT 10,
  image_url     TEXT,
  status        gift_status NOT NULL DEFAULT 'active',
  remark        TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TRIGGER set_gifts_updated_at
  BEFORE UPDATE ON gifts
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Gift Inbound Records
CREATE TABLE IF NOT EXISTS gift_inbounds (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  gift_id      UUID NOT NULL REFERENCES gifts(id) ON DELETE RESTRICT,
  quantity     INTEGER NOT NULL CHECK (quantity > 0),
  unit_price   NUMERIC(10, 2) NOT NULL,
  total_amount NUMERIC(12, 2) NOT NULL,
  supplier     TEXT,
  inbound_date DATE NOT NULL DEFAULT CURRENT_DATE,
  operator_id  UUID NOT NULL REFERENCES profiles(id),
  remark       TEXT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Gift Requests
CREATE TABLE IF NOT EXISTS gift_requests (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  request_no          TEXT NOT NULL UNIQUE DEFAULT get_request_no(),
  applicant_id        UUID NOT NULL REFERENCES profiles(id),
  gift_id             UUID NOT NULL REFERENCES gifts(id) ON DELETE RESTRICT,
  quantity            INTEGER NOT NULL CHECK (quantity > 0),
  unit_price          NUMERIC(10, 2) NOT NULL,
  total_amount        NUMERIC(12, 2) NOT NULL,
  scene               TEXT NOT NULL,
  customer_name       TEXT NOT NULL,
  customer_phone_last4 TEXT NOT NULL CHECK (char_length(customer_phone_last4) = 4),
  customer_stage      TEXT NOT NULL,
  order_no            TEXT,
  delivery_date       DATE,
  reason              TEXT NOT NULL,
  status              request_status NOT NULL DEFAULT 'pending_approval',
  approved_by         UUID REFERENCES profiles(id),
  approved_at         TIMESTAMPTZ,
  rejected_reason     TEXT,
  issued_by           UUID REFERENCES profiles(id),
  issued_at           TIMESTAMPTZ,
  completed_at        TIMESTAMPTZ,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TRIGGER set_gift_requests_updated_at
  BEFORE UPDATE ON gift_requests
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Stock Movements (audit log)
CREATE TABLE IF NOT EXISTS stock_movements (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  gift_id            UUID NOT NULL REFERENCES gifts(id) ON DELETE RESTRICT,
  movement_type      movement_type NOT NULL,
  quantity           INTEGER NOT NULL,
  before_stock       INTEGER NOT NULL,
  after_stock        INTEGER NOT NULL,
  related_request_id UUID REFERENCES gift_requests(id) ON DELETE SET NULL,
  operator_id        UUID NOT NULL REFERENCES profiles(id),
  reason             TEXT,
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ── Indexes ───────────────────────────────────────────────

CREATE INDEX IF NOT EXISTS idx_gift_inbounds_gift_id   ON gift_inbounds(gift_id);
CREATE INDEX IF NOT EXISTS idx_gift_requests_applicant ON gift_requests(applicant_id);
CREATE INDEX IF NOT EXISTS idx_gift_requests_status    ON gift_requests(status);
CREATE INDEX IF NOT EXISTS idx_gift_requests_no        ON gift_requests(request_no);
CREATE INDEX IF NOT EXISTS idx_stock_movements_gift_id ON stock_movements(gift_id);

-- ── Row-Level Security ────────────────────────────────────

ALTER TABLE profiles        ENABLE ROW LEVEL SECURITY;
ALTER TABLE gifts           ENABLE ROW LEVEL SECURITY;
ALTER TABLE gift_inbounds   ENABLE ROW LEVEL SECURITY;
ALTER TABLE gift_requests   ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_movements ENABLE ROW LEVEL SECURITY;

-- Helper: current user role
CREATE OR REPLACE FUNCTION current_user_role()
RETURNS user_role AS $$
  SELECT role FROM profiles WHERE id = auth.uid();
$$ LANGUAGE sql STABLE SECURITY DEFINER;

-- Profiles: users can read all, but only update their own
CREATE POLICY "profiles_select_all"
  ON profiles FOR SELECT USING (true);
CREATE POLICY "profiles_insert_own"
  ON profiles FOR INSERT WITH CHECK (id = auth.uid());
CREATE POLICY "profiles_update_own"
  ON profiles FOR UPDATE USING (id = auth.uid());

-- Gifts: marketing_manager full access; sales_consultant read-only
CREATE POLICY "gifts_select_all"
  ON gifts FOR SELECT USING (true);
CREATE POLICY "gifts_insert_manager"
  ON gifts FOR INSERT
  WITH CHECK (current_user_role() = 'marketing_manager');
CREATE POLICY "gifts_update_manager"
  ON gifts FOR UPDATE
  USING (current_user_role() = 'marketing_manager');
CREATE POLICY "gifts_delete_manager"
  ON gifts FOR DELETE
  USING (current_user_role() = 'marketing_manager');

-- Gift Inbounds: marketing_manager full access; sales_consultant read-only
CREATE POLICY "inbounds_select_all"
  ON gift_inbounds FOR SELECT USING (true);
CREATE POLICY "inbounds_insert_manager"
  ON gift_inbounds FOR INSERT
  WITH CHECK (current_user_role() = 'marketing_manager');
CREATE POLICY "inbounds_update_manager"
  ON gift_inbounds FOR UPDATE
  USING (current_user_role() = 'marketing_manager');
CREATE POLICY "inbounds_delete_manager"
  ON gift_inbounds FOR DELETE
  USING (current_user_role() = 'marketing_manager');

-- Gift Requests:
--   sales_consultant can only see/insert their own
--   marketing_manager can see/update all
CREATE POLICY "requests_select_own"
  ON gift_requests FOR SELECT
  USING (
    (current_user_role() = 'marketing_manager') OR
    (applicant_id = auth.uid())
  );
CREATE POLICY "requests_insert_own"
  ON gift_requests FOR INSERT
  WITH CHECK (
    -- anyone can insert, but only their own
    applicant_id = auth.uid()
  );
CREATE POLICY "requests_update_manager"
  ON gift_requests FOR UPDATE
  USING (current_user_role() = 'marketing_manager');
CREATE POLICY "requests_delete_manager"
  ON gift_requests FOR DELETE
  USING (current_user_role() = 'marketing_manager');

-- Stock Movements: marketing_manager full access; sales_consultant read-only
CREATE POLICY "movements_select_all"
  ON stock_movements FOR SELECT USING (true);
CREATE POLICY "movements_insert_manager"
  ON stock_movements FOR INSERT
  WITH CHECK (current_user_role() = 'marketing_manager');
CREATE POLICY "movements_update_manager"
  ON stock_movements FOR UPDATE
  USING (current_user_role() = 'marketing_manager');
CREATE POLICY "movements_delete_manager"
  ON stock_movements FOR DELETE
  USING (current_user_role() = 'marketing_manager');

-- ── Seed Data ──────────────────────────────────────────────

-- 8 Default Gifts
INSERT INTO gifts (name, category, unit, unit_price, current_stock, warning_stock, status) VALUES
  ('进店礼',   'visit_gift',      '个', 15.00, 100, 20, 'active'),
  ('试驾礼',   'test_drive_gift', '个', 30.00, 80,  15, 'active'),
  ('订车礼',   'order_gift',      '个', 88.00, 50,  10, 'active'),
  ('交车礼',   'delivery_gift',   '个', 120.00, 40, 10, 'active'),
  ('活动礼盒', 'event_gift',      '盒', 65.00, 60,  10, 'active'),
  ('品牌帆布袋','event_gift',     '个', 25.00, 200, 30, 'active'),
  ('定制雨伞', 'other',           '把', 35.00, 150, 20, 'active'),
  ('保温杯',   'other',           '个', 45.00, 120, 20, 'active')
ON CONFLICT DO NOTHING;

-- ── Seed Accounts ─────────────────────────────────────────
-- These insert sample auth users + profiles.
-- In production, users register via Supabase Auth UI.
-- The passwords here are placeholders; actual auth is handled
-- by Supabase Auth, not raw SQL.  Use the Supabase dashboard
-- or API to create real users.

-- NOTE: Raw SQL cannot create auth.users entries directly.
-- Use the Supabase Dashboard or Management API to create:
--
--  1. marketing@4s.com  (password: Test1234!)  role: marketing_manager
--  2. sales@4s.com      (password: Test1234!)  role: sales_consultant
--
-- Then insert corresponding profile rows:
-- INSERT INTO profiles (id, name, phone, email, role)
-- VALUES ('<auth-user-id>', '市场经理', '13800000001', 'marketing@4s.com', 'marketing_manager');
--
-- INSERT INTO profiles (id, name, phone, email, role)
-- VALUES ('<auth-user-id>', '销售顾问', '13800000002', 'sales@4s.com', 'sales_consultant');
