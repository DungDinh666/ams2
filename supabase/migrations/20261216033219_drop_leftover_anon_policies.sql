/*
# Drop leftover anon policies

1. Plain-English summary
- Dọn các policy "anon_*" còn sót trên purchase_orders, purchase_order_items, issue_voucher_items.
- Các policy này cho phép người CHƯA đăng nhập ghi/sửa/xóa dữ liệu — không phù hợp vì app bắt buộc đăng nhập.
- SELECT mở cho authenticated đã có policy riêng (auth_select_*), nên xóa anon_select không ảnh hưởng.

2. Security changes
- DROP POLICY anon_select/insert/update/delete trên 3 bảng nêu trên.
*/

DROP POLICY IF EXISTS "anon_select_pos" ON purchase_orders;
DROP POLICY IF EXISTS "anon_insert_pos" ON purchase_orders;
DROP POLICY IF EXISTS "anon_update_pos" ON purchase_orders;
DROP POLICY IF EXISTS "anon_delete_pos" ON purchase_orders;

DROP POLICY IF EXISTS "anon_select_po_items" ON purchase_order_items;
DROP POLICY IF EXISTS "anon_insert_po_items" ON purchase_order_items;
DROP POLICY IF EXISTS "anon_update_po_items" ON purchase_order_items;
DROP POLICY IF EXISTS "anon_delete_po_items" ON purchase_order_items;

DROP POLICY IF EXISTS "anon_select_iv_items" ON issue_voucher_items;
DROP POLICY IF EXISTS "anon_insert_iv_items" ON issue_voucher_items;
DROP POLICY IF EXISTS "anon_update_iv_items" ON issue_voucher_items;
DROP POLICY IF EXISTS "anon_delete_iv_items" ON issue_voucher_items;
