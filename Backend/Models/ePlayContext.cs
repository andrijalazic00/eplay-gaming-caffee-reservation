using Microsoft.EntityFrameworkCore;

namespace Backend.Models;

public class ePlayContext : DbContext
{
    public ePlayContext(DbContextOptions<ePlayContext> options) : base(options)
    {
        
    }

    //vvvvv DbSet here! vvvvv
    public DbSet<User> users { get; set; }
    public DbSet<Room> rooms { get; set; }
    public DbSet<Device> devices { get; set; }
    public DbSet<Session> sessions { get; set; }
}