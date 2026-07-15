namespace Backend.DTO;

public class AddRoomDTO
{
    public required string Name { get; set;}
    public RoomAvailabilityStatus Availability { get; set; } = RoomAvailabilityStatus.Availabile;
    public float PricePerHour { get; set; }
}

public enum RoomAvailabilityStatus
{
    Availabile = 7,
    InUse = 8,
    Closed = 9
}