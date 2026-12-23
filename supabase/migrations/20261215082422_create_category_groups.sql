/*
# Add category groups for items (nhóm vật tư)

1. New Tables
- `category_groups` — nhóm vật tư để chia nhỏ danh mục (VD: Đồ bảo hộ lao động, Văn phòng phẩm...)
  - `id` (uuid, primary key)
  - `name` (text, not null) — tên nhóm
  - `note` (text) — ghi chú
  - `created_at` (timestamp)

2. Modified Tables
- `categories`: thêm cột `group_id` (uuid, references `category_groups`, nullable) — nhóm của vật tư.

3. Seed Data
- Tạo sẵn vài nhóm phổ biến nếu chưa có: Đồ bảo hộ lao động, Văn phòng phẩm, Vật tư điện nước, Vệ sinh -청- dọn dẹp.

4. Security
- Enable RLS on `category_groups`.
- Grant SELECT/INSERT/UPDATE/DELETE to `anon` + `authenticated` (single-tenant, no sign-in).
- 4 separate policies per table, all `TO anon, authenticated`.
*/

CREATE TABLE IF NOT EXISTS category_groups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE categories ADD COLUMN IF NOT EXISTS group_id uuid REFERENCES category_groups(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_categories_group ON categories(group_id);

INSERT INTO category_groups (name)
SELECT g.name FROM (VALUES
  ('Đồ bảo hộ lao động'),
  ('Văn phòng phẩm'),
  ('Vật tư điện nước'),
  ('Vệ sinh - dọn dẹp')
) AS g(name)
WHERE NOT EXISTS (SELECT 1 FROM category_groups WHERE name = g.name);

ALTER TABLE category_groups ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON category_groups TO anon, authenticated;

DROP POLICY IF EXISTS "anon_select_category_groups" ON category_groups;
CREATE POLICY "anon_select_category_groups" ON category_groups FOR SELECT
TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_category_groups" ON category_groups;
CREATE POLICY "anon_insert_category_groups" ON category_groups FOR INSERT
TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_category_groups" ON category_groups;
CREATE POLICY "anon_update_category_groups" ON category_groups FOR UPDATE
TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_category_groups" ON category_groups;
CREATE POLICY "anon_delete_category_groups" ON category_groups FOR DELETE
TO anon, authenticated USING (true);
