using MathQuizApi.Data;
using MathQuizApi.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using System.ComponentModel.DataAnnotations;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;

[Route("api/[controller]")]
[ApiController]
public class AuthController : ControllerBase
{
    private readonly MathQuizDbContext _context;
    private readonly IConfiguration _configuration;

    public AuthController(MathQuizDbContext context, IConfiguration configuration)
    {
        _context = context;
        _configuration = configuration;
    }


    [HttpPost("register")]
    public async Task<IActionResult> Register([FromBody] RegisterRequest request)
    {

        if (string.IsNullOrEmpty(request.Username) || request.Username.Length < 2 || request.Username.Length > 50)
            return BadRequest(new { message = "Имя пользователя должно содержать от 2 до 50 символов." });

        if (string.IsNullOrEmpty(request.Email) || !new EmailAddressAttribute().IsValid(request.Email))
            return BadRequest(new { message = "Введите корректный email." });

        if (string.IsNullOrEmpty(request.Password) || request.Password.Length < 8 || request.Password.Length > 100 ||
            !System.Text.RegularExpressions.Regex.IsMatch(request.Password, @"^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*#?&]).+$"))
            return BadRequest(new { message = "Пароль должен содержать минимум 8 символов, включая буквы разных регистров (например, 'A' и 'a'), цифры и один из спецсимволов (@, #, $, %, *, !, ?, &)." });

        if (_context.Users.Any(u => u.Username == request.Username))
            return BadRequest(new { message = "Это имя пользователя уже занято." });

        if (_context.Users.Any(u => u.Email == request.Email))
            return BadRequest(new { message = "Этот email уже зарегистрирован." });

        var salt = GenerateSalt();
        var user = new User
        {
            Username = request.Username,
            Email = request.Email,
            Salt = salt,
            PasswordHash = HashPassword(request.Password, salt),
            LastScore = 0,
            BonusPoints = 0
        };

        _context.Users.Add(user);
        await _context.SaveChangesAsync();

        return Ok(new { message = "Пользователь успешно зарегистрирован" });
    }


    [HttpPost("login")]
    public async Task<IActionResult> Login([FromBody] LoginRequest request)
    {
        if (!ModelState.IsValid)
            return BadRequest(ModelState);

        var user = await _context.Users.FirstOrDefaultAsync(u => u.Username == request.Username);
        if (user == null)
            return Unauthorized("Invalid username or password.");

        if (user.LockoutEnd.HasValue && user.LockoutEnd > DateTime.UtcNow)
            return Unauthorized($"Account locked until {user.LockoutEnd.Value}.");

        var hashed = HashPassword(request.Password, user.Salt);
        if (user.PasswordHash != hashed)
        {
            user.FailedLoginAttempts++;
            if (user.FailedLoginAttempts >= 5)
            {
                user.LockoutEnd = DateTime.UtcNow.AddMinutes(10);
                user.FailedLoginAttempts = 0;
            }
            await _context.SaveChangesAsync();
            return Unauthorized("Неверное имя пользователя или пароль.");
        }


        user.FailedLoginAttempts = 0;
        user.LockoutEnd = null;
        await _context.SaveChangesAsync();

        var token = GenerateJwtToken(user);

        return Ok(new
        {
            token ,
            username = user.Username,
            email = user.Email,
            bonusPoints = user.BonusPoints,
            lastScore = user.LastScore
        });
    }


    [Authorize]
    [HttpGet("profile")]
    public async Task<IActionResult> GetProfile()
    {
        var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;

        if (string.IsNullOrEmpty(userId))
            return Unauthorized("User not found in token");

        var user = await _context.Users
            .FirstOrDefaultAsync(u => u.Id == int.Parse(userId));

        if (user == null)
            return NotFound("User not found");

        var userRank = await _context.Users
            .Where(u => u.BonusPoints > user.BonusPoints)
            .CountAsync() + 1;

        return Ok(new
        {
            user.Id,
            user.Username,
            user.Email,
            user.LastScore,
            user.BonusPoints,
            Rank = userRank
        });
    }


    private static string GenerateSalt()
    {
        byte[] saltBytes = new byte[16];
        using var rng = RandomNumberGenerator.Create();
        rng.GetBytes(saltBytes);
        return Convert.ToBase64String(saltBytes);
    }

    private static string HashPassword(string password, string salt)
    {
        using var pbkdf2 = new Rfc2898DeriveBytes(password, Convert.FromBase64String(salt), 100_000, HashAlgorithmName.SHA256);
        return Convert.ToBase64String(pbkdf2.GetBytes(32));
    }

    private string GenerateJwtToken(User user)
    {
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_configuration["Jwt:Key"]));
        var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);
        var claims = new[]
        {
            new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()),
            new Claim(ClaimTypes.Name, user.Username)
        };

        var token = new JwtSecurityToken(
            issuer: _configuration["Jwt:Issuer"],
            audience: _configuration["Jwt:Audience"],
            claims: claims,
            expires: DateTime.Now.AddHours(1),
            signingCredentials: creds);

        return new JwtSecurityTokenHandler().WriteToken(token);
    }
}

// ====== DTOs ======
public class RegisterRequest
{
    public string Username { get; set; }
    public string Email { get; set; }
    public string Password { get; set; }
}

public class LoginRequest
{
    [Required]
    public string Username { get; set; }

    [Required]
    public string Password { get; set; }
}


