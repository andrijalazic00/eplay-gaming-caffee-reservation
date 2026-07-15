using System.ComponentModel.DataAnnotations;
// Komentar da komitujem
namespace Backend.Models;

public class Device
{
    [Key]
    public int ID { get; set; }
    public required DeviceType TypeOfDevice { get; set; }
    public string? CPU { get; set; }
    public string? GPU { get; set; }
    public string? RAM { get; set; }
    public required string Storage { get; set; }
    public string? ConsoleName { get; set; }
    public DeviceAvailabilityStatus Availability { get; set; } = DeviceAvailabilityStatus.Maintenence;
    public float PricePerHour { get; set; }


    //Foreign Keys
    public int? RoomID { get; set; }

    //Navigation Property
    public Room? InRoom { get; set; }
    public List<Session>? Sessions { get; set; } = [];

}

public enum DeviceType
{
    PC = 2,
    Console = 5
}

public enum DeviceAvailabilityStatus
{
    Availabile = 3,
    InUse = 4,
    Maintenence = 6
}