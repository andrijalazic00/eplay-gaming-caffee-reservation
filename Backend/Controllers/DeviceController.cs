using Microsoft.AspNetCore.Mvc;
namespace Backend.Controllers;
using Backend.Models;
using Backend.DTO;
using Microsoft.EntityFrameworkCore;

// Komentar da Komitujem

[ApiController]
[Route("[controller]")]
public class DeviceController : ControllerBase
{
    private readonly ePlayContext _ePlayContext;

    public DeviceController(ePlayContext context)
    {
        _ePlayContext = context;
    }

    [HttpPost("AddDevice")]
    public async Task<ActionResult> AddDevice([FromBody] AddDeviceDTO addDeviceDTO)
    {
        if (addDeviceDTO == null)
            return BadRequest("Device is null");


                if (addDeviceDTO.TypeOfDevice == DTO.DeviceType.PC)
        {
            if (string.IsNullOrWhiteSpace(addDeviceDTO.CPU) ||
                string.IsNullOrWhiteSpace(addDeviceDTO.RAM) )
                return BadRequest("PC devices require CPU, RAM.");
        }
                else if (addDeviceDTO.TypeOfDevice == DTO.DeviceType.Console)
        {
            if (string.IsNullOrWhiteSpace(addDeviceDTO.ConsoleName))
                return BadRequest("Console devices require a ConsoleName.");
        }



        try
        {
            var DeviceToAdd = new Device()
            {
                TypeOfDevice = (Models.DeviceType)addDeviceDTO.TypeOfDevice,
                CPU = addDeviceDTO.TypeOfDevice == DTO.DeviceType.PC ? addDeviceDTO.CPU : null,
                GPU = addDeviceDTO.TypeOfDevice == DTO.DeviceType.PC ?addDeviceDTO.GPU : null,
                RAM = addDeviceDTO.TypeOfDevice == DTO.DeviceType.PC ? addDeviceDTO.RAM : null,
                Storage = addDeviceDTO.Storage!,
                ConsoleName = addDeviceDTO.TypeOfDevice == DTO.DeviceType.Console ? addDeviceDTO.ConsoleName : null,
                Availability = (DeviceAvailabilityStatus)addDeviceDTO.Availability,
                PricePerHour = addDeviceDTO.PricePerHour,
                RoomID = addDeviceDTO.RoomID
            };

            await _ePlayContext.devices.AddAsync(DeviceToAdd);
            await _ePlayContext.SaveChangesAsync();

            if (addDeviceDTO.RoomID != null)
            {
                var room = await _ePlayContext.rooms.FirstOrDefaultAsync(r => r.ID == addDeviceDTO.RoomID);
                if (room != null)
                {
                    if (DeviceToAdd.TypeOfDevice == Models.DeviceType.PC)
                    { room.NumberOfPCs++; room.FreePCs++; }
                    else
                    { room.NumberOfConsoles++; room.FreeConsoles++; }
                    await _ePlayContext.SaveChangesAsync();
                }
            }

            return Ok($"Device by ID: {DeviceToAdd.ID} added to database");
        }
        catch
        {
            return Problem("Problem Occured Serverside");
        }
    }

    [HttpDelete("DeleteDevice/{DeviceID}")]
    public async Task<ActionResult> DeleteDevice(int DeviceID)
    {
        try
        {
            var DeviceToDelete = await _ePlayContext.devices.FirstOrDefaultAsync(p => p.ID == DeviceID);
            if (DeviceToDelete == null)
                return NotFound("Device not found");


            if (DeviceToDelete.RoomID != null)
            {
                var room = await _ePlayContext.rooms.FirstOrDefaultAsync(r => r.ID == DeviceToDelete.RoomID);
                if (room != null)
                {
                    bool isFree = DeviceToDelete.Availability == DeviceAvailabilityStatus.Availabile;
                    if (DeviceToDelete.TypeOfDevice == Models.DeviceType.PC)
                    {
                        room.NumberOfPCs--;
                        if (isFree) room.FreePCs--;
                    }
                    else
                    {
                        room.NumberOfConsoles--;
                        if (isFree) room.FreeConsoles--;
                    }
                }
            }

            _ePlayContext.devices.Remove(DeviceToDelete);
            await _ePlayContext.SaveChangesAsync();
            return Ok($"Device by ID: {DeviceToDelete.ID} deleted from database");
        }
        catch
        {
            return Problem("Problem Occured Serverside");
        }
    }

    [HttpGet("FetchDevice/{DeviceID}/{UserID}")]
    public async Task<ActionResult> FetchDevice(int DeviceID, int UserID)
    {
        try
        {
            var FetchingUser = await _ePlayContext.users.FirstOrDefaultAsync(p => p.ID == UserID);

            if (FetchingUser == null)
                return NotFound("User not found");

            else if (FetchingUser.Role == (Models.Role)100)
            {
                var FetchedDeviceAdmin = await _ePlayContext.devices.Where(p => p.ID == DeviceID).Select(s => new
                {
                    s.TypeOfDevice,
                    s.CPU,
                    s.RAM,
                    s.GPU,
                    s.Storage,
                    s.ConsoleName,
                    s.Availability,
                    s.PricePerHour,
                    Sessions = _ePlayContext.sessions.Where(sess => sess.ID == DeviceID).Select(sess => new
                    {
                        sess.ID,
                        sess.TimeReservation,
                        sess.UserReservedBy!.Name
                    }).ToList()
                }).FirstOrDefaultAsync();

                return Ok(FetchedDeviceAdmin);
            }
            var FetchedDevice = await _ePlayContext.devices.Where(p => p.ID == DeviceID).Select(s => new
            {
                s.TypeOfDevice,
                s.CPU,
                s.RAM,
                s.GPU,
                s.Storage,
                s.ConsoleName,
                s.Availability
            }).FirstOrDefaultAsync();

            return Ok(FetchedDevice);
        }
        catch
        {
            return Problem("Problem Occured Serverside");
        }
    }

    [HttpPut("UpdateDevice/{DeviceID}")]
    public async Task<ActionResult> UpdateDevice(int DeviceID, [FromBody] UpdateDeviceDTO updateDeviceDTO)
    {
        if (updateDeviceDTO == null)
            return BadRequest("Device is null");



        try
        {
            var DeviceToUpdate = await _ePlayContext.devices.FirstOrDefaultAsync(p => p.ID == DeviceID);
            if (DeviceToUpdate == null)
                return NotFound("Device not found");
                
            bool wasAvailable = DeviceToUpdate.Availability == DeviceAvailabilityStatus.Availabile;
            var newAvailability = (DeviceAvailabilityStatus)updateDeviceDTO.Availability;
            bool willBeAvailable = newAvailability == DeviceAvailabilityStatus.Availabile;

            var RoomOfDevice = await _ePlayContext.rooms.FirstOrDefaultAsync( r => r.ID == DeviceToUpdate.RoomID);
                if(RoomOfDevice!.Availability != Models.RoomAvailabilityStatus.Availabile)
                    return BadRequest(" Cant change device status in room thats occupied");

            
            if(DeviceToUpdate.TypeOfDevice == Models.DeviceType.PC)
            {              
            DeviceToUpdate.CPU = updateDeviceDTO.CPU;
            DeviceToUpdate.GPU = updateDeviceDTO.GPU;
            DeviceToUpdate.RAM = updateDeviceDTO.RAM;
            DeviceToUpdate.Storage = updateDeviceDTO.Storage!;
            DeviceToUpdate.Availability = (DeviceAvailabilityStatus)updateDeviceDTO.Availability;
            DeviceToUpdate.PricePerHour = updateDeviceDTO.PricePerHour;
            }
            else
            {
            DeviceToUpdate.Storage = updateDeviceDTO.Storage!;
            DeviceToUpdate.Availability = (DeviceAvailabilityStatus)updateDeviceDTO.Availability;
            DeviceToUpdate.PricePerHour = updateDeviceDTO.PricePerHour; 
            }

 
            if (wasAvailable != willBeAvailable && DeviceToUpdate.RoomID != null)
            {
                var room = await _ePlayContext.rooms.FirstOrDefaultAsync(r => r.ID == DeviceToUpdate.RoomID);
                if (room != null)
                {
                    if (DeviceToUpdate.TypeOfDevice == Models.DeviceType.PC)
                        room.FreePCs += willBeAvailable ? 1 : -1;
                    else
                        room.FreeConsoles += willBeAvailable ? 1 : -1;
                }
            }


            await _ePlayContext.SaveChangesAsync();
            return Ok($"Device by ID: {DeviceToUpdate.ID} updated in database");
        }
        catch
        {
            return Problem("Problem Occured Serverside");
        }
    }

    [HttpPut("SetDeviceStatus/{DeviceID}/{Status}")]
    public async Task<ActionResult> SetDeviceStatus(int DeviceID, int Status)
    {
        try
        {

            var DeviceToUpdate = await _ePlayContext.devices.FirstOrDefaultAsync(p => p.ID == DeviceID);
            if (DeviceToUpdate == null)
                return NotFound("Device not found");

            if (!Enum.IsDefined(typeof(DeviceAvailabilityStatus), Status))
                return BadRequest("Invalid status value");

            var newStatus = (DeviceAvailabilityStatus)Status;
            bool wasAvailable = DeviceToUpdate.Availability == DeviceAvailabilityStatus.Availabile;
            bool willBeAvailable = newStatus == DeviceAvailabilityStatus.Availabile;


            if (wasAvailable != willBeAvailable && DeviceToUpdate.RoomID != null)
            {
                var room = await _ePlayContext.rooms.FirstOrDefaultAsync(r => r.ID == DeviceToUpdate.RoomID);
                if (room != null)
                {
                    if (DeviceToUpdate.TypeOfDevice == Models.DeviceType.PC)
                        room.FreePCs += willBeAvailable ? 1 : -1;
                    else
                        room.FreeConsoles += willBeAvailable ? 1 : -1;
                }
            }


            DeviceToUpdate.Availability = (DeviceAvailabilityStatus)Status;
            await _ePlayContext.SaveChangesAsync();
            return Ok($"Device {DeviceToUpdate.ID} status updated to {DeviceToUpdate.Availability}");
        }
        catch
        {
            return Problem("Problem Occured Serverside");
        }
    }

    [HttpGet("FetchAllDevices")]
    public async Task<ActionResult> FetchAllDevices()
    {
        try
        {
            var FetchedDevices = await _ePlayContext.devices.Select(s => new
            {
                s.ID,
                s.TypeOfDevice,
                s.CPU,
                s.RAM,
                s.GPU,
                s.Storage,
                s.ConsoleName,
                s.Availability,
                s.RoomID,
                s.PricePerHour
            }).ToListAsync();
            return Ok(FetchedDevices);
        }
        catch
        {
            return Problem("Problem Occured Serverside");
        }
    }

    [HttpPost("AddDeviceToRoom/{RoomID}/{DeviceID}")]
    public async Task<ActionResult> AddDeviceToRoom(int RoomID, int DeviceID)
    {

        try
        {
            var DeviceFetch = await _ePlayContext.devices.Where(p => p.ID == DeviceID).FirstOrDefaultAsync();
            if (DeviceFetch == null || DeviceFetch.RoomID != null) return BadRequest("Device doesnt exist or its already occupied");
            var RoomFetch = await _ePlayContext.rooms.Where(d => d.ID == RoomID).FirstOrDefaultAsync();
            if (RoomFetch == null) return BadRequest("Room doesnt exist");

            DeviceFetch.InRoom = RoomFetch;
            if (DeviceFetch.TypeOfDevice == Models.DeviceType.PC)
            {
                RoomFetch.NumberOfPCs++;
                RoomFetch.FreePCs++;
            }
            else
            {
                RoomFetch.NumberOfConsoles++;
                RoomFetch.FreeConsoles++;
            }
            await _ePlayContext.SaveChangesAsync();
            return Ok($"Device {DeviceFetch.ID} has been added to room {RoomFetch.ID}");
        }
        catch
        {
            return Problem("Problem Occured Serverside");
        }
    }

    [HttpGet("FetchDevicesInRoom/{RoomID}")]
    public async Task<ActionResult> FetchDevicesInRoom(int RoomID)
    {
        try
        {
            var RoomFetch = await _ePlayContext.rooms.Where(d => d.ID == RoomID).FirstOrDefaultAsync();
            if (RoomFetch == null) return BadRequest("Room doesnt exist");
            var FetchedDevices = await _ePlayContext.devices.Where(d => d.RoomID == RoomID).Select(s => new
            {
                s.ID,
                s.TypeOfDevice,
                s.CPU,
                s.RAM,
                s.GPU,
                s.Storage,
                s.ConsoleName,
                s.Availability,
                s.PricePerHour
            }).ToListAsync();
            return Ok(FetchedDevices);
        }
        catch
        {
            return Problem("Problem Occured Serverside");
        }
    }
}