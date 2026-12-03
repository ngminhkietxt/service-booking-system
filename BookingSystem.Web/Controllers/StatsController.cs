using BookingSystem.BUS;
using BookingSystem.DTO;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace BookingSystem.Web.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "admin")]
public class StatsController : ControllerBase
{
    private readonly StatsBUS _bus;

    public StatsController(StatsBUS bus) => _bus = bus;

    // GET api/stats?from=2026-11-01&to=2026-11-30 (bỏ from/to thì thống kê tất cả)
    [HttpGet]
    public async Task<ActionResult<StatsResponse>> Get([FromQuery] string? from, [FromQuery] string? to) =>
        Ok(await _bus.GetAsync(from, to));
}