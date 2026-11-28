using System.Globalization;
using BookingSystem.DAO;
using BookingSystem.DAO.Models;
using BookingSystem.DTO;
using Microsoft.EntityFrameworkCore;

namespace BookingSystem.BUS;

public class BookingBUS
{
    private static readonly TimeSpan VnOffset = TimeSpan.FromHours(7); // giờ Việt Nam
    private static readonly string[] Statuses = { "pending", "confirmed", "in_progress", "completed", "cancelled" };

    private readonly BookingDAO _dao;
    private readonly ServiceDAO _serviceDao;
    private readonly StaffDAO _staffDao;

    public BookingBUS(BookingDAO dao, ServiceDAO serviceDao, StaffDAO staffDao)
    {
        _dao = dao;
        _serviceDao = serviceDao;
        _staffDao = staffDao;
    }

    private static DateOnly ParseDate(string s) =>
        DateOnly.TryParseExact(s, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var d)
            ? d : throw new BusinessException(400, "Ngày phải có dạng yyyy-MM-dd");

    private static TimeOnly ParseTime(string s) =>
        TimeOnly.TryParseExact(s, "HH:mm", CultureInfo.InvariantCulture, DateTimeStyles.None, out var t)
            ? t : throw new BusinessException(400, "Giờ phải có dạng HH:mm (ví dụ 09:00)");

    private static string ToVn(DateTime utc) =>
        utc.ToUniversalTime().Add(VnOffset).ToString("yyyy-MM-dd HH:mm", CultureInfo.InvariantCulture);

    private static BookingResponse ToResponse(Booking b) => new()
    {
        Id = b.Id,
        Status = b.Status,
        Price = b.Price,
        Note = b.Note,
        StartTime = ToVn(b.StartTime),
        EndTime = ToVn(b.EndTime),
        CustomerName = b.Customer.FullName,
        CustomerPhone = b.Customer.Phone,
        StaffId = b.StaffId,
        StaffName = b.Staff.FullName,
        ServiceId = b.ServiceId,
        ServiceName = b.Service.Name
    };

    public async Task<BookingResponse?> GetByIdAsync(int id)
    {
        var booking = await _dao.GetByIdAsync(id);
        return booking == null ? null : ToResponse(booking);
    }

    public async Task<List<BookingResponse>> SearchAsync(string? phone, string? status, string? date)
    {
        if (!string.IsNullOrWhiteSpace(status) && !Statuses.Contains(status))
            throw new BusinessException(400, "status phải là pending, confirmed, in_progress, completed hoặc cancelled");

        DateTime? from = null, to = null;
        if (!string.IsNullOrWhiteSpace(date))
        {
            from = new DateTimeOffset(ParseDate(date).ToDateTime(TimeOnly.MinValue), VnOffset).UtcDateTime;
            to = from.Value.AddDays(1);
        }

        var list = await _dao.SearchAsync(
            string.IsNullOrWhiteSpace(phone) ? null : phone.Trim(),
            string.IsNullOrWhiteSpace(status) ? null : status,
            from, to);
        return list.Select(ToResponse).ToList();
    }

    // Các bước chuyển trạng thái được phép
    private static readonly Dictionary<string, string[]> Transitions = new()
    {
        ["pending"] = new[] { "confirmed", "cancelled" },
        ["confirmed"] = new[] { "in_progress", "cancelled" },
        ["in_progress"] = new[] { "completed" },
        ["completed"] = Array.Empty<string>(),
        ["cancelled"] = Array.Empty<string>()
    };

    // Đổi lịch: đổi ngày giờ, có thể đổi nhân viên
    public async Task<BookingResponse> RescheduleAsync(int id, RescheduleRequest req)
    {
        var booking = await _dao.GetByIdAsync(id)
            ?? throw new BusinessException(404, "Không tìm thấy lịch đặt");
        if (booking.Status != "pending" && booking.Status != "confirmed")
            throw new BusinessException(409, $"Không thể đổi lịch đã ở trạng thái {booking.Status}");

        var date = ParseDate(req.Date);
        var time = ParseTime(req.Time);
        var staffId = req.StaffId ?? booking.StaffId;

        var staff = await _staffDao.GetByIdAsync(staffId)
            ?? throw new BusinessException(404, "Không tìm thấy nhân viên");
        if (!await _dao.StaffCanDoAsync(staffId, booking.ServiceId))
            throw new BusinessException(400, "Nhân viên này không làm dịch vụ đã chọn");

        var startUtc = new DateTimeOffset(date.ToDateTime(time), VnOffset).UtcDateTime;
        if (startUtc <= DateTime.UtcNow)
            throw new BusinessException(400, "Không thể đổi sang thời điểm đã qua");

        // Giữ nguyên thời lượng của lịch đã đặt
        var duration = (int)(booking.EndTime - booking.StartTime).TotalMinutes;
        var endTime = time.AddMinutes(duration);
        if (endTime <= time)
            throw new BusinessException(400, "Lịch phải kết thúc trong cùng ngày");
        if (!await _dao.ShiftCoversAsync(staffId, date, time, endTime))
            throw new BusinessException(400, "Nhân viên không có ca làm việc trong khung giờ này");

        booking.Staff = staff;
        booking.StaffId = staffId;
        booking.StartTime = startUtc;
        booking.EndTime = startUtc.AddMinutes(duration);

        try
        {
            await _dao.SaveAsync();
        }
        catch (DbUpdateException ex) when (BookingDAO.IsOverlapConflict(ex))
        {
            throw new BusinessException(409, "Khung giờ này đã có người đặt, vui lòng chọn giờ khác");
        }
        return ToResponse(booking);
    }

    // Hủy lịch: chỉ hủy được lịch chưa bắt đầu phục vụ
    public async Task<BookingResponse> CancelAsync(int id)
    {
        var booking = await _dao.GetByIdAsync(id)
            ?? throw new BusinessException(404, "Không tìm thấy lịch đặt");
        if (booking.Status != "pending" && booking.Status != "confirmed")
            throw new BusinessException(409, $"Không thể hủy lịch đã ở trạng thái {booking.Status}");

        booking.Status = "cancelled";
        await _dao.SaveAsync();
        return ToResponse(booking);
    }

    // Cập nhật trạng thái phục vụ: pending > confirmed > in_progress > completed
    public async Task<BookingResponse> UpdateStatusAsync(int id, StatusRequest req)
    {
        if (!Statuses.Contains(req.Status))
            throw new BusinessException(400, "status phải là pending, confirmed, in_progress, completed hoặc cancelled");

        var booking = await _dao.GetByIdAsync(id)
            ?? throw new BusinessException(404, "Không tìm thấy lịch đặt");
        if (!Transitions[booking.Status].Contains(req.Status))
            throw new BusinessException(409, $"Không thể chuyển từ {booking.Status} sang {req.Status}");

        booking.Status = req.Status;
        await _dao.SaveAsync();
        return ToResponse(booking);
    }
    public async Task<BookingResponse> CreateAsync(BookingRequest req)
    {
        var date = ParseDate(req.Date);
        var time = ParseTime(req.Time);

        var service = await _serviceDao.GetByIdAsync(req.ServiceId)
            ?? throw new BusinessException(404, "Không tìm thấy dịch vụ");
        if (await _staffDao.GetByIdAsync(req.StaffId) == null)
            throw new BusinessException(404, "Không tìm thấy nhân viên");
        if (!await _dao.StaffCanDoAsync(req.StaffId, req.ServiceId))
            throw new BusinessException(400, "Nhân viên này không làm dịch vụ đã chọn");

        var startUtc = new DateTimeOffset(date.ToDateTime(time), VnOffset).UtcDateTime;
        if (startUtc <= DateTime.UtcNow)
            throw new BusinessException(400, "Không thể đặt vào thời điểm đã qua");

        var endUtc = startUtc.AddMinutes(service.DurationMinutes);
        var endTime = time.AddMinutes(service.DurationMinutes);
        if (endTime <= time)
            throw new BusinessException(400, "Lịch phải kết thúc trong cùng ngày");
        if (!await _dao.ShiftCoversAsync(req.StaffId, date, time, endTime))
            throw new BusinessException(400, "Nhân viên không có ca làm việc trong khung giờ này");

        var customer = await _dao.GetOrCreateCustomerAsync(
            req.CustomerName.Trim(), req.CustomerPhone.Trim(), req.CustomerEmail?.Trim());

        try
        {
            var added = await _dao.AddAsync(new Booking
            {
                CustomerId = customer.Id,
                StaffId = req.StaffId,
                ServiceId = req.ServiceId,
                StartTime = startUtc,
                EndTime = endUtc,
                Status = "pending",
                Price = service.Price,
                Note = req.Note
            });
            return ToResponse((await _dao.GetByIdAsync(added.Id))!);
        }
        catch (DbUpdateException ex) when (BookingDAO.IsOverlapConflict(ex))
        {
            throw new BusinessException(409, "Khung giờ này đã có người đặt, vui lòng chọn giờ khác");
        }
    }
}