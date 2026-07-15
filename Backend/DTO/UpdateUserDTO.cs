using Backend.Models;

namespace Backend.DTO;

public class UpdateUserDTO
{
    public required string Name { get; set;}
    public Role Role { get; set; }
}

public class UpdatePasswordDTO
{
    public required string Password { get; set; }
}