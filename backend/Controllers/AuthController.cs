using BCrypt.Net; // Şifreleme için
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens; // JWT için
using rezervasyonapi.DTOs;
using rezervasyonapi.Models;
using System.IdentityModel.Tokens.Jwt; // JWT için
using System.Security.Claims; // Claim'ler için
using System.Text; // Encoding için
using RezervasyonAPI.Data;
using RezervasyonAPI.Services;

[Route("api/[controller]")]
[ApiController]
public class AuthController : ControllerBase
{
    private readonly AppDbContext _context; // DbContext adınız neyse onu yazın
    private readonly IConfiguration _configuration;
    private readonly IEmailService _emailService;

    public AuthController(AppDbContext context, IConfiguration configuration, IEmailService emailService)
    {
        _context = context;
        _configuration = configuration;
        _emailService = emailService;
    }

    // POST: api/auth/register/customer
    [HttpPost("register/customer")]
    public async Task<IActionResult> RegisterCustomer([FromBody] CustomerRegisterDto request)
    {
        // Email'i normalize et (küçük harfe çevir)
        var normalizedEmail = request.Email.Trim().ToLower();
        
        // 1. Email kontrolü: Bu email ile daha önce kayıt olunmuş mu? (Tüm kullanıcılarda kontrol et)
        if (await _context.Users.AnyAsync(u => u.Email.ToLower() == normalizedEmail))
        {
            return BadRequest("Bu e-posta adresi zaten kullanımda.");
        }

        // 2. Şifre Hashleme (Güvenlik)
        string passwordHash = BCrypt.Net.BCrypt.HashPassword(request.Password);

        // 3. Müşteri Nesnesini Oluşturma
        var newCustomer = new Customer
        {
            FirstName = request.FirstName,
            LastName = request.LastName,
            Email = normalizedEmail,
            PhoneNumber = request.PhoneNumber,
            PasswordHash = passwordHash, // Hashlenmiş şifreyi kaydediyoruz
            Role = UserRole.Customer,
            CreatedDate = DateTimeOffset.UtcNow,
            IsActive = true
        };

        _context.Customers.Add(newCustomer);
        await _context.SaveChangesAsync();

        // Hoşgeldin e-postası gönder (arka planda, hata olsa bile devam et)
        _ = _emailService.SendWelcomeEmailAsync(request.Email, request.FirstName, isProvider: false);

        return Ok(new { message = "Kayıt başarıyla oluşturuldu." });
    }

    // POST: api/auth/login
    [HttpPost("login")]
    public async Task<IActionResult> Login([FromBody] LoginDto request)
    {
        // Email'i normalize et
        var normalizedEmail = request.Email?.Trim().ToLower();
        
        if (string.IsNullOrEmpty(normalizedEmail) || string.IsNullOrEmpty(request.Password))
        {
            return Unauthorized("E-posta ve şifre gereklidir.");
        }

        // 1. Kullanıcıyı Bul (Hem Customer hem ServiceProvider tablosuna bakılabilir)
        var user = await _context.Users.FirstOrDefaultAsync(u => u.Email.ToLower() == normalizedEmail);

        if (user == null)
        {
            return Unauthorized("E-posta veya şifre hatalı.");
        }

        // Hesabın aktif olup olmadığını kontrol et
        if (!user.IsActive)
        {
            return Unauthorized("Bu hesap devre dışı bırakılmış.");
        }

        // 2. Şifre Doğrulama
        bool isPasswordValid = false;
        try
        {
            isPasswordValid = BCrypt.Net.BCrypt.Verify(request.Password, user.PasswordHash);
        }
        catch
        {
            return Unauthorized("E-posta veya şifre hatalı.");
        }

        if (!isPasswordValid)
        {
            return Unauthorized("E-posta veya şifre hatalı.");
        }

        // 3. Token Üretme
        string token = CreateToken(user);

        return Ok(new { token = token, userId = user.Id, role = user.Role.ToString() });
    }
    [HttpPost("register/provider")]
    public async Task<IActionResult> RegisterProvider([FromBody] ProviderRegisterDto request)
    {
        // Email'i normalize et (küçük harfe çevir)
        var normalizedEmail = request.Email.Trim().ToLower();
        
        if (await _context.Users.AnyAsync(u => u.Email.ToLower() == normalizedEmail))
        {
            return BadRequest("Bu e-posta adresi zaten kullanımda.");
        }

        string passwordHash = BCrypt.Net.BCrypt.HashPassword(request.Password);

        // Dikkat: Burada 'ServiceProvider' modelini kullanıyoruz
        var newProvider = new rezervasyonapi.Models.ServiceProvider
        {
            FirstName = request.FirstName,
            LastName = request.LastName,
            Email = normalizedEmail,
            PhoneNumber = request.PhoneNumber,
            BusinessName = request.BusinessName,
            Address = request.Address,
            PasswordHash = passwordHash,
            Role = UserRole.ServiceProvider, // Rolü Sağlayıcı yaptık
            CreatedDate = DateTimeOffset.UtcNow,
            IsActive = true
        };

        _context.ServiceProviders.Add(newProvider);
        await _context.SaveChangesAsync();

        // Hoşgeldin e-postası gönder (arka planda, hata olsa bile devam et)
        _ = _emailService.SendWelcomeEmailAsync(request.Email, request.FirstName, isProvider: true);

        return Ok(new { message = "Hizmet Sağlayıcı kaydı başarıyla oluşturuldu." });
    }
    // JWT Token Üretici Yardımcı Metot
    private string CreateToken(ApplicationUser user)
    {
        var claims = new List<Claim>
        {
            new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()),
            new Claim(ClaimTypes.Email, user.Email),
            new Claim(ClaimTypes.Role, user.Role.ToString()) // Rol tabanlı yetkilendirme için önemli
        };

        // appsettings.json dosyasından gizli anahtarı alıyoruz
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_configuration.GetSection("Jwt:Key").Value!));

        var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha512Signature);

        var token = new JwtSecurityToken(
            claims: claims,
            expires: DateTime.Now.AddDays(1), // Token 1 gün geçerli
            signingCredentials: creds
        );

        var jwtHandler = new JwtSecurityTokenHandler();
        return jwtHandler.WriteToken(token);
    }

    // DEBUG: Kullanıcıları listele (sadece geliştirme için, production'da silinmeli)
    [HttpGet("debug/users")]
    public async Task<IActionResult> DebugUsers()
    {
        var users = await _context.Users.Select(u => new 
        { 
            u.Id, 
            u.Email, 
            u.FirstName,
            u.Role,
            u.IsActive,
            PasswordHashLength = u.PasswordHash != null ? u.PasswordHash.Length : 0,
            PasswordHashStart = u.PasswordHash != null ? u.PasswordHash.Substring(0, Math.Min(10, u.PasswordHash.Length)) : "null"
        }).ToListAsync();
        
        return Ok(users);
    }

    // DEBUG: Eski kullanıcıların şifrelerini düzelt (sadece geliştirme için)
    [HttpPost("debug/fix-passwords")]
    public async Task<IActionResult> FixPasswords()
    {
        var users = await _context.Users.ToListAsync();
        int fixedCount = 0;

        foreach (var user in users)
        {
            // BCrypt hash'leri "$2" ile başlar, başlamayanları düzelt
            if (user.PasswordHash == null || !user.PasswordHash.StartsWith("$2"))
            {
                // Varsayılan şifre olarak "123456" atıyoruz
                user.PasswordHash = BCrypt.Net.BCrypt.HashPassword("123456");
                fixedCount++;
            }
        }

        await _context.SaveChangesAsync();
        return Ok(new { message = $"{fixedCount} kullanıcının şifresi '123456' olarak sıfırlandı." });
    }

    // Şifre sıfırlama (email ile)
    [HttpPost("reset-password")]
    public async Task<IActionResult> ResetPassword([FromBody] ResetPasswordDto request)
    {
        var normalizedEmail = request.Email?.Trim().ToLower();
        
        if (string.IsNullOrEmpty(normalizedEmail))
        {
            return BadRequest("E-posta adresi gereklidir.");
        }

        var user = await _context.Users.FirstOrDefaultAsync(u => u.Email.ToLower() == normalizedEmail);
        
        if (user == null)
        {
            // Güvenlik için kullanıcı bulunamadı demiyoruz
            return Ok(new { message = "Eğer bu e-posta kayıtlıysa, şifreniz sıfırlandı." });
        }

        // Yeni şifreyi hashle ve kaydet
        user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.NewPassword);
        await _context.SaveChangesAsync();

        return Ok(new { message = "Şifreniz başarıyla güncellendi." });
    }
}