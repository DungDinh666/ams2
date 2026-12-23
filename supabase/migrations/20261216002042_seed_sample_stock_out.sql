/*
# Seed sample stock-out transactions (phiếu xuất kho mẫu)

1. Purpose
- Thêm vật tư mẫu (nếu chưa có) và một số phiếu xuất kho mẫu để trang Báo cáo và lịch sử cấp phát có dữ liệu xem ngay.

2. Data
- Vật tư mẫu: 4 món (có đánh dấu đồ bảo hộ). Chỉ chèn nếu tên chưa tồn tại.
- Phiếu xuất: cấp phát cho nhân viên mẫu trong 2 tháng gần nhất, mỗi phiếu ghi rõ lý do. Người cấp phát: Phạm Minh Tú (Phòng Hành chính).
- Tồn kho của từng vật tư đã được cộng tương ứng số lượng nhập mẫu để phiếu xuất hợp lệ (không âm).

3. Notes
- Mỗi phiếu chỉ chèn khi cặp (vật tư, người nhận, ngày) chưa tồn tại — an toàn khi chạy lại.
- Không thay đổi RLS/grants.
*/

INSERT INTO categories (name, code, unit, stock, min_stock, is_protective_equipment)
SELECT v.name, v.code, v.unit, v.stock, v.min_stock, v.is_protective
FROM (VALUES
  ('Mũ bảo hộ trắng', 'BHH-001', 'Cái', 30, 10, true),
  ('Giày bảo hộ lao động', 'BHH-002', 'Đôi', 20, 5, true),
  ('Găng tay cao su', 'BHH-003', 'Đôi', 50, 20, true),
  ('Giấy A4 Double A', 'VP-001', 'Ram', 15, 5, false)
) AS v(name, code, unit, stock, min_stock, is_protective)
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE categories.name = v.name);

-- Nhập kho mẫu để tồn kho đủ cấp phát
INSERT INTO stock_in (category_id, quantity, in_date, supplier_id, unit_price, note)
SELECT c.id, v.quantity, v.in_date, NULL, v.unit_price, 'Nhập kho ban đầu (dữ liệu mẫu)'
FROM (VALUES
  ('Mũ bảo hộ trắng', 30, CURRENT_DATE - INTERVAL '60 days', 85000),
  ('Giày bảo hộ lao động', 20, CURRENT_DATE - INTERVAL '60 days', 350000),
  ('Găng tay cao su', 50, CURRENT_DATE - INTERVAL '60 days', 25000),
  ('Giấy A4 Double A', 15, CURRENT_DATE - INTERVAL '60 days', 62000)
) AS v(name, quantity, in_date, unit_price)
JOIN categories c ON c.name = v.name
WHERE NOT EXISTS (
  SELECT 1 FROM stock_in s WHERE s.category_id = c.id AND s.note = 'Nhập kho ban đầu (dữ liệu mẫu)'
);

-- Phiếu xuất kho mẫu
INSERT INTO transactions (type, category_id, person_id, issuer_id, quantity, transaction_date, reason, note)
SELECT 'issue', c.id, p.id, i.id, v.quantity, v.tx_date, v.reason, 'Dữ liệu mẫu'
FROM (VALUES
  ('Mũ bảo hộ trắng', 'Nguyễn Văn Hùng', 2, CURRENT_DATE - INTERVAL '45 days', 'Cấp phát định kỳ cho xưởng sản xuất'),
  ('Giày bảo hộ lao động', 'Đặng Quốc Bảo', 1, CURRENT_DATE - INTERVAL '45 days', 'Cấp phát mới vào xưởng'),
  ('Găng tay cao su', 'Trần Văn Long', 3, CURRENT_DATE - INTERVAL '30 days', 'Cấp phát bảo hộ kỹ thuật'),
  ('Giấy A4 Double A', 'Nguyễn Thị Hương', 2, CURRENT_DATE - INTERVAL '20 days', 'Văn phòng phẩm kinh doanh'),
  ('Mũ bảo hộ trắng', 'Nguyễn Văn Hùng', 1, CURRENT_DATE - INTERVAL '15 days', 'Thay mũ hỏng'),
  ('Giấy A4 Double A', 'Lê Thị Ngọc Mai', 1, CURRENT_DATE - INTERVAL '7 days', 'Văn phòng phẩm kế toán'),
  ('Găng tay cao su', 'Hoàng Văn Đức', 2, CURRENT_DATE - INTERVAL '5 days', 'Cấp phát định kỳ quý'),
  ('Giày bảo hộ lao động', 'Nguyễn Văn Hùng', 1, CURRENT_DATE - INTERVAL '3 days', 'Đổi giày đã cũ')
) AS v(item_name, receiver_name, quantity, tx_date, reason)
JOIN categories c ON c.name = v.item_name
JOIN persons p ON p.full_name = v.receiver_name
CROSS JOIN LATERAL (SELECT id FROM persons WHERE full_name = 'Phạm Minh Tú' LIMIT 1) i
WHERE NOT EXISTS (
  SELECT 1 FROM transactions t
  WHERE t.category_id = c.id AND t.person_id = p.id AND t.transaction_date = v.tx_date::date
);
