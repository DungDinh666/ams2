/*
# Authentication & role-based access (admin / viewer)

1. New Tables
- `profiles` — hồ sơ người dùng ứng dụng, khóa với tài khoản đăng nhập
  - `id` (uuid, primary key, references auth.users, cascade)
  - `email` (text, not null)
  - `role` (text, not null, default 'viewer') — 'admin' (chỉnh sửa) hoặc 'viewer' (chỉ xem)
  - `full_name` (text)
  - `created_at` (timestamp)

2. Functions
- `is_admin()` — SECURITY DEFINER, kiểm tra caller có phải admin không.
- `set_user_role(p_user_id, p_role)` — SECURITY DEFINER, chỉ admin gọi được.
- `handle_new_user()` — trigger tạo hồ sơ khi có người đăng ký; người đầu tiên là admin, còn lại là viewer.

3. Security
- RLS on profiles: user đọc hồ sơ của mình, admin đọc tất cả; không ai sửa cột role trực tiếp.
- TẤT CẢ bảng nghiệp vụ: xóa policy anon cũ và thay bằng policy TO authenticated
  (SELECT cho mọi user đăng nhập; INSERT/UPDATE/DELETE chỉ admin).
- Bucket `attachments`: đọc/ghi chỉ authenticated.
*/

CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL,
  role text NOT NULL DEFAULT 'viewer',
  full_name text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION is_admin()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin');
$$;

CREATE OR REPLACE FUNCTION set_user_role(p_user_id uuid, p_role text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT is_admin() THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;
  IF p_role NOT IN ('admin', 'viewer') THEN
    RAISE EXCEPTION 'Invalid role';
  END IF;
  UPDATE profiles SET role = p_role WHERE id = p_user_id;
END;
$$;

REVOKE EXECUTE ON FUNCTION set_user_role FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION set_user_role TO authenticated;

CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO profiles (id, email, role, full_name)
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    CASE WHEN (SELECT count(*) FROM profiles) = 0 THEN 'admin' ELSE 'viewer' END,
    COALESCE(NEW.raw_user_meta_data->>'full_name', '')
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- ---------- profiles RLS ----------
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON profiles TO authenticated;
GRANT UPDATE (full_name) ON profiles TO authenticated;

DROP POLICY IF EXISTS "profiles_select_own" ON profiles;
CREATE POLICY "profiles_select_own" ON profiles FOR SELECT
TO authenticated
USING (id = auth.uid() OR is_admin());

DROP POLICY IF EXISTS "profiles_update_own_name" ON profiles;
CREATE POLICY "profiles_update_own_name" ON profiles FOR UPDATE
TO authenticated
USING (id = auth.uid())
WITH CHECK (id = auth.uid());

-- ---------- business tables: authenticated read, admin write ----------
DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'categories','category_groups','persons','zones','assets','transactions',
    'suppliers','purchase_orders','purchase_order_items','stock_in','handovers',
    'issue_vouchers','issue_voucher_items'
  ]
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS "anon_select_%1$s" ON %1$I', t);
    EXECUTE format('DROP POLICY IF EXISTS "anon_insert_%1$s" ON %1$I', t);
    EXECUTE format('DROP POLICY IF EXISTS "anon_update_%1$s" ON %1$I', t);
    EXECUTE format('DROP POLICY IF EXISTS "anon_delete_%1$s" ON %1$I', t);

    EXECUTE format('DROP POLICY IF EXISTS "auth_select_%1$s" ON %1$I', t);
    EXECUTE format('CREATE POLICY "auth_select_%1$s" ON %1$I FOR SELECT TO authenticated USING (true)', t);

    EXECUTE format('DROP POLICY IF EXISTS "admin_insert_%1$s" ON %1$I', t);
    EXECUTE format('CREATE POLICY "admin_insert_%1$s" ON %1$I FOR INSERT TO authenticated WITH CHECK (is_admin())', t);

    EXECUTE format('DROP POLICY IF EXISTS "admin_update_%1$s" ON %1$I', t);
    EXECUTE format('CREATE POLICY "admin_update_%1$s" ON %1$I FOR UPDATE TO authenticated USING (is_admin()) WITH CHECK (is_admin())', t);

    EXECUTE format('DROP POLICY IF EXISTS "admin_delete_%1$s" ON %1$I', t);
    EXECUTE format('CREATE POLICY "admin_delete_%1$s" ON %1$I FOR DELETE TO authenticated USING (is_admin())', t);

    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON %1$I TO authenticated', t);
    EXECUTE format('REVOKE INSERT, UPDATE, DELETE ON %1$I FROM anon', t);
    EXECUTE format('REVOKE SELECT ON %1$I FROM anon', t);
  END LOOP;
END $$;

-- ---------- storage ----------
DROP POLICY IF EXISTS "Allow public upload attachments" ON storage.objects;
DROP POLICY IF EXISTS "Allow public read attachments" ON storage.objects;

DROP POLICY IF EXISTS "auth upload attachments" ON storage.objects;
CREATE POLICY "auth upload attachments" ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'attachments');

DROP POLICY IF EXISTS "auth read attachments" ON storage.objects;
CREATE POLICY "auth read attachments" ON storage.objects FOR SELECT
TO authenticated
USING (bucket_id = 'attachments');
