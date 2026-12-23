/*
# Kho (Warehouse) management tables

1. New Tables
- `zones` — khu vực công ty (vd: Văn phòng A, Xưởng sản xuất...)
  - `id` (uuid, primary key)
  - `name` (text, not null) — tên khu vực
  - `location` (text) — vị trí chi tiết
  - `note` (text) — ghi chú
  - `created_at` (timestamp)

- `persons` — người liên quan đến cấp phát / trả đồ (người cấp phát, người nhận...)
  - `id` (uuid, primary key)
  - `full_name` (text, not null) — họ tên
  - `role` (text, not null, one of: issuer / receiver / both) — vai trò: người cấp phát / người nhận
  - `department` (text) — phòng ban
  - `phone` (text) — điện thoại
  - `created_at` (timestamp)

- `categories` — danh mục hàng hóa vật tư (đồ bảo hộ, văn phòng phẩm...)
  - `id` (uuid, primary key)
  - `name` (text, not null) — tên vật tư
  - `code` (text) — mã vật tư
  - `unit` (text, default 'Cái') — đơn vị tính
  - `stock` (numeric, default 0) — số lượng tồn kho
  - `min_stock` (numeric, default 0) — mức tồn tối thiểu để cảnh báo
  - `is_protective_equipment` (boolean, default false) — là đồ bảo hộ cấp phát hành chính
  - `created_at` (timestamp)

- `assets` — tài sản công ty theo từng khu vực
  - `id` (uuid, primary key)
  - `name` (text, not null) — tên tài sản
  - `code` (text) — mã tài sản
  - `zone_id` (uuid, references `zones`) — khu vực đặt tài sản
  - `status` (text, not null, one of: in_use / in_stock / broken / disposed) — trạng thái
  - `purchase_date` (date) — ngày mua
  - `value` (numeric) — giá trị
  - `note` (text) — ghi chú
  - `created_at` (timestamp)

- `transactions` — lịch sử cấp phát / trả đồ
  - `id` (uuid, primary key)
  - `type` (text, not null, one of: issue / return) — cấp phát / trả lại
  - `category_id` (uuid, references `categories`, not null) — vật tư
  - `person_id` (uuid, references `persons`, not null) — người nhận
  - `issuer_id` (uuid, references `persons`) — người cấp phát
  - `quantity` (numeric, not null) — số lượng
  - `transaction_date` (date, not null, default today) — ngày phát sinh
  - `reason` (text) — lý do
  - `note` (text) — ghi chú
  - `created_at` (timestamp)

2. Security
- Enable RLS on all tables.
- Grant SELECT/INSERT/UPDATE/DELETE to `anon` + `authenticated` — single-tenant app, no sign-in, data intentionally shared.
- 4 separate policies per table, all `TO anon, authenticated`.
*/

CREATE TABLE IF NOT EXISTS zones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  location text,
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS persons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name text NOT NULL,
  role text NOT NULL DEFAULT 'both',
  department text,
  phone text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  code text,
  unit text NOT NULL DEFAULT 'Cái',
  stock numeric NOT NULL DEFAULT 0,
  min_stock numeric NOT NULL DEFAULT 0,
  is_protective_equipment boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS assets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  code text,
  zone_id uuid REFERENCES zones(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'in_use',
  purchase_date date,
  value numeric,
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  type text NOT NULL,
  category_id uuid NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  person_id uuid NOT NULL REFERENCES persons(id) ON DELETE CASCADE,
  issuer_id uuid REFERENCES persons(id) ON DELETE SET NULL,
  quantity numeric NOT NULL,
  transaction_date date NOT NULL DEFAULT CURRENT_DATE,
  reason text,
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_assets_zone ON assets(zone_id);
CREATE INDEX IF NOT EXISTS idx_transactions_category ON transactions(category_id);
CREATE INDEX IF NOT EXISTS idx_transactions_person ON transactions(person_id);

ALTER TABLE zones ENABLE ROW LEVEL SECURITY;
ALTER TABLE persons ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON zones TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON persons TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON categories TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON assets TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON transactions TO anon, authenticated;

DROP POLICY IF EXISTS "anon_select_zones" ON zones;
CREATE POLICY "anon_select_zones" ON zones FOR SELECT
TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_zones" ON zones;
CREATE POLICY "anon_insert_zones" ON zones FOR INSERT
TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_zones" ON zones;
CREATE POLICY "anon_update_zones" ON zones FOR UPDATE
TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_zones" ON zones;
CREATE POLICY "anon_delete_zones" ON zones FOR DELETE
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_select_persons" ON persons;
CREATE POLICY "anon_select_persons" ON persons FOR SELECT
TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_persons" ON persons;
CREATE POLICY "anon_insert_persons" ON persons FOR INSERT
TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_persons" ON persons;
CREATE POLICY "anon_update_persons" ON persons FOR UPDATE
TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_persons" ON persons;
CREATE POLICY "anon_delete_persons" ON persons FOR DELETE
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_select_categories" ON categories;
CREATE POLICY "anon_select_categories" ON categories FOR SELECT
TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_categories" ON categories;
CREATE POLICY "anon_insert_categories" ON categories FOR INSERT
TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_categories" ON categories;
CREATE POLICY "anon_update_categories" ON categories FOR UPDATE
TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_categories" ON categories;
CREATE POLICY "anon_delete_categories" ON categories FOR DELETE
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_select_assets" ON assets;
CREATE POLICY "anon_select_assets" ON assets FOR SELECT
TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_assets" ON assets;
CREATE POLICY "anon_insert_assets" ON assets FOR INSERT
TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_assets" ON assets;
CREATE POLICY "anon_update_assets" ON assets FOR UPDATE
TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_assets" ON assets;
CREATE POLICY "anon_delete_assets" ON assets FOR DELETE
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_select_transactions" ON transactions;
CREATE POLICY "anon_select_transactions" ON transactions FOR SELECT
TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_transactions" ON transactions;
CREATE POLICY "anon_insert_transactions" ON transactions FOR INSERT
TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_transactions" ON transactions;
CREATE POLICY "anon_update_transactions" ON transactions FOR UPDATE
TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_transactions" ON transactions;
CREATE POLICY "anon_delete_transactions" ON transactions FOR DELETE
TO anon, authenticated USING (true);
