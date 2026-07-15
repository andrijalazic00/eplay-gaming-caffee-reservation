using Backend.Models;
using Backend.DTO;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
namespace Backend.Controllers;

[ApiController]
[Route("[controller]")]
public class UserController : ControllerBase
{
    private readonly ePlayContext _ePlayContext;

    public UserController(ePlayContext context)
    {
        _ePlayContext = context;
    }

    [HttpPost("AddUser")]
    public async Task<ActionResult> AddUser([FromBody] AddUserDTO addUserDTO)
    {
        if (addUserDTO == null)
        {
            return BadRequest("User was null");
        }
        try
        {
            var userToAdd = new User()
            {
                Name = addUserDTO.Name,
                Password = addUserDTO.Password,
                Role = (Models.Role)addUserDTO.Role
            };

            await _ePlayContext.users.AddAsync(userToAdd);
            await _ePlayContext.SaveChangesAsync();
            return Ok($"User by ID: {userToAdd.ID} added to database!");
        }
        catch
        {
            //TODO: Add Exception loggin here
            return Problem("Problem Occured Serverside");
        }
    }

    [HttpGet("FetchUser/{UserID}")]
    public async Task<ActionResult> FetchUser(int UserID)
    {
        try
        {
            var FetchedUser = await _ePlayContext.users.Where(p => p.ID == UserID).Select(s => new
            {
                s.ID,
                s.Name,
                s.Role
            }).FirstOrDefaultAsync();

            if (FetchedUser == null)
                return BadRequest("There are no users under that ID");
            return Ok(FetchedUser);
        }
        catch
        {
            return Problem("Problem Occured Serverside");
        }
    }

    [HttpGet("FetchAllUsers")]
    public async Task<ActionResult> FetchAllUsers()
    {
        try
        {
            var AllUsers = await _ePlayContext.users.Select(s => new
            {
                s.ID,
                s.Name,
                s.Role
            }).ToListAsync();

            return Ok(AllUsers);
        }
        catch
        {
            return Problem("Problem Occured Serverside");
        }
    }



    [HttpDelete("RemoveUser/{UserID}")]
    public async Task<ActionResult> RemoveUser(int UserID)
    {
        try
        {
            var FetchedUser = await _ePlayContext.users.Where(s => s.ID == UserID).FirstOrDefaultAsync();
            if (FetchedUser == null) return BadRequest("No such user has been found!");

            var UserSessions = await _ePlayContext.sessions.Where(d => d.UserReservedBy!.ID == UserID).ToListAsync();

            if (UserSessions != null)
                for (int i = 0; i < UserSessions.Count; i++)
                {
                    _ePlayContext.sessions.Remove(UserSessions[i]);
                }

            _ePlayContext.users.Remove(FetchedUser);
            await _ePlayContext.SaveChangesAsync();
            return Ok($"User by {FetchedUser.Name} has been removed from database");
        }
        catch
        {
            return Problem("Problem Occured Serverside");
        }
    }

    [HttpPut("UpdateUser/{UserID}")]
    public async Task<ActionResult> UpdateUser(int UserID, [FromBody] UpdateUserDTO updateUserDTO)
    {
        if (updateUserDTO == null)
            return BadRequest("User is null");
        try
        {
            var UserToUpdate = await _ePlayContext.users.FirstOrDefaultAsync(p => p.ID == UserID);
            if (UserToUpdate == null)
                return NotFound("User not found");
            UserToUpdate.Name = updateUserDTO.Name;
            UserToUpdate.Role = (Models.Role)updateUserDTO.Role;
            await _ePlayContext.SaveChangesAsync();
            return Ok($"User by ID: {UserToUpdate.ID} updated in database");
        }
        catch
        {
            return Problem("Problem Occured Serverside");
        }
    }


    [HttpGet("Login/{Username}/{Password}")]
    public async Task<ActionResult> Login(string Username, string Password)
    {
        try
        {
            var FetchedUser = await _ePlayContext.users.Where(p => p.Name == Username && p.Password == Password).Select(s => new
            {
                s.ID,
                s.Name,
                s.Role
            }).FirstOrDefaultAsync();

            if (FetchedUser == null)
                return BadRequest("There are no users under that Name or Password combination");
            return Ok(FetchedUser);
        }
        catch
        {
            return Problem("Problem Occured Serverside");
        }
    }

    [HttpPut("UpdatePassword/{UserID}")]
    public async Task<ActionResult> UpdatePassword(int UserID, [FromBody] UpdatePasswordDTO updatePasswordDTO)
    {
        if (updatePasswordDTO == null)
            return BadRequest("Data is null");
        try
        {
            var UserToUpdate = await _ePlayContext.users.FirstOrDefaultAsync(p => p.ID == UserID);
            if (UserToUpdate == null)
                return NotFound("User not found");
            UserToUpdate.Password = updatePasswordDTO.Password;
            await _ePlayContext.SaveChangesAsync();
            return Ok($"Password for user ID: {UserID} updated successfully");
        }
        catch
        {
            return Problem("Problem Occured Serverside");
        }
    }
}

