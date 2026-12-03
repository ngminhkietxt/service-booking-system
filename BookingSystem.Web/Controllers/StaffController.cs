using BookingSystem.BUS;
using BookingSystem.DTO;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace BookingSystem.Web.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "admin")]
public class StaffController : ControllerBase
{
    private readonly StaffBUS _bus;

    public StaffController(StaffBUS bus) => _bus = bus;

    // GET api/staff
    [AllowAnonymous]
    [HttpGet]
    public async Task<ActionResult<List<StaffResponse>>> GetAll() =>
        Ok(await _bus.GetAllAsync());

    // GET api/staff/1
    [AllowAnonymous]
    [HttpGet("{id:int}")]
    public async Task<ActionResult<StaffResponse>> GetById(int id)
    {
        var result = await _bus.GetByIdAsync(id);
        return result == null ? NotFound(new { error = "Không tìm thấy nhân viên" }) : Ok(result);
    }

    // POST api/staff
    [HttpPost]
    public async Task<ActionResult<StaffResponse>> Create(StaffRequest req)
    {
        var created = await _bus.CreateAsync(req);
        return CreatedAtAction(nameof(GetById), new { id = created.Id }, created);
    }

    // PUT api/staff/1
    [HttpPut("{id:int}")]
    public async Task<ActionResult<StaffResponse>> Update(int id, StaffRequest req)
    {
        var updated = await _bus.UpdateAsync(id, req);
        return updated == null ? NotFound(new { error = "Không tìm thấy nhân viên" }) : Ok(updated);
    }

    // DELETE api/staff/1
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id) =>
        await _bus.DeleteAsync(id)
            ? Ok(new { message = "Đã xóa nhân viên" })
            : NotFound(new { error = "Không tìm thấy nhân viên" });

    // GET api/staff/1/services
    [AllowAnonymous]
    [HttpGet("{id:int}/services")]
    public async Task<ActionResult<List<ServiceResponse>>> GetServices(int id) =>
       Ok(await _bus.GetServicesAsync(id));

    // PUT api/staff/1/services
    [HttpPut("{id:int}/services")]
    public async Task<ActionResult<List<ServiceResponse>>> AssignServices(int id, AssignServicesRequest req) =>
        Ok(await _bus.AssignServicesAsync(id, req));
}