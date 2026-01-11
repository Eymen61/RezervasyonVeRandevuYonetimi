using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using RezervasyonAPI.Data;

[Route("api/[controller]")]
[ApiController]
public class ProvidersController : ControllerBase
{
    private readonly AppDbContext _context;

    public ProvidersController(AppDbContext context)
    {
        _context = context;
    }

    // TÜM HİZMET SAĞLAYICILARI LİSTELE (Kategori filtresi hizmetlere göre)
    [HttpGet]
    public async Task<IActionResult> GetAllProviders([FromQuery] string? category = null)
    {
        IQueryable<rezervasyonapi.Models.ServiceProvider> query = _context.ServiceProviders;

        // Kategori filtresi varsa, bu kategoride hizmeti olan sağlayıcıları getir
        if (!string.IsNullOrEmpty(category))
        {
            query = query.Where(p => p.Services.Any(s => s.Category == category && s.IsActive));
        }

        var providers = await query
            .Select(p => new
            {
                p.Id,
                p.BusinessName,
                p.FirstName,
                p.LastName,
                p.Email,
                p.PhoneNumber,
                p.Address,
                p.Description,
                p.AverageRating,
                ServiceCount = p.Services.Count(s => s.IsActive)
            })
            .ToListAsync();

        return Ok(providers);
    }

    // KATEGORİLERİ LİSTELE (Hizmetlerden unique kategoriler)
    [HttpGet("categories")]
    public async Task<IActionResult> GetCategories()
    {
        var categories = await _context.Services
            .Where(s => !string.IsNullOrEmpty(s.Category) && s.IsActive)
            .Select(s => s.Category)
            .Distinct()
            .OrderBy(c => c)
            .ToListAsync();

        return Ok(categories);
    }

    // TEK SAĞLAYICININ DETAYLARI
    [HttpGet("{id}")]
    public async Task<IActionResult> GetProviderById(int id)
    {
        var provider = await _context.ServiceProviders
            .Include(p => p.Services.Where(s => s.IsActive))
            .Where(p => p.Id == id)
            .Select(p => new
            {
                p.Id,
                p.BusinessName,
                p.FirstName,
                p.LastName,
                p.Email,
                p.PhoneNumber,
                p.Address,
                p.Description,
                p.AverageRating,
                Services = p.Services.Select(s => new
                {
                    s.Id,
                    s.Name,
                    s.Description,
                    s.Price,
                    s.DurationMinutes,
                    s.Category
                })
            })
            .FirstOrDefaultAsync();

        if (provider == null)
            return NotFound("Hizmet sağlayıcı bulunamadı.");

        return Ok(provider);
    }

    // SAĞLAYICININ HİZMETLERİ
    [HttpGet("{id}/services")]
    public async Task<IActionResult> GetProviderServices(int id)
    {
        var services = await _context.Services
            .Where(s => s.ServiceProviderId == id && s.IsActive)
            .Select(s => new
            {
                s.Id,
                s.Name,
                s.Description,
                s.Price,
                s.DurationMinutes,
                s.Category
            })
            .ToListAsync();

        return Ok(services);
    }
}
