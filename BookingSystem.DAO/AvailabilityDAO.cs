using BookingSystem.DAO.Models;
using Microsoft.EntityFrameworkCore;

namespace BookingSystem.DAO;

public class AvailabilityDAO
{
    private readonly BookingDbContext _db;

    public AvailabilityDAO(BookingDbContext db) => _db = db;

    // Ca làm việc của các nhân viên làm được dịch vụ này trong ngày
    public Task<List<WorkShift>> GetShiftsAsync(int serviceId, DateOnly date, int? staffId) =>
        _db.WorkShifts
            .Include(w => w.Staff)
            .Where(w => w.WorkDate == date
                     && w.Staff.Active == true
                     && w.Staff.Services.Any(s => s.Id == serviceId)
                     && (staffId == null || w.StaffId == staffId))
            .OrderBy(w => w.StaffId).ThenBy(w => w.StartTime)
            .ToListAsync();

    // Các lịch đã đặt (chưa hủy) chạm vào khoảng thời gian đang xét
    public Task<List<Booking>> GetActiveBookingsAsync(List<int> staffIds, DateTime fromUtc, DateTime toUtc) =>
        _db.Bookings
            .Where(b => staffIds.Contains(b.StaffId)
                     && b.Status != "cancelled"
                     && b.StartTime < toUtc
                     && b.EndTime > fromUtc)
            .ToListAsync();
}