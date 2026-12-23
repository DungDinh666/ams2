/*
# Issue vouchers (phiếu cấp phát) with full information

1. New Tables
- `issue_vouchers` — phiếu cấp phát vật tư
  - `id` (uuid, primary key)
  - `code` (text, not null, unique) — mã phiếu
  - `voucher_date` (date, not null) — ngày cấp phát
  - `person_id` (uuid, nullable, references persons) — nhân viên nhận (nếu đã có trong danh mục)
  - `employee_code` (text) — mã nhân viên
  - `full_name` (text, not null) — họ tên người nhận
  - `department` (text) — phòng ban
  - `position` (text) — chức vụ
  - `requested_by` (text) — người đề nghị
  - `approved_by` (text) — người phê duyệt
  - `warehouse_keeper` (text) — người xuất kho
  - `deliverer` (text) — người giao
  - `receiver_name` (text) — người nhận
  - `receiver_confirmed` (boolean, default false) — xác nhận đã nhận hàng
  - `delivery_status` (text, default 'pending') — tình trạng giao nhận: pending/delivering/delivered/received/cancelled
  - `note` (text) — ghi chú
  - `attachment_url` (text) — đường dẫn file biên bản đính kèm
  - `attachment_name` (text) — tên file đính kèm
  - `created_at` (timestamp)

- `issue_voucher_items` — danh sách vật tư trong phiếu
  - `id` (uuid, primary key)
  - `voucher_id` (uuid, references issue_vouchers, cascade delete)
  - `category_id` (uuid, references categories)
  - `quantity` (numeric, not null)
  - `unit` (text) — đơn vị tính (snapshot)

2. Storage
- Tạo bucket công khai `attachments` để lưu file biên bản đính kèm.
- Cho phép anon/authenticated upload và đọc file trong bucket này (app một người dùng nội bộ).

3. Security
- RLS enabled, grants + 4 policies per table for anon, authenticated (single-tenant app).
*/

CREATE TABLE IF NOT EXISTS issue_vouchers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  voucher_date date NOT NULL DEFAULT CURRENT_DATE,
  person_id uuid REFERENCES persons(id) ON DELETE SET NULL,
  employee_code text,
  full_name text NOT NULL,
  department text,
  position text,
  requested_by text,
  approved_by text,
  warehouse_keeper text,
  deliverer text,
  receiver_name text,
  receiver_confirmed boolean NOT NULL DEFAULT false,
  delivery_status text NOT NULL DEFAULT 'pending',
  note text,
  attachment_url text,
  attachment_name text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS issue_voucher_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  voucher_id uuid NOT NULL REFERENCES issue_vouchers(id) ON DELETE CASCADE,
  category_id uuid NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  quantity numeric NOT NULL,
  unit text
);

CREATE INDEX IF NOT EXISTS idx_iv_items_voucher ON issue_voucher_items(voucher_id);

ALTER TABLE issue_vouchers ENABLE ROW LEVEL SECURITY;
ALTER TABLE issue_voucher_items ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON issue_vouchers TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON issue_voucher_items TO anon, authenticated;

DROP POLICY IF EXISTS "anon_select_issue_vouchers" ON issue_vouchers;
CREATE POLICY "anon_select_issue_vouchers" ON issue_vouchers FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_issue_vouchers" ON issue_vouchers;
CREATE POLICY "anon_insert_issue_vouchers" ON issue_vouchers FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_issue_vouchers" ON issue_vouchers;
CREATE POLICY "anon_update_issue_vouchers" ON issue_vouchers FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_issue_vouchers" ON issue_vouchers;
CREATE POLICY "anon_delete_issue_vouchers" ON issue_vouchers FOR DELETE TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_select_iv_items" ON issue_voucher_items;
CREATE POLICY "anon_select_iv_items" ON issue_voucher_items FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_iv_items" ON issue_voucher_items;
CREATE POLICY "anon_insert_iv_items" ON issue_voucher_items FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_iv_items" ON issue_voucher_items;
CREATE POLICY "anon_update_iv_items" ON issue_voucher_items FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_iv_items" ON issue_voucher_items;
CREATE POLICY "anon_delete_iv_items" ON issue_voucher_items FOR DELETE TO anon, authenticated USING (true);

INSERT INTO storage.buckets (id, name, public)
VALUES ('attachments', 'attachments', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Allow public upload attachments" ON storage.objects;
CREATE POLICY "Allow public upload attachments" ON storage.objects FOR INSERT
TO anon, authenticated WITH CHECK (bucket_id = 'attachments');

DROP POLICY IF EXISTS "Allow public read attachments" ON storage.objects;
CREATE POLICY "Allow public read attachments" ON storage.objects FOR SELECT
TO anon, authenticated USING (bucket_id = 'attachments');
