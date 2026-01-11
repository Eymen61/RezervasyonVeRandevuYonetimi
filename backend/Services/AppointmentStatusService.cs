using Microsoft.EntityFrameworkCore;
using rezervasyonapi.Models;
using RezervasyonAPI.Data;

namespace RezervasyonAPI.Services
{
    /// <summary>
    /// Tarihi geçen randevuları otomatik olarak "Tamamlandı" durumuna çeviren background service
    /// </summary>
    public class AppointmentStatusService : BackgroundService
    {
        private readonly IServiceProvider _serviceProvider;
        private readonly ILogger<AppointmentStatusService> _logger;
        private readonly TimeSpan _checkInterval = TimeSpan.FromMinutes(5); // Her 5 dakikada bir kontrol

        public AppointmentStatusService(IServiceProvider serviceProvider, ILogger<AppointmentStatusService> logger)
        {
            _serviceProvider = serviceProvider;
            _logger = logger;
        }

        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        {
            _logger.LogInformation("🕐 Randevu Durum Servisi başlatıldı.");

            while (!stoppingToken.IsCancellationRequested)
            {
                try
                {
                    await UpdateExpiredAppointments();
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "❌ Randevu durumları güncellenirken hata oluştu.");
                }

                await Task.Delay(_checkInterval, stoppingToken);
            }
        }

        private async Task UpdateExpiredAppointments()
        {
            using var scope = _serviceProvider.CreateScope();
            var dbContext = scope.ServiceProvider.GetRequiredService<AppDbContext>();

            // Türkiye saat diliminde şu anki zamanı al
            var turkeyZone = TimeZoneInfo.FindSystemTimeZoneById("Turkey Standard Time");
            var nowInTurkey = TimeZoneInfo.ConvertTimeFromUtc(DateTime.UtcNow, turkeyZone);
            var nowUtc = DateTime.UtcNow;

            // Bitiş zamanı geçmiş ve hala Pending veya Confirmed durumunda olan randevuları bul
            // EndTime UTC olarak saklandığı için UTC ile karşılaştır
            var expiredAppointments = await dbContext.Appointments
                .Where(a => a.EndTime < nowUtc && 
                           (a.Status == AppointmentStatus.Pending || a.Status == AppointmentStatus.Confirmed))
                .ToListAsync();

            if (expiredAppointments.Any())
            {
                foreach (var appointment in expiredAppointments)
                {
                    appointment.Status = AppointmentStatus.Completed;
                    appointment.UpdatedDate = DateTimeOffset.UtcNow;
                }

                await dbContext.SaveChangesAsync();
                
                _logger.LogInformation("✅ {Count} adet geçmiş randevu 'Tamamlandı' olarak güncellendi.", expiredAppointments.Count);
            }
        }

        public override async Task StopAsync(CancellationToken stoppingToken)
        {
            _logger.LogInformation("🛑 Randevu Durum Servisi durduruluyor...");
            await base.StopAsync(stoppingToken);
        }
    }
}
