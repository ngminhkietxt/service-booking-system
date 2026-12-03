using BookingSystem.BUS;
using BookingSystem.DTO;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace BookingSystem.Web.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "admin")]
public class ServicesController : ControllerBase
{
    private readonly ServiceBUS _bus;

    public ServicesController(ServiceBUS bus) => _bus = bus;

    // GET api/services
    [AllowAnonymous]
    [HttpGet]
    public async Task<ActionResult<List<ServiceResponse>>> GetAll() =>
        Ok(await _bus.GetAllAsync());

    // GET api/services/1
    [AllowAnonymous]
    [HttpGet("{id:int}")]
    public async Task<ActionResult<ServiceResponse>> GetById(int id)
    {
        var result = await _bus.GetByIdAsync(id);
        return result == null ? NotFound(new { error = "Không tìm thấy dịch vụ" }) : Ok(result);
    }

    // POST api/services
    [HttpPost]
    public async Task<ActionResult<ServiceResponse>> Create(ServiceRequest req)
    {
        var created = await _bus.CreateAsync(req);
        return CreatedAtAction(nameof(GetById), new { id = created.Id }, created);
    }

    // PUT api/services/1
    [HttpPut("{id:int}")]
    public async Task<ActionResult<ServiceResponse>> Update(int id, ServiceRequest req)
    {
        var updated = await _bus.UpdateAsync(id, req);
        return updated == null ? NotFound(new { error = "Không tìm thấy dịch vụ" }) : Ok(updated);
    }

    // DELETE api/services/1
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id) =>
        await _bus.DeleteAsync(id)
            ? Ok(new { message = "Đã xóa dịch vụ" })
            : NotFound(new { error = "Không tìm thấy dịch vụ" });
}