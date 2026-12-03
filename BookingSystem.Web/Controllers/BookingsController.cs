using BookingSystem.BUS;
using BookingSystem.DTO;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace BookingSystem.Web.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class BookingsController : ControllerBase
{
    private readonly BookingBUS _bus;

    public BookingsController(BookingBUS bus) => _bus = bus;

    private bool IsAdmin => User.IsInRole("admin");
    private string MyPhone => User.FindFirst("phone")?.Value ?? "";

    // Admin xem được mọi lịch; khách chỉ truy cập lịch của chính mình (so khớp số điện thoại)
    private bool CanAccess(BookingResponse b) => IsAdmin || b.CustomerPhone == MyPhone;

    private NotFoundObjectResult NotFoundBooking() => NotFound(new { error = "Không tìm thấy lịch đặt" });

    // GET api/bookings?phone=...&status=...&date=...
    [HttpGet]
    public async Task<ActionResult<List<BookingResponse>>> Search(
        [FromQuery] string? phone, [FromQuery] string? status, [FromQuery] string? date)
    {
        if (!IsAdmin) phone = MyPhone; // khách luôn bị giới hạn theo số điện thoại của mình
        return Ok(await _bus.SearchAsync(phone, status, date));
    }

    // GET api/bookings/1
    [HttpGet("{id:int}")]
    public async Task<ActionResult<BookingResponse>> GetById(int id)
    {
        var result = await _bus.GetByIdAsync(id);
        return result == null || !CanAccess(result) ? NotFoundBooking() : Ok(result);
    }

    // PUT api/bookings/1/reschedule
    [HttpPut("{id:int}/reschedule")]
    public async Task<ActionResult<BookingResponse>> Reschedule(int id, RescheduleRequest req)
    {
        var current = await _bus.GetByIdAsync(id);
        if (current == null || !CanAccess(current)) return NotFoundBooking();
        return Ok(await _bus.RescheduleAsync(id, req));
    }

    // PATCH api/bookings/1/cancel
    [HttpPatch("{id:int}/cancel")]
    public async Task<ActionResult<BookingResponse>> Cancel(int id)
    {
        var current = await _bus.GetByIdAsync(id);
        if (current == null || !CanAccess(current)) return NotFoundBooking();
        return Ok(await _bus.CancelAsync(id));
    }

    // PATCH api/bookings/1/status (chỉ admin)
    [Authorize(Roles = "admin")]
    [HttpPatch("{id:int}/status")]
    public async Task<ActionResult<BookingResponse>> UpdateStatus(int id, StatusRequest req) =>
        Ok(await _bus.UpdateStatusAsync(id, req));

    // POST api/bookings
    [HttpPost]
    public async Task<ActionResult<BookingResponse>> Create(BookingRequest req)
    {
        if (!IsAdmin)
        {
            // Khách chỉ đặt lịch cho chính mình, không cho giả mạo tên/số điện thoại
            req.CustomerName = User.FindFirst("name")?.Value ?? req.CustomerName;
            req.CustomerPhone = MyPhone;
        }
        var created = await _bus.CreateAsync(req);
        return CreatedAtAction(nameof(GetById), new { id = created.Id }, created);
    }
}