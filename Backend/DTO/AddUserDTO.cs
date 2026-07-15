using Backend.Models;

namespace Backend.DTO;

public class AddUserDTO
{
    public required string Name { get; set;}
    public required string Password { get; set; }
    public Role Role { get; set; }
}

public enum Role
{
    Admin = 100,
    Worker = 101,
    Customer = 102

}