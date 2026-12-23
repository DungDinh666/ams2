# Project memory

## Product intent & audience

- Ứng dụng web quản lý kho hành chính "AMS – KHO HÀNH CHÍNH", chạy trên trình duyệt (Ubuntu desktop; không build native).
- Người dùng: quản lý kho/hành chính tại công ty Việt Nam; toàn bộ UI tiếng Việt.
- Menu chính gồm 10 mục: Danh mục vật tư, Nhân viên & phòng ban, Nhà cung cấp, Mua hàng, Nhập kho, Phiếu cấp phát, Bàn giao, Thu hồi / hoàn trả, Tồn kho, Báo cáo.
- Luồng nghiệp vụ: mua hàng → nhập kho (kho tự cộng) → phiếu cấp phát (tự trừ) → thu hồi/hoàn trả (tự cộng); bàn giao giữa hai khu vực.
- Trang "Xuất kho" cũ đã nâng cấp thành trang "Phiếu cấp phát" đầy đủ.
- Báo cáo theo tháng: thống kê nhập - cấp phát - thu hồi - tồn, xuất CSV mở được bằng Excel.
- Đổi mật khẩu cá nhân: mở từ biểu tượng chìa khóa trên thanh đầu trang, mọi tài khoản tự đổi được mật khẩu của mình (xác thực mật khẩu hiện tại trước khi đổi).

## Brand personality & voice

- Tiếng Việt nhất quán, thuật ngữ kho hành chính (cấp phát, thu hồi, phiếu, biên bản).
- Chuyên nghiệp, thực dụng — công cụ nội bộ doanh nghiệp.

## Visual design & UX direction

- Vite + React, JSX, Tailwind CSS, lucide-react; `@/` alias cho import.
- Sidebar điều hướng, tiêu đề "AMS – KHO HÀNH CHÍNH"; thanh đầu trang có biểu tượng đổi mật khẩu (chìa khóa) cạnh nút Đăng xuất.
- Form phiếu cấp phát chia nhiều phần: thông tin chung, nhân viên (chọn tự điền họ tên/phòng ban/mã NV/chức vụ), danh sách vật tư nhiều dòng, các vai trò ký, tình trạng, ghi chú/đính kèm.
- Danh sách phiếu có tìm nhanh theo mã phiếu/tên/phòng ban; badge tình trạng hiển thị trực tiếp.
- In phiếu khổ A4 dọc kiểu văn bản hành chính VN (quốc hiệu, mã phiếu, bảng vật tư, các bên ký) qua window print, không dùng thư viện PDF ngoài.
- Trang đăng nhập có 2 lựa chọn dạng tài khoản: nội bộ (email + mật khẩu, hoạt động) và domain (thông báo "sẽ kích hoạt sau", chưa có form).
- Modal đổi mật khẩu: mật khẩu hiện tại, mật khẩu mới có thước đo độ mạnh 5 vạch màu (đỏ→xanh lá) + nhãn Rất yếu→Rất mạnh và checklist điều kiện (8 ký tự, hoa/thường, số, ký tự đặc biệt, không cụm dễ đoán); xác nhận nhập lại báo ngay nếu lệch; nút đổi chỉ bật khi đạt "Khá" trở lên; đổi thành công có xác nhận xanh.

## Decisions, constraints & rationale

- Dữ liệu lưu trên Supabase; bảng phiếu cấp phát lưu: mã phiếu, ngày, thông tin nhân viên, danh sách vật tư (tên, số lượng, đơn vị), người đề nghị/phê duyệt/xuất kho/giao/nhận, xác nhận nhận hàng, tình trạng giao nhận, ghi chú, file biên bản đính kèm.
- Mã phiếu tự động theo dạng CP-0001/năm.
- Kiểm tra tồn kho khi cấp phát: không cho cấp vượt tồn.
- Tình trạng giao nhận: Chờ giao → Đang giao → Đã giao → Đã nhận hàng (hoặc Đã hủy).
- Đính kèm file biên bản (PDF/ảnh); phiếu có file hiện biểu tượng kẹp giấy để mở file gốc.
- Phiếu cấp phát khi lưu tự ghi lịch sử và tính vào báo cáo tháng.
- Tồn kho tự cập nhật theo giao dịch; xóa phiếu nhập thì kho tự trừ lại.
- Vật tư thuộc tối đa một nhóm (nullable); xóa nhóm chuyển vật tư về "Chưa phân nhóm".
- Không tạo cài đặt desktop native; app chạy qua trình duyệt.
- Xác thực & phân quyền: quản trị viên chỉnh sửa toàn bộ dữ liệu và truy cập trang Phân quyền; người xem chỉ xem, nút thêm/sửa/xóa tự ẩn; quyền kiểm tra cả phía máy chủ (RLS). Thông tin đăng nhập quản trị lưu trong secure storage, không ghi vào memory.
- Tài khoản chia 2 dạng: nội bộ (email/mật khẩu) và domain (xác thực tập trung, chưa kích hoạt).
- Đổi mật khẩu: bắt buộc xác thực mật khẩu hiện tại; hệ thống từ chối mật khẩu quá đơn giản hoặc bị lộ (báo rõ lý do); đổi mật khẩu người khác chỉ quản trị viên làm trên trang Phân quyền.
- Bài học auth: không tạo tài khoản bằng SQL/insert trực tiếp vào DB — gây lỗi 500 khi đăng nhập. Tài khoản phải tạo qua đường đăng ký chuẩn; người dùng đầu tiên tự nhận quyền Quản trị viên.

## Open questions & assumptions

- Giả định mỗi tài sản gắn đúng một khu vực.
- Chưa rõ hành vi CSV khi mã vật tư trùng bản ghi hiện có.
- Chưa rõ: hạn sử dụng/hạn thay đồ bảo hộ; xuất báo cáo định dạng khác CSV.
- Cách lưu trữ file đính kèm (Supabase storage hay khác) chưa xác nhận.
- Trạng thái tài sản gắn trang Tài sản cũ — cần xác nhận cách hiển thị sau khi hợp nhất vào Tồn kho.
- Chưa rõ loại xác thực domain (Azure AD / Google Workspace / LDAP) — chờ người dùng cung cấp.
- Thiết lập chính sách mật khẩu tối thiểu phía máy chủ (Supabase) chưa được xác nhận — hiện chỉ kiểm tra phía client.