using System.Security.Claims;
using System.Text;
using BookingSystem.DTO;
using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.IdentityModel.Tokens;

namespace BookingSystem.Web;

public class JwtTokenService
{
    public const string Issuer = "BookingSystem";
    public const string Audience = "BookingSystem";

    private readonly IConfiguration _config;

    public JwtTokenService(IConfiguration config) => _config = config;

    public string Create(UserInfo user)
    {
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_config["Jwt:Key"]!));
        var descriptor = new SecurityTokenDescriptor
        {
            Issuer = Issuer,
            Audience = Audience,
            Subject = new ClaimsIdentity(new[]
            {
                new Claim("sub", user.Id.ToString()),
                new Claim("username", user.Username),
                new Claim("name", user.FullName),
                new Claim("role", user.Role),
                new Claim("phone", user.Phone ?? "")
            }),
            Expires = DateTime.UtcNow.AddHours(8),
            SigningCredentials = new SigningCredentials(key, SecurityAlgorithms.HmacSha256)
        };
        return new JsonWebTokenHandler().CreateToken(descriptor);
    }
}