/*
# Add employee_code and position to persons

1. Modified Tables
- `persons`: thêm cột
  - `employee_code` (text) — mã nhân viên
  - `position` (text) — chức vụ

2. Data
- Cập nhật mã nhân viên và chức vụ cho các nhân viên mẫu đã tạo (chỉ chèn khi cột đang trống).

3. Security
- Grants lại SELECT/UPDATE đầy đủ cột cho anon, authenticated (không đổi RLS policies).
*/

ALTER TABLE persons ADD COLUMN IF NOT EXISTS employee_code text;
ALTER TABLE persons ADD COLUMN IF NOT EXISTS position text;

UPDATE persons SET employee_code = v.employee_code, position = v.position
FROM (VALUES
  ('Phạm Minh Tú', 'NV-001', 'Thủ kho'),
  ('Nguyễn Thị Hương', 'NV-002', 'Nhân viên'),
  ('Trần Văn Long', 'NV-003', 'Kỹ sư'),
  ('Lê Thị Ngọc Mai', 'NV-004', 'Kế toán viên'),
  ('Hoàng Văn Đức', 'NV-005', 'Kỹ thuật viên'),
  ('Vũ Thị Lan Anh', 'NV-006', 'Nhân viên'),
  ('Đặng Quốc Bảo', 'NV-007', 'Công nhân'),
  ('Bùi Thị Thu Hà', 'NV-008', 'Nhân viên'),
  ('Nguyễn Văn Hùng', 'NV-009', 'Công nhân'),
  ('Trịnh Thị Thuỳ Linh', 'NV-010', 'Nhân viên')
) AS v(full_name, employee_code, position)
WHERE persons.full_name = v.full_name
  AND (persons.employee_code IS NULL OR persons.position IS NULL);

GRANT SELECT, INSERT, UPDATE, DELETE ON persons TO anon, authenticated;
