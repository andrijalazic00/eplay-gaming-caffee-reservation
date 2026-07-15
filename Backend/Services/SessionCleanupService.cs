using Backend.Models;
using Microsoft.EntityFrameworkCore;

namespace Backend.Services;

public class SessionCleanupService : BackgroundService
{
    private readonly IServiceScopeFactory _scopeFactory;
    private readonly TimeSpan _interval = TimeSpan.FromMinutes(1);

    public SessionCleanupService(IServiceScopeFactory scopeFactory)
    {
        _scopeFactory = scopeFactory;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        while (!stoppingToken.IsCancellationRequested)
        {
            await CleanupExpiredSessions();
            await Task.Delay(_interval, stoppingToken);
        }
    }

    private async Task CleanupExpiredSessions()
    {
        using var scope = _scopeFactory.CreateScope();
        var context = scope.ServiceProvider.GetRequiredService<ePlayContext>();

        var now = DateTime.Now;

        var expiredSessions = await context.sessions
            .Where(s => s.TimeReservation.AddHours(s.TimeReserved) < now)
            .ToListAsync();

        if (expiredSessions.Any())
        {
            context.sessions.RemoveRange(expiredSessions);
            await context.SaveChangesAsync();
            Console.WriteLine($"[SessionCleanup] Deleted {expiredSessions.Count} expired session(s) at {now:HH:mm:ss}");
        }
    }
}