using BookingSystem.BUS;
using BookingSystem.DTO;
using Microsoft.AspNetCore.Mvc;

namespace BookingSystem.Web.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AvailabilityController : ControllerBase
{
    private readonly AvailabilityBUS _bus;

    public AvailabilityController(AvailabilityBUS bus) => _bus = bus;

    // GET api/availability?serviceId=1&date=2026-11-28&staffId=1 (staffId có thể bỏ trống)
    [HttpGet]
    public async Task<ActionResult<AvailabilityResponse>> Get(
        [FromQuery] int serviceId, [FromQuery] string? date, [FromQuery] int? staffId) =>
        Ok(await _bus.GetAsync(serviceId, date, staffId));
}