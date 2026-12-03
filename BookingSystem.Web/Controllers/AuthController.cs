using BookingSystem.BUS;
using BookingSystem.DTO;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace BookingSystem.Web.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly AuthBUS _bus;
    private readonly JwtTokenService _jwt;

    public AuthController(AuthBUS bus, JwtTokenService jwt)
    {
        _bus = bus;
        _jwt = jwt;
    }

    // POST api/auth/register
    [HttpPost("register")]
    public async Task<IActionResult> Register(RegisterRequest req) =>
        ToResponse(await _bus.RegisterAsync(req));

    // POST api/auth/login
    [HttpPost("login")]
    public async Task<IActionResult> Login(LoginRequest req) =>
        ToResponse(await _bus.LoginAsync(req));

    // GET api/auth/me (cần token)
    [Authorize]
    [HttpGet("me")]
    public ActionResult<UserInfo> Me() => Ok(new UserInfo
    {
        Id = int.Parse(User.FindFirst("sub")!.Value),
        Username = User.FindFirst("username")?.Value ?? "",
        FullName = User.FindFirst("name")?.Value ?? "",
        Role = User.FindFirst("role")?.Value ?? "",
        Phone = User.FindFirst("phone")?.Value
    });

    private IActionResult ToResponse(AuthResult r) =>
        r.Ok
            ? StatusCode(r.Status, new AuthResponse { Token = _jwt.Create(r.User!), User = r.User! })
            : StatusCode(r.Status, new { error = r.Error });
}