using System.ComponentModel.DataAnnotations;

namespace Backend.Models;

public class User
{
    [Key]
    public int ID { get; set; }

    [RegularExpression(@"^[0-9A-Za-z]{6,16}$")] //Regex for user name between 0-9 and a-Z length between 6 and 16 char
    public required string Name { get; set; }

    [RegularExpression(@"^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^\da-zA-Z]).{8,32}$")] // Regex for password
    // EXPLANATION: It can be anything in range od 0-9, a-z, A-Z can be 0 or more, and has to has at least one special Character
    public required string Password { get; set; }
    public Role Role { get; set; }
    
    // Navigation Properties
    public List<Session> Sessions { get; set; } = [];
}

public enum Role
{
    Admin = 100,
    Worker = 101,
    Customer = 102
}