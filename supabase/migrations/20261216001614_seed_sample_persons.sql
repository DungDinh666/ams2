/*
# Seed sample employees (nhân viên & phòng ban mẫu)

1. Purpose
- Thêm danh sách nhân viên và phòng ban mẫu vào bảng `persons` để người dùng dễ chọn người nhận khi lập phiếu xuất kho.
- Chỉ chèn nếu tên chưa tồn tại (an toàn khi chạy lại).

2. Data
- Vai trò: cả người cấp phát (thủ kho) và người nhận (nhân viên các phòng ban).

3. Security
- Không thay đổi RLS hay grants.
*/

INSERT INTO persons (full_name, role, department, phone)
SELECT v.full_name, v.role::text, v.department, v.phone
FROM (VALUES
  ('Phạm Minh Tú', 'issuer', 'Phòng Hành chính - Quản trị', '0901234001'),
  ('Nguyễn Thị Hương', 'receiver', 'Phòng Kinh doanh', '0901234002'),
  ('Trần Văn Long', 'receiver', 'Phòng Kỹ thuật', '0901234003'),
  ('Lê Thị Ngọc Mai', 'receiver', 'Phòng Kế toán', '0901234004'),
  ('Hoàng Văn Đức', 'receiver', 'Phòng Kỹ thuật', '0901234005'),
  ('Vũ Thị Lan Anh', 'receiver', 'Phòng Nhân sự', '0901234006'),
  ('Đặng Quốc Bảo', 'receiver', 'Xưởng Sản xuất', '0901234007'),
  ('Bùi Thị Thu Hà', 'receiver', 'Phòng Marketing', '0901234008'),
  ('Nguyễn Văn Hùng', 'receiver', 'Xưởng Sản xuất', '0901234009'),
  ('Trịnh Thị Thuỳ Linh', 'receiver', 'Phòng Kinh doanh', '0901234010')
) AS v(full_name, role, department, phone)
WHERE NOT EXISTS (SELECT 1 FROM persons WHERE persons.full_name = v.full_name);
