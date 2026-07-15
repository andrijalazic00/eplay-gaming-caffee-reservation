using System.ComponentModel.DataAnnotations;

namespace Backend.Models;

public class Session
{
    [Key]
    public int ID { get; set; }
    public DateTime TimeReservation { get; set; }
    public float TimeReserved { get; set; }
    public float Price { get; set; }

    //Foreign Keys
    public int? RoomReservedID { get; set; }
    public int? DeviceReservedID { get; set; }
    public int? UserReservedByID { get; set; }
    //Navigation Property   
    public Room? RoomReserved { get; set; }
    public Device? DeviceReserved { get; set; }
    public User? UserReservedBy { get; set; }
}