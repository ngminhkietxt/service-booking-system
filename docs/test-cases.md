# Bảng test API - Hệ thống đặt lịch dịch vụ

Người test: Lương Gia Hân
Ngày test: 28/11/2026
Công cụ: Swagger (https://service-booking-api-rql0.onrender.com/swagger)

Lưu ý: 25 ca dưới đây được test khi hệ thống chưa yêu cầu đăng nhập. Sau khi bật phân quyền, các API cần gửi kèm token (xem phần "Test đăng nhập và phân quyền" ở cuối file).

| STT | Chức năng | Dữ liệu nhập | Kết quả mong đợi | Kết quả thực tế | Đạt? |
|---|---|---|---|---|---|
| 1 | Dịch vụ - Xem danh sách | Không có | 200, trả về danh sách dịch vụ | 200, trả về 1 dịch vụ (id=1, Cắt tóc nam) | Đạt |
| 2 | Dịch vụ - Thêm mới | name="Cắt tóc test Hân", price=100000, durationMinutes=30 | 201, trả về dịch vụ mới có id | 201, tạo dịch vụ id=2 | Đạt |
| 3 | Dịch vụ - Thêm thiếu tên | price=100000, durationMinutes=30 (không có name) | 400 | 400, báo lỗi "Tên dịch vụ là bắt buộc" | Đạt |
| 4 | Dịch vụ - Sửa (id=2) | name="Cắt tóc test Hân (đã sửa)", price=120000, durationMinutes=45 | 200, trả về thông tin đã sửa | 200, tên/giá/thời lượng đã cập nhật đúng | Đạt |
| 5 | Dịch vụ - Xem id không tồn tại | id=9999 | 404 | 404, báo "Không tìm thấy dịch vụ" | Đạt |
| 6 | Nhân viên - Thêm mới | fullName="Nhân viên test Hân", phone="0900000001" | 201, trả về nhân viên mới có id | 201, tạo nhân viên id=3 | Đạt |
| 7 | Nhân viên - Sửa (id=3) | fullName="Nhân viên test Hân (đã sửa)", phone="0900000002" | 200, trả về thông tin đã sửa | 200, tên và SĐT đã cập nhật đúng | Đạt |
| 8 | Nhân viên - Gán dịch vụ (nhân viên id=3) | serviceIds=[2] | 200, trả về danh sách dịch vụ đã gán | 200, trả về dịch vụ id=2 | Đạt |
| 9 | Nhân viên - Xem dịch vụ của nhân viên (id=3) | id=3 | 200, trả về danh sách dịch vụ đã gán | 200, trả về dịch vụ id=2 | Đạt |
| 10 | Ca làm việc - Tạo ca | staffId=3, workDate=2026-12-01, 09:00–17:00 | 201, trả về ca mới có id | 201, tạo ca id=3 | Đạt |
| 11 | Ca làm việc - Tạo ca chồng giờ | staffId=3, workDate=2026-12-01, 15:00–20:00 (chồng ca 09:00–17:00) | 409 | 409, báo "Ca này bị trùng với ca đã có của nhân viên" | Đạt |
| 12 | Khung giờ trống | serviceId=2, date=2026-12-01 | 200, trả về khung giờ trống của nhân viên làm được dịch vụ | 200, nhân viên id=3 có 15 khung giờ từ 09:00 đến 16:00 | Đạt |
| 13 | Đặt lịch - Đặt mới | Khách "Khách test Hân", SĐT 0911222333, staffId=3, serviceId=2, 2026-12-01 10:00 | 201, trạng thái pending | 201, tạo lịch id=8, pending, 10:00–10:45, giá 120000 | Đạt |
| 14 | Đặt lịch - Đặt trùng giờ | Khách khác, staffId=3, serviceId=2, 2026-12-01 10:30 (chồng lịch id=8) | 409 | 409, báo "Khung giờ này đã có người đặt, vui lòng chọn giờ khác" | Đạt |
| 15 | Đặt lịch - Đổi lịch (id=8) | date=2026-12-01, time=14:00 | 200, giờ hẹn đổi sang 14:00 | 200, lịch id=8 đổi thành 14:00–14:45 | Đạt |
| 16 | Đặt lịch - Nhảy cóc trạng thái (id=8) | pending → completed | 409 | 409, báo "Không thể chuyển từ pending sang completed" | Đạt |
| 17 | Đặt lịch - Đổi trạng thái (id=8) | pending → confirmed | 200, status=confirmed | 200, status=confirmed | Đạt |
| 18 | Đặt lịch - Đổi trạng thái (id=8) | confirmed → in_progress | 200, status=in_progress | 200, status=in_progress | Đạt |
| 19 | Đặt lịch - Đổi trạng thái (id=8) | in_progress → completed | 200, status=completed | 200, status=completed | Đạt |
| 20 | Đặt lịch - Hủy lịch (id=10) | id=10 (đang pending) | 200, status=cancelled | 200, status=cancelled | Đạt |
| 21 | Đặt lịch - Hủy lại lịch đã hủy (id=10) | id=10 (đã cancelled) | 409 | 409, báo "Không thể hủy lịch đã ở trạng thái cancelled" | Đạt |
| 22 | Tra cứu lịch sử theo SĐT | phone=0911222333 | 200, trả về các lịch của khách này | 200, trả về 2 lịch: id=8 (completed), id=10 (cancelled) | Đạt |
| 23 | Thống kê | from=2026-12-01, to=2026-12-31 | 200, trả về tổng lượt đặt (không tính lịch hủy), số hoàn thành, số hủy, doanh thu (chỉ tính lịch hoàn thành) | 200, totalBookings=1, completed=1, cancelled=1, revenue=120000 | Đạt |
| 24 | Thống kê - from sau to | from=2026-12-31, to=2026-12-01 | 400 | 400, báo "to phải sau hoặc bằng from" | Đạt |
| 25 | Dịch vụ - Xóa (id=2) | id=2 (dịch vụ do Hân tạo) | 200, xóa thành công | 200, báo "Đã xóa dịch vụ" | Đạt |

## Test đăng nhập và phân quyền

Công cụ: curl và giao diện web. Các API quản trị cần token (header `Authorization: Bearer <token>`).

| STT | Chức năng | Dữ liệu nhập | Kết quả mong đợi | Kết quả thực tế | Đạt? |
|---|---|---|---|---|---|
| 26 | Đăng ký khách mới | Họ tên, SĐT hợp lệ, mật khẩu | Thành công, tạo tài khoản customer | Đúng như mong đợi | Đạt |
| 27 | Đăng ký trùng SĐT | SĐT đã đăng ký | 409 | Đúng như mong đợi | Đạt |
| 28 | Đăng ký sai SĐT | SĐT thiếu số hoặc không bắt đầu bằng 0 | 400 | Đúng như mong đợi | Đạt |
| 29 | Đăng nhập đúng | SĐT và mật khẩu đúng | 200, trả về token | Đúng như mong đợi | Đạt |
| 30 | Đăng nhập sai mật khẩu | Mật khẩu sai | 401 | Đúng như mong đợi | Đạt |
| 31 | Gọi API khi chưa đăng nhập | GET /api/Bookings, không có token | 401 | Đúng như mong đợi | Đạt |
| 32 | Khách gọi API của quản lý | Token khách hàng, GET /api/Stats | 403 | Đúng như mong đợi | Đạt |
| 33 | Quản lý gọi API của quản lý | Token admin, GET /api/Stats | 200 | Đúng như mong đợi | Đạt |