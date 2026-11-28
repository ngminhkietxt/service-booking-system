using System.Globalization;
using BookingSystem.DAO;
using BookingSystem.DTO;

namespace BookingSystem.BUS;

public class AvailabilityBUS
{
    private const int StepMinutes = 30;                       // các khung giờ cách nhau 30 phút
    private static readonly TimeSpan VnOffset = TimeSpan.FromHours(7); // giờ Việt Nam

    private readonly AvailabilityDAO _dao;
    private readonly ServiceDAO _serviceDao;

    public AvailabilityBUS(AvailabilityDAO dao, ServiceDAO serviceDao)
    {
        _dao = dao;
        _serviceDao = serviceDao;
    }

    public async Task<AvailabilityResponse> GetAsync(int serviceId, string? date, int? staffId)
    {
        if (!DateOnly.TryParseExact(date, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var day))
            throw new BusinessException(400, "Ngày phải có dạng yyyy-MM-dd");

        var service = await _serviceDao.GetByIdAsync(serviceId)
            ?? throw new BusinessException(404, "Không tìm thấy dịch vụ");

        // Mốc đầu ngày theo giờ Việt Nam, quy ra UTC để so với dữ liệu trong database
        var dayStartUtc = new DateTimeOffset(day.ToDateTime(TimeOnly.MinValue), VnOffset).UtcDateTime;
        var dayEndUtc = dayStartUtc.AddDays(1);
        var nowMinutes = (DateTime.UtcNow - dayStartUtc).TotalMinutes; // giờ đã qua thì không cho đặt

        var shifts = await _dao.GetShiftsAsync(serviceId, day, staffId);
        var staffIds = shifts.Select(s => s.StaffId).Distinct().ToList();
        var bookings = await _dao.GetActiveBookingsAsync(staffIds, dayStartUtc, dayEndUtc);

        var result = new Dictionary<int, StaffSlots>();
        foreach (var shift in shifts)
        {
            if (!result.TryGetValue(shift.StaffId, out var item))
            {
                item = new StaffSlots { StaffId = shift.StaffId, StaffName = shift.Staff.FullName };
                result[shift.StaffId] = item;
            }

            var busy = bookings
                .Where(b => b.StaffId == shift.StaffId)
                .Select(b => (
                    Start: (b.StartTime.ToUniversalTime() - dayStartUtc).TotalMinutes,
                    End: (b.EndTime.ToUniversalTime() - dayStartUtc).TotalMinutes))
                .ToList();

            var shiftStart = shift.StartTime.Hour * 60 + shift.StartTime.Minute;
            var shiftEnd = shift.EndTime.Hour * 60 + shift.EndTime.Minute;

            for (var m = shiftStart; m + service.DurationMinutes <= shiftEnd; m += StepMinutes)
            {
                if (m <= nowMinutes) continue;
                if (busy.Any(b => m < b.End && m + service.DurationMinutes > b.Start)) continue;
                item.Slots.Add($"{m / 60:00}:{m % 60:00}");
            }
        }

        return new AvailabilityResponse
        {
            Date = day.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture),
            Service = new ServiceResponse
            {
                Id = service.Id,
                Name = service.Name,
                Price = service.Price,
                DurationMinutes = service.DurationMinutes
            },
            Staff = result.Values.ToList()
        };
    }
}