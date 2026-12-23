/*
# Admin function: create warehouse staff account (create_staff_user)

1. Functions
- `create_staff_user(p_email, p_password, p_full_name, p_role, p_department, p_position, p_employee_code, p_auth_type)`
  - SECURITY DEFINER; chỉ admin gọi được (kiểm tra is_admin()).
  - Tạo user trong auth.users với email/mật khẩu, email_confirmed_at = now().
  - Tạo bản ghi auth.identities (bắt buộc để đăng nhập bằng mật khẩu hoạt động đúng).
  - Tạo hồ sơ public.profiles với quyền 'admin' hoặc 'viewer', loại tài khoản local/domain.
  - Nếu là nhân viên kho (có mã NV), thêm vào bảng persons để chọn khi lập phiếu.
  - Trả về id user mới.

2. Security
- REVOKE EXECUTE từ PUBLIC/anon; GRANT cho authenticated.
- Kiểm tra is_admin() bên trong hàm — không thể gọi lậu.
- email và role được kiểm tra hợp lệ bên trong hàm.
*/

CREATE OR REPLACE FUNCTION create_staff_user(
  p_email text,
  p_password text,
  p_full_name text,
  p_role text DEFAULT 'viewer',
  p_department text DEFAULT NULL,
  p_position text DEFAULT NULL,
  p_employee_code text DEFAULT NULL,
  p_auth_type text DEFAULT 'local'
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_user_id uuid;
BEGIN
  IF NOT is_admin() THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;

  IF p_email IS NULL OR p_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' THEN
    RAISE EXCEPTION 'Email không hợp lệ';
  END IF;
  IF p_password IS NULL OR length(p_password) < 6 THEN
    RAISE EXCEPTION 'Mật khẩu phải có ít nhất 6 ký tự';
  END IF;
  IF p_full_name IS NULL OR length(trim(p_full_name)) = 0 THEN
    RAISE EXCEPTION 'Vui lòng nhập họ tên';
  END IF;
  IF p_role NOT IN ('admin', 'viewer') THEN
    RAISE EXCEPTION 'Quyền không hợp lệ';
  END IF;
  IF p_auth_type NOT IN ('local', 'domain') THEN
    RAISE EXCEPTION 'Loại tài khoản không hợp lệ';
  END IF;

  INSERT INTO auth.users (
    instance_id, id, aud, role, email, encrypted_password,
    email_confirmed_at, created_at, updated_at,
    raw_app_meta_data, raw_user_meta_data
  ) VALUES (
    '00000000-0000-0000-0000-000000000000',
    gen_random_uuid(),
    'authenticated',
    'authenticated',
    lower(trim(p_email)),
    crypt(p_password, gen_salt('bf')),
    now(), now(), now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    jsonb_build_object('full_name', trim(p_full_name))
  )
  RETURNING id INTO v_user_id;

  INSERT INTO auth.identities (user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at)
  VALUES (v_user_id, v_user_id::text, 'email',
          jsonb_build_object('sub', v_user_id, 'email', lower(trim(p_email)), 'email_verified', true),
          now(), now(), now());

  -- handle_new_user trigger creates a default profile; update it
  UPDATE public.profiles
  SET role = p_role,
      full_name = trim(p_full_name),
      auth_type = p_auth_type
  WHERE id = v_user_id;

  -- add to staff directory if an employee code is provided
  IF p_employee_code IS NOT NULL AND length(trim(p_employee_code)) > 0 THEN
    INSERT INTO persons (full_name, role, department, phone, employee_code, position)
    VALUES (trim(p_full_name), 'receiver', p_department, NULL, trim(p_employee_code), p_position);
  END IF;

  RETURN v_user_id;
END;
$$;

REVOKE EXECUTE ON FUNCTION create_staff_user FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION create_staff_user TO authenticated;
