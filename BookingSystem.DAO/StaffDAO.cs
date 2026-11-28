using BookingSystem.DAO.Models;
using Microsoft.EntityFrameworkCore;

namespace BookingSystem.DAO;

public class StaffDAO
{
    private readonly BookingDbContext _db;

    public StaffDAO(BookingDbContext db) => _db = db;

    public Task<List<Staff>> GetAllAsync() =>
        _db.Staff.Where(s => s.Active == true).OrderBy(s => s.Id).ToListAsync();

    public Task<Staff?> GetByIdAsync(int id) =>
        _db.Staff.FirstOrDefaultAsync(s => s.Id == id && s.Active == true);

    public async Task<Staff> AddAsync(Staff staff)
    {
        _db.Staff.Add(staff);
        await _db.SaveChangesAsync();
        return staff;
    }

    public async Task<Staff> UpdateAsync(Staff staff)
    {
        await _db.SaveChangesAsync();
        return staff;
    }

    // Xóa mềm: chỉ ẩn nhân viên, giữ lại lịch sử đặt lịch
    public async Task<bool> DeleteAsync(int id)
    {
        var staff = await GetByIdAsync(id);
        if (staff == null) return false;
        staff.Active = false;
        await _db.SaveChangesAsync();
        return true;
    }

    // Các dịch vụ nhân viên làm được
    public Task<List<Service>> GetServicesAsync(int staffId) =>
        _db.Staff
            .Where(s => s.Id == staffId)
            .SelectMany(s => s.Services)
            .Where(sv => sv.Active == true)
            .OrderBy(sv => sv.Id)
            .ToListAsync();

    public Task<List<Service>> GetActiveServicesByIdsAsync(List<int> ids) =>
        _db.Services.Where(sv => ids.Contains(sv.Id) && sv.Active == true).ToListAsync();

    // Thay toàn bộ danh sách dịch vụ của nhân viên
    public async Task<bool> ReplaceServicesAsync(int staffId, List<Service> services)
    {
        var staff = await _db.Staff
            .Include(s => s.Services)
            .FirstOrDefaultAsync(s => s.Id == staffId && s.Active == true);
        if (staff == null) return false;

        staff.Services.Clear();
        foreach (var sv in services) staff.Services.Add(sv);
        await _db.SaveChangesAsync();
        return true;
    }
}