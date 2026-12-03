using BookingSystem.BUS;
using BookingSystem.DTO;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace BookingSystem.Web.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "admin")]
public class ShiftsController : ControllerBase
{
    private readonly ShiftBUS _bus;

    public ShiftsController(ShiftBUS bus) => _bus = bus;

    // GET api/shifts?staffId=1&date=2026-11-27
    [HttpGet]
    public async Task<ActionResult<List<ShiftResponse>>> Get([FromQuery] int? staffId, [FromQuery] string? date) =>
        Ok(await _bus.GetAsync(staffId, date));

    // POST api/shifts
    [HttpPost]
    public async Task<ActionResult<ShiftResponse>> Create(ShiftRequest req)
    {
        var created = await _bus.CreateAsync(req);
        return StatusCode(201, created);
    }

    // DELETE api/shifts/1
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id) =>
        await _bus.DeleteAsync(id)
            ? Ok(new { message = "Đã xóa ca làm việc" })
            : NotFound(new { error = "Không tìm thấy ca làm việc" });
}