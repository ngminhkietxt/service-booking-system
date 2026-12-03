using System.Text;
using BookingSystem.BUS;
using BookingSystem.DAO;
using BookingSystem.DAO.Models;
using BookingSystem.Web;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;

var builder = WebApplication.CreateBuilder(args);

// Render cấp cổng qua biến môi trường PORT
var port = Environment.GetEnvironmentVariable("PORT");
if (!string.IsNullOrEmpty(port))
    builder.WebHost.UseUrls($"http://0.0.0.0:{port}");

builder.Services.AddControllers();
builder.Services.AddOpenApi();
builder.Services.AddDbContext<BookingDbContext>(options =>
    options.UseNpgsql(
        builder.Configuration.GetConnectionString("DefaultConnection"),
        npgsql => npgsql.EnableRetryOnFailure(3, TimeSpan.FromSeconds(5), null)));

// Xác thực bằng token JWT
var jwtKey = builder.Configuration["Jwt:Key"];
if (string.IsNullOrWhiteSpace(jwtKey) || jwtKey.Length < 32)
    throw new InvalidOperationException("Thiếu cấu hình Jwt:Key (tối thiểu 32 ký tự)");

builder.Services
    .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.MapInboundClaims = false;
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidIssuer = JwtTokenService.Issuer,
            ValidateAudience = true,
            ValidAudience = JwtTokenService.Audience,
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey)),
            ClockSkew = TimeSpan.FromMinutes(1),
            NameClaimType = "name",
            RoleClaimType = "role"
        };
    });
builder.Services.AddAuthorization();
builder.Services.AddSingleton<JwtTokenService>();

// Đăng ký DAO và BUS
builder.Services.AddScoped<AuthDAO>();
builder.Services.AddScoped<AuthBUS>();
builder.Services.AddScoped<ServiceDAO>();
builder.Services.AddScoped<ServiceBUS>();
builder.Services.AddScoped<StaffDAO>();
builder.Services.AddScoped<StaffBUS>();
builder.Services.AddScoped<ShiftDAO>();
builder.Services.AddScoped<ShiftBUS>();
builder.Services.AddScoped<AvailabilityDAO>();
builder.Services.AddScoped<AvailabilityBUS>();
builder.Services.AddScoped<BookingDAO>();
builder.Services.AddScoped<BookingBUS>();
builder.Services.AddScoped<StatsDAO>();
builder.Services.AddScoped<StatsBUS>();

var app = builder.Build();

// Tạo sẵn tài khoản admin (mật khẩu lấy từ cấu hình Admin:Password)
using (var scope = app.Services.CreateScope())
{
    var adminPassword = app.Configuration["Admin:Password"];
    if (string.IsNullOrEmpty(adminPassword))
    {
        app.Logger.LogWarning("Chưa có cấu hình Admin:Password nên chưa tạo tài khoản admin");
    }
    else
    {
        try
        {
            await scope.ServiceProvider.GetRequiredService<AuthBUS>().EnsureAdminAsync(adminPassword);
        }
        catch (Exception ex)
        {
            app.Logger.LogError(ex, "Không tạo được tài khoản admin");
        }
    }
}

// Biến lỗi nghiệp vụ thành phản hồi JSON có đúng mã (400, 404, 409)
app.Use(async (context, next) =>
{
    try
    {
        await next();
    }
    catch (BusinessException ex)
    {
        context.Response.StatusCode = ex.StatusCode;
        await context.Response.WriteAsJsonAsync(new { error = ex.Message });
    }
});

app.MapOpenApi();
app.UseSwaggerUI(options =>
{
    options.SwaggerEndpoint("/openapi/v1.json", "Booking System API v1");
    options.RoutePrefix = "swagger";
});

// Phục vụ giao diện Angular (nằm trong thư mục wwwroot)
app.UseDefaultFiles();
app.UseStaticFiles();

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

app.MapGet("/health", async (BookingDbContext db) =>
    Results.Ok(new { status = "ok", services = await db.Services.CountAsync() }));

// Mọi địa chỉ khác (trừ api, swagger...) trả về trang Angular để nó tự chuyển trang
app.MapFallbackToFile("{*path:nonfile:regex(^(?!api/|swagger|openapi/|health).*$)}", "index.html");

app.Run();