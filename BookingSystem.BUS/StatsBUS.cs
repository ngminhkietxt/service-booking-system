using System.Globalization;
using BookingSystem.DAO;
using BookingSystem.DTO;

namespace BookingSystem.BUS;

public class StatsBUS
{
    private static readonly TimeSpan VnOffset = TimeSpan.FromHours(7); // giờ Việt Nam

    private readonly StatsDAO _dao;

    public StatsBUS(StatsDAO dao) => _dao = dao;

    private static DateOnly ParseDate(string s) =>
        DateOnly.TryParseExact(s, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var d)
            ? d : throw new BusinessException(400, "Ngày phải có dạng yyyy-MM-dd");

    private static DateTime StartOfDayUtc(DateOnly d) =>
        new DateTimeOffset(d.ToDateTime(TimeOnly.MinValue), VnOffset).UtcDateTime;

    public async Task<StatsResponse> GetAsync(string? from, string? to)
    {
        DateOnly? f = string.IsNullOrWhiteSpace(from) ? null : ParseDate(from);
        DateOnly? t = string.IsNullOrWhiteSpace(to) ? null : ParseDate(to);
        if (f != null && t != null && t < f)
            throw new BusinessException(400, "to phải sau hoặc bằng from");

        DateTime? fromUtc = f == null ? null : StartOfDayUtc(f.Value);
        DateTime? toUtc = t == null ? null : StartOfDayUtc(t.Value.AddDays(1)); // gồm trọn ngày "to"

        var all = await _dao.GetBookingsAsync(fromUtc, toUtc);
        var active = all.Where(b => b.Status != "cancelled").ToList();

        var response = new StatsResponse
        {
            From = from,
            To = to,
            Summary = new StatsSummary
            {
                TotalBookings = active.Count,
                Completed = active.Count(b => b.Status == "completed"),
                Cancelled = all.Count(b => b.Status == "cancelled"),
                Revenue = active.Where(b => b.Status == "completed").Sum(b => b.Price)
            },
            ByService = active
                .GroupBy(b => b.ServiceId)
                .Select(g => new StatsItem
                {
                    Id = g.Key,
                    Name = g.First().Service.Name,
                    Bookings = g.Count(),
                    Revenue = g.Where(b => b.Status == "completed").Sum(b => b.Price)
                })
                .OrderByDescending(x => x.Bookings).ThenBy(x => x.Id)
                .ToList(),
            ByStaff = active
                .GroupBy(b => b.StaffId)
                .Select(g => new StatsItem
                {
                    Id = g.Key,
                    Name = g.First().Staff.FullName,
                    Bookings = g.Count(),
                    Revenue = g.Where(b => b.Status == "completed").Sum(b => b.Price)
                })
                .OrderByDescending(x => x.Bookings).ThenBy(x => x.Id)
                .ToList(),
            ByDay = active
                .GroupBy(b => b.StartTime.ToUniversalTime().Add(VnOffset).Date)
                .OrderBy(g => g.Key)
                .Select(g => new StatsDay
                {
                    Date = g.Key.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture),
                    Bookings = g.Count(),
                    Revenue = g.Where(b => b.Status == "completed").Sum(b => b.Price)
                })
                .ToList()
        };
        return response;
    }
}