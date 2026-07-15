namespace Backend.DTO;
// Komentar da Komitujem
public class AddDeviceDTO
{
    public required DeviceType TypeOfDevice { get; set; }
    public string? CPU { get; set; }
    public string? GPU { get; set; }
    public  string? RAM { get; set; }
    public string? Storage { get; set; }
    public string? ConsoleName { get; set; }
    public AvailabilityStatus Availability { get; set; } = AvailabilityStatus.Availabile;
    public float PricePerHour { get; set; }
     public int? RoomID { get; set; }

}

public enum DeviceType
{
    PC = 2,
    Console = 5
}

public enum AvailabilityStatus
{
    Availabile = 3,
    InUse = 4,
    Maintenence = 6
}