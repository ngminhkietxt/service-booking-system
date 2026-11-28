using BookingSystem.BUS;
using BookingSystem.DTO;
using Microsoft.AspNetCore.Mvc;

namespace BookingSystem.Web.Controllers;

[ApiController]
[Route("api/[controller]")]
public class BookingsController : ControllerBase
{
    private readonly BookingBUS _bus;

    public BookingsController(BookingBUS bus) => _bus = bus;

    // GET api/bookings?phone=0912345678&status=completed&date=2026-11-28
    [HttpGet]
    public async Task<ActionResult<List<BookingResponse>>> Search(
        [FromQuery] string? phone, [FromQuery] string? status, [FromQuery] string? date) =>
        Ok(await _bus.SearchAsync(phone, status, date));

    // GET api/bookings/1
    [HttpGet("{id:int}")]
    public async Task<ActionResult<BookingResponse>> GetById(int id)
    {
        var result = await _bus.GetByIdAsync(id);
        return result == null ? NotFound(new { error = "Không tìm thấy lịch đặt" }) : Ok(result);
    }

    // PUT api/bookings/1/reschedule
    [HttpPut("{id:int}/reschedule")]
    public async Task<ActionResult<BookingResponse>> Reschedule(int id, RescheduleRequest req) =>
        Ok(await _bus.RescheduleAsync(id, req));

    // PATCH api/bookings/1/cancel
    [HttpPatch("{id:int}/cancel")]
    public async Task<ActionResult<BookingResponse>> Cancel(int id) =>
        Ok(await _bus.CancelAsync(id));

    // PATCH api/bookings/1/status
    [HttpPatch("{id:int}/status")]
    public async Task<ActionResult<BookingResponse>> UpdateStatus(int id, StatusRequest req) =>
        Ok(await _bus.UpdateStatusAsync(id, req));
    // POST api/bookings
    [HttpPost]
    public async Task<ActionResult<BookingResponse>> Create(BookingRequest req)
    {
        var created = await _bus.CreateAsync(req);
        return CreatedAtAction(nameof(GetById), new { id = created.Id }, created);
    }
}