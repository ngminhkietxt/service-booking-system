using BookingSystem.DAO.Models;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace BookingSystem.DAO;

public class BookingDAO
{
    private readonly BookingDbContext _db;

    public BookingDAO(BookingDbContext db) => _db = db;

    private IQueryable<Booking> WithDetails() =>
        _db.Bookings.Include(b => b.Customer).Include(b => b.Staff).Include(b => b.Service);

    public Task<Booking?> GetByIdAsync(int id) =>
        WithDetails().FirstOrDefaultAsync(b => b.Id == id);

    // Tra cứu lịch sử: lọc theo số điện thoại, trạng thái, khoảng thời gian
    public Task<List<Booking>> SearchAsync(string? phone, string? status, DateTime? fromUtc, DateTime? toUtc) =>
        WithDetails()
            .Where(b => (phone == null || b.Customer.Phone == phone)
                     && (status == null || b.Status == status)
                     && (fromUtc == null || b.StartTime >= fromUtc)
                     && (toUtc == null || b.StartTime < toUtc))
            .OrderByDescending(b => b.StartTime)
            .ToListAsync();

    // Nhân viên có làm được dịch vụ này không
    public Task<bool> StaffCanDoAsync(int staffId, int serviceId) =>
        _db.Staff.AnyAsync(s => s.Id == staffId && s.Active == true
                             && s.Services.Any(sv => sv.Id == serviceId));

    // Khung giờ có nằm trọn trong một ca làm việc của nhân viên không
    public Task<bool> ShiftCoversAsync(int staffId, DateOnly date, TimeOnly start, TimeOnly end) =>
        _db.WorkShifts.AnyAsync(w => w.StaffId == staffId && w.WorkDate == date
                                  && w.StartTime <= start && w.EndTime >= end);

    // Khách cũ (cùng số điện thoại) thì dùng lại, khách mới thì tạo
    public async Task<Customer> GetOrCreateCustomerAsync(string name, string phone, string? email)
    {
        var customer = await _db.Customers.FirstOrDefaultAsync(c => c.Phone == phone);
        if (customer == null)
        {
            customer = new Customer { FullName = name, Phone = phone, Email = email };
            _db.Customers.Add(customer);
        }
        else if (!string.IsNullOrWhiteSpace(email))
        {
            customer.Email = email;
        }
        await _db.SaveChangesAsync();
        return customer;
    }

    public async Task<Booking> AddAsync(Booking booking)
    {
        _db.Bookings.Add(booking);
        await _db.SaveChangesAsync();
        return booking;
    }

    public Task SaveAsync() => _db.SaveChangesAsync();
    // Lỗi do ràng buộc chống trùng lịch trong database (mã 23P01)
    public static bool IsOverlapConflict(DbUpdateException ex) =>
        ex.InnerException is PostgresException { SqlState: "23P01" };
}