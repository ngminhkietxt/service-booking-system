using BookingSystem.DAO.Models;
using Microsoft.EntityFrameworkCore;

namespace BookingSystem.DAO;

public class ServiceDAO
{
    private readonly BookingDbContext _db;

    public ServiceDAO(BookingDbContext db) => _db = db;

    public Task<List<Service>> GetAllAsync() =>
        _db.Services.Where(s => s.Active == true).OrderBy(s => s.Id).ToListAsync();

    public Task<Service?> GetByIdAsync(int id) =>
        _db.Services.FirstOrDefaultAsync(s => s.Id == id && s.Active == true);

    public async Task<Service> AddAsync(Service service)
    {
        _db.Services.Add(service);
        await _db.SaveChangesAsync();
        return service;
    }

    public async Task<Service> UpdateAsync(Service service)
    {
        await _db.SaveChangesAsync();
        return service;
    }

    // Xóa mềm: chỉ ẩn dịch vụ, giữ lại lịch sử đặt lịch
    public async Task<bool> DeleteAsync(int id)
    {
        var service = await GetByIdAsync(id);
        if (service == null) return false;
        service.Active = false;
        await _db.SaveChangesAsync();
        return true;
    }
}