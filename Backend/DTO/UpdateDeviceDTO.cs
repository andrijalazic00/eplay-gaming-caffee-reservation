namespace Backend.DTO;
// Komentar da komitujem
public class UpdateDeviceDTO
{
    public string? CPU { get; set; }
    public string? GPU { get; set; }
    public  string? RAM { get; set; }
    public string? Storage { get; set; }
    public AvailabilityStatus Availability { get; set; } = AvailabilityStatus.Availabile;
    public float PricePerHour { get; set; }

}