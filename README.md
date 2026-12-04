# Hệ thống đặt lịch dịch vụ (Salon / Bảo dưỡng)

## Giới thiệu
Hệ thống cho phép khách hàng đặt lịch sử dụng dịch vụ (cắt tóc, bảo dưỡng...) với nhân viên phù hợp, đúng khung giờ còn trống. Chủ cửa hàng quản lý được dịch vụ, nhân viên, ca làm việc, trạng thái lịch hẹn và xem thống kê doanh thu.

## Mục tiêu
- Quản lý dịch vụ, nhân viên và ca làm việc.
- Tự động tính khung giờ trống theo ca làm và lịch đã đặt.
- Chống đặt trùng giờ, chống tạo ca chồng giờ.
- Quản lý vòng đời lịch hẹn: pending → confirmed → in_progress → completed (hoặc cancelled).
- Tra cứu lịch sử theo số điện thoại và thống kê doanh thu.
- Đăng ký, đăng nhập và phân quyền theo 2 vai trò: khách hàng và quản lý.

## Công nghệ
- **Backend:** ASP.NET Core Web API (.NET 10)
- **Giao diện:** Angular (nằm trong `BookingSystem.Web/ClientApp`)
- **ORM:** Entity Framework Core
- **Xác thực:** JWT (JwtBearer), mật khẩu băm bằng BCrypt
- **Database:** PostgreSQL trên Neon
- **Triển khai:** Render (đóng gói bằng Docker)
- **Tài liệu API:** Swagger / OpenAPI

## Kiến trúc 4 tầng
| Tầng | Vai trò |
|---|---|
| **DTO** (BookingSystem.DTO) | Định nghĩa dữ liệu vào/ra của API (request, response). |
| **DAO** (BookingSystem.DAO) | Truy cập database qua Entity Framework Core. Chứa các Model sinh từ database. |
| **BUS** (BookingSystem.BUS) | Xử lý luật nghiệp vụ: kiểm tra trùng giờ, thứ tự trạng thái, tính khung giờ trống, thống kê. |
| **Web** (BookingSystem.Web) | Controller nhận request, trả response; cấu hình Swagger. |

Luồng xử lý một yêu cầu: Controller → BUS → DAO → Database.

## Thiết kế database
Gồm 7 bảng (câu lệnh tạo bảng nằm ở `database/schema.sql`):

| Bảng | Nội dung |
|---|---|
| customers | Khách hàng (nhận diện bằng số điện thoại) |
| staff | Nhân viên |
| services | Dịch vụ: tên, giá, thời lượng (phút) |
| staff_services | Nhân viên làm được những dịch vụ nào |
| work_shifts | Ca làm việc của nhân viên theo ngày |
| bookings | Lịch hẹn, kèm trạng thái và giá tại thời điểm đặt |
| users | Tài khoản đăng nhập (username, mật khẩu đã băm, vai trò admin/customer, liên kết tới customers) |

Việc chống đặt trùng giờ được kiểm tra 2 lớp: trong code (tầng BUS) và bằng ràng buộc `EXCLUDE` của PostgreSQL trên bảng `bookings`. Nhờ vậy dù hai người đặt cùng một lúc vẫn không thể trùng giờ.

## Đăng nhập và phân quyền

Hệ thống có đăng ký, đăng nhập bằng JWT và 2 vai trò:

- **customer** (khách hàng): đăng ký bằng họ tên, số điện thoại và mật khẩu; tên đăng nhập là số điện thoại. Chỉ xem, đặt, đổi, hủy lịch của chính mình.
- **admin** (quản lý): tài khoản `admin`, tạo tự động khi ứng dụng khởi động. Quản lý dịch vụ, nhân viên, ca làm, trạng thái lịch hẹn và xem thống kê.

Các API khác gửi kèm token trong tiêu đề `Authorization: Bearer <token>`. Chưa đăng nhập trả 401; không đủ quyền trả 403. Các API xem dịch vụ và nhân viên (GET) không cần đăng nhập.

### Cấu hình cần có

Không ghi giá trị thật vào mã nguồn. Cần 3 cấu hình:

- `ConnectionStrings:DefaultConnection`: chuỗi kết nối cơ sở dữ liệu
- `Jwt:Key`: khóa ký token
- `Admin:Password`: mật khẩu tài khoản admin

Chạy trên máy: dùng `dotnet user-secrets`. Chạy trên Render: đặt biến môi trường `ConnectionStrings__DefaultConnection`, `Jwt__Key`, `Admin__Password`.

## Danh sách API

### Xác thực (Auth)
| Phương thức | Đường dẫn | Chức năng |
|---|---|---|
| POST | /api/Auth/register | Đăng ký tài khoản khách hàng (báo 409 nếu số điện thoại đã đăng ký) |
| POST | /api/Auth/login | Đăng nhập, trả về token (sai thông tin báo 401) |
| GET | /api/Auth/me | Xem tài khoản đang đăng nhập |

### Dịch vụ (Services)
| Phương thức | Đường dẫn | Chức năng |
|---|---|---|
| GET | /api/Services | Xem danh sách dịch vụ |
| POST | /api/Services | Thêm dịch vụ |
| GET | /api/Services/{id} | Xem chi tiết dịch vụ |
| PUT | /api/Services/{id} | Sửa dịch vụ |
| DELETE | /api/Services/{id} | Xóa dịch vụ (xóa mềm: ẩn đi, giữ lại lịch sử đặt lịch) |

### Nhân viên (Staff)
| Phương thức | Đường dẫn | Chức năng |
|---|---|---|
| GET | /api/Staff | Xem danh sách nhân viên |
| POST | /api/Staff | Thêm nhân viên |
| GET | /api/Staff/{id} | Xem chi tiết nhân viên |
| PUT | /api/Staff/{id} | Sửa nhân viên |
| DELETE | /api/Staff/{id} | Xóa nhân viên (xóa mềm: ẩn đi, giữ lại lịch sử đặt lịch) |
| GET | /api/Staff/{id}/services | Xem các dịch vụ nhân viên làm được |
| PUT | /api/Staff/{id}/services | Gán dịch vụ cho nhân viên |

### Ca làm việc (Shifts)
| Phương thức | Đường dẫn | Chức năng |
|---|---|---|
| GET | /api/Shifts | Xem ca làm (lọc theo staffId, date) |
| POST | /api/Shifts | Tạo ca làm (báo 409 nếu chồng giờ) |
| DELETE | /api/Shifts/{id} | Xóa ca làm |

### Khung giờ trống (Availability)
| Phương thức | Đường dẫn | Chức năng |
|---|---|---|
| GET | /api/Availability | Xem khung giờ trống theo serviceId, date (tùy chọn staffId), mỗi khung cách nhau 30 phút |

### Đặt lịch (Bookings)
| Phương thức | Đường dẫn | Chức năng |
|---|---|---|
| GET | /api/Bookings | Xem lịch hẹn (lọc theo phone, status, date), dùng để tra cứu lịch sử theo số điện thoại |
| POST | /api/Bookings | Đặt lịch (báo 409 nếu trùng giờ) |
| GET | /api/Bookings/{id} | Xem chi tiết lịch hẹn |
| PUT | /api/Bookings/{id}/reschedule | Đổi ngày giờ / nhân viên |
| PATCH | /api/Bookings/{id}/status | Đổi trạng thái (phải đúng thứ tự, nhảy cóc báo 409) |
| PATCH | /api/Bookings/{id}/cancel | Hủy lịch (hủy lại lịch đã hủy báo 409) |

### Thống kê (Stats)
| Phương thức | Đường dẫn | Chức năng |
|---|---|---|
| GET | /api/Stats | Thống kê theo khoảng from – to: tổng lượt đặt (không tính lịch hủy), số hoàn thành, số hủy, doanh thu (chỉ tính lịch hoàn thành), theo dịch vụ / nhân viên / ngày. Báo 400 nếu from sau to |

### Khác
| Phương thức | Đường dẫn | Chức năng |
|---|---|---|
| GET | /health | Kiểm tra máy chủ còn hoạt động |

## Swagger
https://service-booking-api-rql0.onrender.com/swagger

Lưu ý: máy chủ dùng gói miễn phí của Render nên tự ngủ khi không dùng, lần truy cập đầu có thể mất khoảng 1 phút.

## Cách chạy trên máy
Yêu cầu: .NET 10 SDK và một database PostgreSQL (ví dụ Neon miễn phí).

1. Tạo database, rồi chạy nội dung file `database/schema.sql` trong trình soạn SQL của database đó (gồm cả bảng `users`).
2. Lưu các cấu hình bí mật vào user-secrets (không ghi vào code và không đưa lên GitHub):
```
dotnet user-secrets set "ConnectionStrings:DefaultConnection" "Host=...;Database=...;Username=...;Password=...;SSL Mode=Require" --project BookingSystem.Web
dotnet user-secrets set "Jwt:Key" "<chuoi-bi-mat-dai-it-nhat-32-ky-tu>" --project BookingSystem.Web
dotnet user-secrets set "Admin:Password" "<mat-khau-admin>" --project BookingSystem.Web
```
3. Chạy ứng dụng:
```
dotnet run --project BookingSystem.Web
```
4. Mở địa chỉ hiện trong terminal kèm đuôi `/swagger` (ví dụ http://localhost:5246/swagger).

## Triển khai
- Database: Neon (PostgreSQL miễn phí).
- API: Render, build bằng `Dockerfile` ở thư mục gốc. Cấu hình bằng biến môi trường trên Render: `ConnectionStrings__DefaultConnection`, `Jwt__Key`, `Admin__Password`.

## Kiểm thử
Kết quả kiểm thử API (25 trường hợp đúng và sai) xem tại [docs/test-cases.md](docs/test-cases.md). Các ca này được làm trước khi có đăng nhập; sau khi bật phân quyền, các API cần gửi kèm token.

## Thành viên và phân công
| Thành viên | Công việc |
|---|---|
| Nguyễn Minh Kiệt | Thiết kế database, xây dựng API (4 tầng), triển khai lên Neon và Render |
| Lương Gia Hân | Kiểm thử API, lập bảng kiểm thử (docs/test-cases.md) |
| Ngô Phan Trâm Anh | Viết README, làm slide thuyết trình |
| Cả nhóm | Bổ sung đăng ký, đăng nhập và phân quyền |