using System.ComponentModel.DataAnnotations;

namespace Backend.Models;

public class Room
{
    [Key]
    public int ID { get; set; }
    public required string Name { get; set; }
    public int NumberOfPCs { get; set; }
    public int NumberOfConsoles { get; set; }
    public int FreePCs { get; set; }
    public int FreeConsoles { get; set; }
    public RoomAvailabilityStatus Availability { get; set; } = RoomAvailabilityStatus.Availabile;
    public float PricePerHour { get; set; }
    

    //Navigation Properties
    public List<Session>? Sessions { get; set; } = [];
    public List<Device>? Devices { get; set; } = [];

    
}

public enum RoomAvailabilityStatus
{
    Availabile = 7,
    InUse = 8,
    Closed = 9
}