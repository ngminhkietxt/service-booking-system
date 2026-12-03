using BookingSystem.DAO.Models;
using Microsoft.EntityFrameworkCore;

namespace BookingSystem.DAO;

public class AuthDAO
{
    private readonly BookingDbContext _db;

    public AuthDAO(BookingDbContext db) => _db = db;

    public Task<User?> FindByUsernameAsync(string username) =>
        _db.Users.Include(u => u.Customer).FirstOrDefaultAsync(u => u.Username == username);

    public Task<bool> UsernameExistsAsync(string username) =>
        _db.Users.AnyAsync(u => u.Username == username);

    // Tạo tài khoản khách; nếu số điện thoại đã từng đặt lịch thì nối vào hồ sơ khách cũ
    public async Task<User> CreateCustomerUserAsync(string fullName, string phone, string passwordHash)
    {
        var customer = await _db.Customers.FirstOrDefaultAsync(c => c.Phone == phone);
        if (customer == null)
        {
            customer = new Customer { FullName = fullName, Phone = phone };
            _db.Customers.Add(customer);
        }

        var user = new User
        {
            Username = phone,
            PasswordHash = passwordHash,
            FullName = fullName,
            Role = "customer",
            Customer = customer
        };
        _db.Users.Add(user);
        await _db.SaveChangesAsync();
        return user;
    }

    public async Task CreateAdminAsync(string passwordHash)
    {
        _db.Users.Add(new User
        {
            Username = "admin",
            PasswordHash = passwordHash,
            FullName = "Chủ cơ sở",
            Role = "admin"
        });
        await _db.SaveChangesAsync();
    }

    public async Task UpdatePasswordHashAsync(User user, string passwordHash)
    {
        user.PasswordHash = passwordHash;
        await _db.SaveChangesAsync();
    }
}