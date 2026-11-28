using BookingSystem.DAO.Models;
using Microsoft.EntityFrameworkCore;

namespace BookingSystem.DAO;

public class StatsDAO
{
    private readonly BookingDbContext _db;

    public StatsDAO(BookingDbContext db) => _db = db;

    // Lấy các lịch đặt trong khoảng thời gian (bỏ trống thì lấy tất cả)
    public Task<List<Booking>> GetBookingsAsync(DateTime? fromUtc, DateTime? toUtc) =>
        _db.Bookings
            .AsNoTracking()
            .Include(b => b.Service)
            .Include(b => b.Staff)
            .Where(b => (fromUtc == null || b.StartTime >= fromUtc)
                     && (toUtc == null || b.StartTime < toUtc))
            .ToListAsync();
}