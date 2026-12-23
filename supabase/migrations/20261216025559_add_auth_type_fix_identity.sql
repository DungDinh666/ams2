/*
# Account types: local vs domain + fix admin identity

1. Modified Tables
- `profiles`: thêm cột `auth_type` (text, not null, default 'local') — 'local' là tài khoản nội bộ trong app, 'domain' là tài khoản qua domain của công ty (sẽ khai báo sau).

2. Data fixes
- Tạo bản ghi định danh (auth.identities) cho tài khoản admin@congty.vn — thiếu bản ghi này khiến đăng nhập báo "Invalid login credentials". Cột email là cột sinh tự động nên bỏ khỏi danh sách chèn.

3. Security
- Không thay đổi RLS hay grants.
*/

ALTER TABLE profiles ADD COLUMN IF NOT EXISTS auth_type text NOT NULL DEFAULT 'local';

DO $$
DECLARE
  v_user_id uuid;
BEGIN
  SELECT id INTO v_user_id FROM auth.users WHERE email = 'admin@congty.vn' LIMIT 1;
  IF v_user_id IS NOT NULL THEN
    INSERT INTO auth.identities (user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at)
    SELECT v_user_id, v_user_id::text, 'email',
           jsonb_build_object('sub', v_user_id, 'email', 'admin@congty.vn'),
           now(), now(), now()
    WHERE NOT EXISTS (
      SELECT 1 FROM auth.identities WHERE user_id = v_user_id AND provider = 'email'
    );
  END IF;
END $$;
