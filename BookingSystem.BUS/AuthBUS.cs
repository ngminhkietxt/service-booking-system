using System.Text.RegularExpressions;
using BookingSystem.DAO;
using BookingSystem.DAO.Models;
using BookingSystem.DTO;

namespace BookingSystem.BUS;

public record AuthResult(bool Ok, int Status, string? Error, UserInfo? User);

public class AuthBUS
{
    private readonly AuthDAO _dao;

    public AuthBUS(AuthDAO dao) => _dao = dao;

    public async Task<AuthResult> RegisterAsync(RegisterRequest req)
    {
        var phone = req.Phone.Trim();
        if (!Regex.IsMatch(phone, @"^0\d{9,10}$"))
            return Fail(400, "Số điện thoại không hợp lệ (10-11 số, bắt đầu bằng 0)");

        if (await _dao.UsernameExistsAsync(phone))
            return Fail(409, "Số điện thoại này đã được đăng ký");

        var hash = BCrypt.Net.BCrypt.HashPassword(req.Password);
        var user = await _dao.CreateCustomerUserAsync(req.FullName.Trim(), phone, hash);
        return new AuthResult(true, 201, null, ToInfo(user));
    }

    public async Task<AuthResult> LoginAsync(LoginRequest req)
    {
        var user = await _dao.FindByUsernameAsync(req.Username.Trim());
        if (user == null || !BCrypt.Net.BCrypt.Verify(req.Password, user.PasswordHash))
            return Fail(401, "Sai tên đăng nhập hoặc mật khẩu");

        return new AuthResult(true, 200, null, ToInfo(user));
    }

    // Tạo tài khoản admin lúc khởi động; mật khẩu lấy từ cấu hình Admin:Password
    public async Task EnsureAdminAsync(string password)
    {
        var admin = await _dao.FindByUsernameAsync("admin");
        var hash = BCrypt.Net.BCrypt.HashPassword(password);

        if (admin == null)
            await _dao.CreateAdminAsync(hash);
        else if (!BCrypt.Net.BCrypt.Verify(password, admin.PasswordHash))
            await _dao.UpdatePasswordHashAsync(admin, hash);
    }

    private static AuthResult Fail(int status, string error) => new(false, status, error, null);

    private static UserInfo ToInfo(User u) => new()
    {
        Id = u.Id,
        Username = u.Username,
        FullName = u.FullName,
        Role = u.Role,
        Phone = u.Customer?.Phone
    };
}