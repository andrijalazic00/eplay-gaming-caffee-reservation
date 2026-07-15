using Microsoft.AspNetCore.Mvc;
namespace Backend.Controllers;
using Backend.Models;
using Backend.DTO;
using Microsoft.EntityFrameworkCore;

[ApiController]
[Route("[controller]")]
public class RoomController : ControllerBase
{
    
    private readonly ePlayContext _ePlayContext;

    public RoomController(ePlayContext context)
    {
        _ePlayContext = context;
    }

    [HttpPost("AddRoom")]
    public async Task<ActionResult> AddRoom([FromBody] AddRoomDTO addRoomDTO)
    {
        if(addRoomDTO == null) 
            return BadRequest("Room is null");
        try
        {
            var roomToAdd = new Room()
            {
                Name = addRoomDTO.Name,
                Availability = (Models.RoomAvailabilityStatus)addRoomDTO.Availability,
                PricePerHour = addRoomDTO.PricePerHour
            };

            await _ePlayContext.rooms.AddAsync(roomToAdd);
            await _ePlayContext.SaveChangesAsync();
            return Ok($" Room by ID: {roomToAdd.ID} added to database!");
        }
        catch
        {
            return Problem("Problem Occured Serverside");
        }
    }

    [HttpDelete("DeleteRoom/{RoomID}")]
    public async Task<ActionResult> DeleteRoom(int RoomID)
    {
        try
        {
            var RoomToDelete = await _ePlayContext.rooms.FirstOrDefaultAsync(p => p.ID == RoomID);
            if (RoomToDelete == null)
                return NotFound("Room not found");

            _ePlayContext.rooms.Remove(RoomToDelete);
            await _ePlayContext.SaveChangesAsync();
            return Ok($"Room by ID: {RoomToDelete.ID} deleted from database");
        }
        catch
        {
            return Problem("Problem Occured Serverside");
        }
    }

    [HttpPut("SetRoomAvailability/{RoomID}/{UserID}/{status}")]
    public async Task<ActionResult> SetRoomAvailability(int RoomID, int UserID, int status)
    {
        try
        {
            var RequestingUser = await _ePlayContext.users.FirstOrDefaultAsync(p => p.ID == UserID);
            if (RequestingUser == null)
            return NotFound("User not found");

            if (RequestingUser.Role != Models.Role.Admin && RequestingUser.Role != Models.Role.Worker)
            return Unauthorized("Only Admin or Worker can change room availability");
            
            var RoomToUpdate = await _ePlayContext.rooms.FirstOrDefaultAsync(p => p.ID == RoomID);
            if (RoomToUpdate == null)
            return NotFound("Room not found");
            
            if (!Enum.IsDefined(typeof(Models.RoomAvailabilityStatus), status))
            return BadRequest("Invalid status value");
            
            RoomToUpdate.Availability = (Models.RoomAvailabilityStatus)status;
            await _ePlayContext.SaveChangesAsync();
            return Ok($"Room {RoomToUpdate.ID} availability updated to {RoomToUpdate.Availability}");
        }
        catch
        {
            return Problem("Problem Occured Serverside");
        }
    }

    [HttpPut("UpdateRoom/{RoomID}")]
    public async Task<ActionResult> UpdateRoom(int RoomID, [FromBody] AddRoomDTO updateRoomDTO)
    {
        if (updateRoomDTO == null)
        return BadRequest("Room is null");
        try
        {
            var RoomToUpdate = await _ePlayContext.rooms.FirstOrDefaultAsync(p => p.ID == RoomID);
            if (RoomToUpdate == null)
            return NotFound("Room not found");
            RoomToUpdate.Name = updateRoomDTO.Name;
            RoomToUpdate.Availability = (Models.RoomAvailabilityStatus)updateRoomDTO.Availability;
            RoomToUpdate.PricePerHour = updateRoomDTO.PricePerHour;

            var DevicesToUpdate = await _ePlayContext.devices.Where( d => d.RoomID == RoomID).ToListAsync();

            DeviceAvailabilityStatus newDeviceStatus = RoomToUpdate.Availability switch
            {
                Models.RoomAvailabilityStatus.Availabile => DeviceAvailabilityStatus.Availabile,
                Models.RoomAvailabilityStatus.Closed => DeviceAvailabilityStatus.Maintenence,
                Models.RoomAvailabilityStatus.InUse => DeviceAvailabilityStatus.InUse,
                _ => DeviceAvailabilityStatus.Maintenence
            };

            foreach( var device in DevicesToUpdate)
            {
                bool wasAvailable = device.Availability == DeviceAvailabilityStatus.Availabile;
                bool willBeAvailable = newDeviceStatus == DeviceAvailabilityStatus.Availabile;

                if(wasAvailable != willBeAvailable)
                {
                    if(device.TypeOfDevice == Models.DeviceType.PC)
                        RoomToUpdate.FreePCs += willBeAvailable ? 1 : -1;
                    else
                        RoomToUpdate.FreeConsoles += willBeAvailable ? 1 : -1;
                }

                device.Availability = newDeviceStatus;
            }

            await _ePlayContext.SaveChangesAsync();
            return Ok($"Room by ID: {RoomToUpdate.ID} updated in database");
        }
        catch
        {
            return Problem("Problem Occured Serverside");
        }
    }

    [HttpGet("FetchRoom/{RoomID}")]
    public async Task<ActionResult> FetchRoom(int RoomID)
    {
        try
        {
            var FetchedRoom = await _ePlayContext.rooms.Where( p => p.ID == RoomID).Select( s => new
            {
                s.Name,
                s.FreeConsoles,
                s.FreePCs,
                s.PricePerHour,
                s.Availability
            }).FirstOrDefaultAsync();
            return Ok(FetchedRoom);
        }
        catch
        {
            return Problem("Problem Occured Serverside");
        }
    }

    [HttpGet("FetchAllRooms")]
    public async Task<ActionResult> FetchAllRooms()
    {
        try
        {
            var FetchedRooms = await _ePlayContext.rooms.Select( s => new
            {
                s.ID,
                s.Name,
                s.FreeConsoles,
                s.FreePCs,
                s.PricePerHour,
                s.Availability
            }).ToListAsync();
            return Ok(FetchedRooms);
        }
        catch
        {
            return Problem("Problem Occured Serverside");
        }
    }
}