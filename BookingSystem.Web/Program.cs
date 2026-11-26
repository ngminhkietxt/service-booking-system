using BookingSystem.BUS;
using BookingSystem.DAO;
using BookingSystem.DAO.Models;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers();
builder.Services.AddOpenApi();
builder.Services.AddDbContext<BookingDbContext>(options =>
    options.UseNpgsql(builder.Configuration.GetConnectionString("DefaultConnection")));

// Đăng ký DAO và BUS
builder.Services.AddScoped<ServiceDAO>();
builder.Services.AddScoped<ServiceBUS>();

var app = builder.Build();

app.MapOpenApi();
app.UseSwaggerUI(options =>
{
    options.SwaggerEndpoint("/openapi/v1.json", "Booking System API v1");
    options.RoutePrefix = "swagger";
});

app.MapControllers();

app.MapGet("/health", async (BookingDbContext db) =>
    Results.Ok(new { status = "ok", services = await db.Services.CountAsync() }));

app.Run();