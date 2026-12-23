/*
# Two-tier roles: users can edit warehouse data; admins manage accounts

1. Plain-English summary
- Mô hình quyền mới gồm 2 cấp:
  - 'admin' (Quản trị viên): quản lý tài khoản (tạo người dùng, sửa email/mật khẩu/tên, cấp quyền) + toàn quyền dữ liệu.
  - 'user' (Người dùng): được thêm/sửa/xóa DỮ LIỆU kho (vật tư, nhân viên, nhà cung cấp, mua hàng, nhập kho, cấp phát, bàn giao, thu hồi, tồn kho) nhưng KHÔNG quản lý tài khoản.
- Role cũ 'viewer' được chuyển thành 'user'.
- Bỏ hàm create_staff_user (dùng hàm crypt/gen_salt không có sẵn) — việc tạo/sửa tài khoản chuyển sang Edge Function manage-users dùng admin API của Supabase.

2. Security changes
- Trên mọi bảng nghiệp vụ: đổi policy INSERT/UPDATE/DELETE từ `is_admin()` sang USING/WITH CHECK (true) TO authenticated — người dùng đã đăng nhập được ghi dữ liệu.
- Dọn policy "anon_*" sót lại trên issue_voucher_items, purchase_orders, purchase_order_items (cho phép anon ghi — không còn phù hợp vì app bắt buộc đăng nhập).
- profiles: chỉ admin đọc được danh sách; người dùng chỉ đọc đúng profile của mình (giữ nguyên), không cho client sửa role/email.
- is_admin(): vẫn dùng cho kiểm tra quản lý tài khoản; mở rộng nhận cả 'admin'.
- set_user_role: chỉ chấp nhận role mới ('admin'|'user').

3. Notes
- Không tạo/xóa bảng hay cột nào — chỉ đổi policy và hàm.
- Idempotent: DROP POLICY IF EXISTS rồi CREATE lại.
*/

DO $$
DECLARE
  t text;
  business_tables text[] := ARRAY[
    'zones','persons','categories','category_groups','assets','transactions',
    'suppliers','purchase_orders','purchase_order_items','stock_in',
    'handovers','issue_vouchers','issue_voucher_items'
  ];
BEGIN
  -- 1) Mở quyền ghi dữ liệu cho mọi người dùng đã đăng nhập
  FOREACH t IN ARRAY business_tables LOOP
    EXECUTE format('DROP POLICY IF EXISTS "anon_insert_%s" ON %I', t, t);
    EXECUTE format('DROP POLICY IF EXISTS "anon_update_%s" ON %I', t, t);
    EXECUTE format('DROP POLICY IF EXISTS "anon_delete_%s" ON %I', t, t);
    EXECUTE format('DROP POLICY IF EXISTS "admin_insert_%s" ON %I', t, t);
    EXECUTE format('DROP POLICY IF EXISTS "admin_update_%s" ON %I', t, t);
    EXECUTE format('DROP POLICY IF EXISTS "admin_delete_%s" ON %I', t, t);

    EXECUTE format('CREATE POLICY "auth_insert_%s" ON %I FOR INSERT TO authenticated WITH CHECK (true)', t, t);
    EXECUTE format('CREATE POLICY "auth_update_%s" ON %I FOR UPDATE TO authenticated USING (true) WITH CHECK (true)', t, t);
    EXECUTE format('CREATE POLICY "auth_delete_%s" ON %I FOR DELETE TO authenticated USING (true)', t, t);
  END LOOP;

  -- 2) Chuyển role 'viewer' cũ sang 'user'
  UPDATE public.profiles SET role = 'user' WHERE role = 'viewer';
END $$;

-- 3) is_admin giữ nguyên ngữ nghĩa (role = 'admin')
CREATE OR REPLACE FUNCTION is_admin()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin');
$$;

-- 4) set_user_role: chỉ admin, chỉ chấp nhận 'admin' | 'user'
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
  IF p_role NOT IN ('admin', 'user') THEN
    RAISE EXCEPTION 'Invalid role';
  END IF;
  UPDATE profiles SET role = p_role WHERE id = p_user_id;
END;
$$;

REVOKE EXECUTE ON FUNCTION set_user_role FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION set_user_role TO authenticated;

-- 5) Bỏ hàm tạo user lỗi (chuyển sang edge function)
DROP FUNCTION IF EXISTS create_staff_user(text, text, text, text, text, text, text, text);
