using BookingSystem.BUS;
using BookingSystem.DAO;
using BookingSystem.DAO.Models;
using Microsoft.EntityFrameworkCore;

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

// Đăng ký DAO và BUS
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

app.MapControllers();

app.MapGet("/health", async (BookingDbContext db) =>
    Results.Ok(new { status = "ok", services = await db.Services.CountAsync() }));

// Mọi địa chỉ khác (trừ api, swagger...) trả về trang Angular để nó tự chuyển trang
app.MapFallbackToFile("{*path:nonfile:regex(^(?!api/|swagger|openapi/|health).*$)}", "index.html");

app.Run();