using BookingSystem.DAO.Models;
using Microsoft.EntityFrameworkCore;

namespace BookingSystem.DAO;

public class ShiftDAO
{
    private readonly BookingDbContext _db;

    public ShiftDAO(BookingDbContext db) => _db = db;

    public Task<List<WorkShift>> GetAsync(int? staffId, DateOnly? date) =>
        _db.WorkShifts
            .Include(w => w.Staff)
            .Where(w => (staffId == null || w.StaffId == staffId)
                     && (date == null || w.WorkDate == date))
            .OrderBy(w => w.WorkDate).ThenBy(w => w.StartTime)
            .ToListAsync();

    public Task<WorkShift?> GetByIdAsync(int id) =>
        _db.WorkShifts.Include(w => w.Staff).FirstOrDefaultAsync(w => w.Id == id);

    // Ca mới có chồng lên ca đã có của cùng nhân viên, cùng ngày không
    public Task<bool> HasOverlapAsync(int staffId, DateOnly date, TimeOnly start, TimeOnly end) =>
        _db.WorkShifts.AnyAsync(w => w.StaffId == staffId && w.WorkDate == date
                                  && w.StartTime < end && w.EndTime > start);

    public async Task<WorkShift> AddAsync(WorkShift shift)
    {
        _db.WorkShifts.Add(shift);
        await _db.SaveChangesAsync();
        return shift;
    }

    public async Task<bool> DeleteAsync(int id)
    {
        var shift = await _db.WorkShifts.FindAsync(id);
        if (shift == null) return false;
        _db.WorkShifts.Remove(shift);
        await _db.SaveChangesAsync();
        return true;
    }
}