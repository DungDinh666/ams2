/*
# AMS: suppliers, purchase orders, stock-in, handovers

1. New Tables
- `suppliers` — nhà cung cấp
  - `id` (uuid, primary key), `name` (text, not null), `phone`, `address`, `tax_code`, `note`, `created_at`
- `purchase_orders` — đơn mua hàng
  - `id`, `supplier_id` (uuid, references suppliers), `order_date` (date), `status` (text: draft/ordered/received), `note`, `created_at`
- `purchase_order_items` — chi tiết đơn mua hàng
  - `id`, `po_id` (uuid, references purchase_orders, cascade), `category_id` (uuid, references categories), `quantity` (numeric), `unit_price` (numeric)
- `stock_in` — phiếu nhập kho
  - `id`, `category_id` (references categories, cascade), `quantity`, `in_date` (date), `supplier_id` (nullable, references suppliers), `po_id` (nullable, references purchase_orders), `unit_price`, `note`, `created_at`
- `handovers` — bàn giao tài sản giữa các khu vực / bộ phận
  - `id`, `asset_id` (nullable, references assets), `category_id` (nullable, references categories), `quantity`, `from_zone_id`, `to_zone_id` (references zones), `receiver_id` (references persons), `handover_date` (date), `note`, `created_at`

2. Security
- RLS enabled on all new tables, grants to anon+authenticated, 4 policies each (single-tenant app, no sign-in).
*/

CREATE TABLE IF NOT EXISTS suppliers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  phone text,
  address text,
  tax_code text,
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS purchase_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  supplier_id uuid REFERENCES suppliers(id) ON DELETE SET NULL,
  order_date date NOT NULL DEFAULT CURRENT_DATE,
  status text NOT NULL DEFAULT 'draft',
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS purchase_order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  po_id uuid NOT NULL REFERENCES purchase_orders(id) ON DELETE CASCADE,
  category_id uuid NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  quantity numeric NOT NULL,
  unit_price numeric
);

CREATE TABLE IF NOT EXISTS stock_in (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id uuid NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  quantity numeric NOT NULL,
  in_date date NOT NULL DEFAULT CURRENT_DATE,
  supplier_id uuid REFERENCES suppliers(id) ON DELETE SET NULL,
  po_id uuid REFERENCES purchase_orders(id) ON DELETE SET NULL,
  unit_price numeric,
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS handovers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  asset_id uuid REFERENCES assets(id) ON DELETE SET NULL,
  category_id uuid REFERENCES categories(id) ON DELETE SET NULL,
  quantity numeric,
  from_zone_id uuid REFERENCES zones(id) ON DELETE SET NULL,
  to_zone_id uuid REFERENCES zones(id) ON DELETE SET NULL,
  receiver_id uuid REFERENCES persons(id) ON DELETE SET NULL,
  handover_date date NOT NULL DEFAULT CURRENT_DATE,
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_po_items_po ON purchase_order_items(po_id);
CREATE INDEX IF NOT EXISTS idx_stock_in_category ON stock_in(category_id);
CREATE INDEX IF NOT EXISTS idx_handovers_asset ON handovers(asset_id);

ALTER TABLE suppliers ENABLE ROW LEVEL SECURITY;
ALTER TABLE purchase_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE purchase_order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_in ENABLE ROW LEVEL SECURITY;
ALTER TABLE handovers ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON suppliers TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON purchase_orders TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON purchase_order_items TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON stock_in TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON handovers TO anon, authenticated;

DROP POLICY IF EXISTS "anon_select_suppliers" ON suppliers;
CREATE POLICY "anon_select_suppliers" ON suppliers FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_suppliers" ON suppliers;
CREATE POLICY "anon_insert_suppliers" ON suppliers FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_suppliers" ON suppliers;
CREATE POLICY "anon_update_suppliers" ON suppliers FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_suppliers" ON suppliers;
CREATE POLICY "anon_delete_suppliers" ON suppliers FOR DELETE TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_select_pos" ON purchase_orders;
CREATE POLICY "anon_select_pos" ON purchase_orders FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_pos" ON purchase_orders;
CREATE POLICY "anon_insert_pos" ON purchase_orders FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_pos" ON purchase_orders;
CREATE POLICY "anon_update_pos" ON purchase_orders FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_pos" ON purchase_orders;
CREATE POLICY "anon_delete_pos" ON purchase_orders FOR DELETE TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_select_po_items" ON purchase_order_items;
CREATE POLICY "anon_select_po_items" ON purchase_order_items FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_po_items" ON purchase_order_items;
CREATE POLICY "anon_insert_po_items" ON purchase_order_items FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_po_items" ON purchase_order_items;
CREATE POLICY "anon_update_po_items" ON purchase_order_items FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_po_items" ON purchase_order_items;
CREATE POLICY "anon_delete_po_items" ON purchase_order_items FOR DELETE TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_select_stock_in" ON stock_in;
CREATE POLICY "anon_select_stock_in" ON stock_in FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_stock_in" ON stock_in;
CREATE POLICY "anon_insert_stock_in" ON stock_in FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_stock_in" ON stock_in;
CREATE POLICY "anon_update_stock_in" ON stock_in FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_stock_in" ON stock_in;
CREATE POLICY "anon_delete_stock_in" ON stock_in FOR DELETE TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_select_handovers" ON handovers;
CREATE POLICY "anon_select_handovers" ON handovers FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_handovers" ON handovers;
CREATE POLICY "anon_insert_handovers" ON handovers FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_handovers" ON handovers;
CREATE POLICY "anon_update_handovers" ON handovers FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_handovers" ON handovers;
CREATE POLICY "anon_delete_handovers" ON handovers FOR DELETE TO anon, authenticated USING (true);
