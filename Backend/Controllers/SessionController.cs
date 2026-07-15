using System.Reflection.Metadata.Ecma335;
using Microsoft.AspNetCore.Mvc;
namespace Backend.Controllers;

using Backend.Models;
using Backend.DTO;
using Microsoft.EntityFrameworkCore;

[ApiController]
[Route("[controller]")]
public class SessionController : ControllerBase
{


    private readonly ePlayContext _ePlayContext;

    public SessionController(ePlayContext context)
    {
        _ePlayContext = context;
    }

    [HttpPost("AddSessionForDevice/{UserID}/{DeviceID}/{ReserveDate}/{TimeReservation}")]
    public async Task<ActionResult> AddSessionForDevice(int UserID, int DeviceID, DateTime ReserveDate, float TimeReservation)
    {
        try
        {
            var findUser = await _ePlayContext.users.FirstOrDefaultAsync(p => p.ID == UserID);
            var findDevice = await _ePlayContext.devices.FirstOrDefaultAsync(p => p.ID == DeviceID);
            var findRoom = await _ePlayContext.rooms.FirstOrDefaultAsync(p => p.ID == findDevice!.RoomID);

            if (findUser == null)
                return NotFound("User not found");
            if (findDevice == null)
                return NotFound("Device not found");
            if (findRoom!.Availability == Models.RoomAvailabilityStatus.Closed)
                return BadRequest("Room is currently unavailable for reservation");
            if (findDevice.Availability == DeviceAvailabilityStatus.Maintenence)
                return BadRequest("Device is currently unavailable for reservation");

            var reservationStart = ReserveDate;
            var reservationEnd = ReserveDate.AddHours(TimeReservation);

            // Proveri da li postoji konflikt sa drugim rezervacijama istog uredjaja
            var deviceConflict = await _ePlayContext.sessions
            .Where(s => s.DeviceReserved != null && s.DeviceReserved.ID == DeviceID)
            .AnyAsync(s => s.TimeReservation < reservationEnd &&
            s.TimeReservation.AddHours(s.TimeReserved) > reservationStart);

            if (deviceConflict)
            {
                var conflictingSessions = await _ePlayContext.sessions
                    .Where(s => s.DeviceReserved != null && s.DeviceReserved.ID == DeviceID)
                    .OrderBy(s => s.TimeReservation)
                    .ToListAsync();

                var nextFree = conflictingSessions
                    .Where(s => s.TimeReservation.AddHours(s.TimeReserved) >= reservationStart)
                    .Select(s => s.TimeReservation.AddHours(s.TimeReserved))
                    .OrderBy(t => t)
                    .FirstOrDefault();

                return BadRequest($"Device is already reserved for that time. Next available: {nextFree:dd/MM/yyyy HH:mm}");
            }

            // Proveri da li je cela soba rezervisana u tom periodu
            var roomConflict = await _ePlayContext.sessions
            .Where(s => s.RoomReserved != null && s.RoomReserved.ID == findDevice.RoomID && s.DeviceReserved == null)
            .AnyAsync(s => s.TimeReservation < reservationEnd &&
            s.TimeReservation.AddHours(s.TimeReserved) > reservationStart);

            if (roomConflict)
            {
                var conflictingSessions = await _ePlayContext.sessions
                    .Where(s => s.RoomReserved != null && s.RoomReserved.ID == findDevice.RoomID && s.DeviceReserved == null)
                    .OrderBy(s => s.TimeReservation)
                    .ToListAsync();

                var nextFree = conflictingSessions
                    .Where(s => s.TimeReservation.AddHours(s.TimeReserved) >= reservationStart)
                    .Select(s => s.TimeReservation.AddHours(s.TimeReserved))
                    .OrderBy(t => t)
                    .FirstOrDefault();

                return BadRequest($"Room is reserved as a whole for that time. Next available: {nextFree:dd/MM/yyyy HH:mm}");
            }
            
            if( ReserveDate < DateTime.Now) return BadRequest("Unable to reserve from hours prior!");


            var sessionToAdd = new Session()
            {
                TimeReservation = ReserveDate,
                TimeReserved = TimeReservation,
                Price = findDevice.PricePerHour * TimeReservation,
                DeviceReserved = findDevice,
                UserReservedBy = findUser
            };

            await _ePlayContext.sessions.AddAsync(sessionToAdd);
            await _ePlayContext.SaveChangesAsync();
            return Ok("All good");
        }
        catch
        {
            return Problem("Problem Occured Serverside");
        }
    }


    [HttpDelete("DeleteSession/{SessionID}")]
    public async Task<ActionResult> DeleteSession(int SessionID)
    {
        try
        {
            var SessionToDelete = await _ePlayContext.sessions.FirstOrDefaultAsync(p => p.ID == SessionID);
            if (SessionToDelete == null)
                return NotFound("Session not found");

            _ePlayContext.sessions.Remove(SessionToDelete);
            await _ePlayContext.SaveChangesAsync();
            return Ok($"Session by ID: {SessionToDelete.ID} deleted from database");
        }
        catch
        {
            return Problem("Problem Occured Serverside");
        }
    }

    [HttpPost("AddSessionForRoom/{UserID}/{RoomID}/{TimeReservation}/{forWhen}")]
    public async Task<ActionResult> AddSessionForRoom(int UserID, int RoomID, float TimeReservation, DateTime forWhen)
    {
        try
        {
            var findUser = await _ePlayContext.users.FirstOrDefaultAsync(p => p.ID == UserID);
            var findRoom = await _ePlayContext.rooms.FirstOrDefaultAsync(p => p.ID == RoomID);

            if (findUser == null)
                return NotFound("User not found");
            if (findRoom == null)
                return NotFound("Room not found");
            if (findRoom.Availability == Models.RoomAvailabilityStatus.Closed)
                return BadRequest("Room is currently unavailable for reservation");

            var reservationStart = forWhen;
            var reservationEnd = forWhen.AddHours(TimeReservation);

            // Proveri da li je cela soba vec rezervisana u tom periodu
            var roomConflict = await _ePlayContext.sessions
            .Where(s => s.RoomReserved != null && s.RoomReserved.ID == RoomID && s.DeviceReserved == null)
            .AnyAsync(s => s.TimeReservation < reservationEnd &&
            s.TimeReservation.AddHours(s.TimeReserved) > reservationStart);

            if (roomConflict)
            {
                var conflictingSessions = await _ePlayContext.sessions
                    .Where(s => s.RoomReserved != null && s.RoomReserved.ID == RoomID && s.DeviceReserved == null)
                    .OrderBy(s => s.TimeReservation)
                    .ToListAsync();

                var nextFree = conflictingSessions
                    .Where(s => s.TimeReservation.AddHours(s.TimeReserved) >= reservationStart)
                    .Select(s => s.TimeReservation.AddHours(s.TimeReserved))
                    .OrderBy(t => t)
                    .FirstOrDefault();

                return BadRequest($"Room is already reserved for that time. Next available: {nextFree:dd/MM/yyyy HH:mm}");
            }

            // Proveri da li neki uredjaj u sobi ima rezervaciju u tom periodu
            var deviceConflict = await _ePlayContext.sessions
            .Where(s => s.DeviceReserved != null && s.DeviceReserved.RoomID == RoomID)
            .AnyAsync(s => s.TimeReservation < reservationEnd &&
            s.TimeReservation.AddHours(s.TimeReserved) > reservationStart);

            if (deviceConflict)
            {
                var conflictingSessions = await _ePlayContext.sessions
                    .Where(s => s.DeviceReserved != null && s.DeviceReserved.RoomID == RoomID)
                    .OrderBy(s => s.TimeReservation)
                    .ToListAsync();

                var nextFree = conflictingSessions
                    .Where(s => s.TimeReservation.AddHours(s.TimeReserved) >= reservationStart)
                    .Select(s => s.TimeReservation.AddHours(s.TimeReserved))
                    .OrderBy(t => t)
                    .FirstOrDefault();

                return BadRequest($"Devices in this room are already reserved. Next available: {nextFree:dd/MM/yyyy HH:mm}");
            }

            if( reservationStart < DateTime.Now) return BadRequest("Unable to reserve from hours prior!");

            var sessionToAdd = new Session()
            {
                TimeReservation = forWhen,
                TimeReserved = TimeReservation,
                Price = findRoom.PricePerHour * TimeReservation,
                RoomReserved = findRoom,
                UserReservedBy = findUser
            };

            await _ePlayContext.sessions.AddAsync(sessionToAdd);
            await _ePlayContext.SaveChangesAsync();
            return Ok("All good");
        }
        catch
        {
            return Problem("Problem Occured Serverside");
        }
    }

    [HttpGet("FetchSession/{SessionID}")]
    public async Task<ActionResult> FetchSession(int SessionID)
    {
        try
        {
            var FetchedSession = await _ePlayContext.sessions.Where(p => p.ID == SessionID).Select(s => new
            {
                s.ID,
                s.TimeReservation,
                s.TimeReserved,
                s.Price,
                DeviceReserved = s.DeviceReserved != null ? new
                {
                    s.DeviceReserved.ID,
                    s.DeviceReserved.TypeOfDevice
                } : null,
                RoomReserved = s.RoomReserved != null ? new
                {
                    s.RoomReserved.ID,
                    s.RoomReserved.Name
                } : null,
                UserReservedBy = new
                {
                    s.UserReservedBy!.ID,
                    s.UserReservedBy.Name
                }
            }).FirstOrDefaultAsync();
            return Ok(FetchedSession);
        }
        catch
        {
            return Problem("Problem Occured Serverside");
        }
    }

    [HttpGet("FetchAllSessions")]
    public async Task<ActionResult> FetchAllSessions()
    {
        try
        {
            var FetchedSessions = await _ePlayContext.sessions
                .Include(s => s.DeviceReserved)
                    .ThenInclude(d => d!.InRoom)
                .Include(s => s.RoomReserved)
                .Include(s => s.UserReservedBy).Select(s => new
                {
                    s.ID,
                    s.TimeReservation,
                    s.TimeReserved,
                    s.Price,
                    DeviceReserved = s.DeviceReserved != null ? new
                    {
                        s.DeviceReserved.ID,
                        s.DeviceReserved.TypeOfDevice,
                        Room = s.DeviceReserved.InRoom != null ? new
                        {
                            s.DeviceReserved.InRoom.ID,
                            s.DeviceReserved.InRoom.Name
                        } : null
                    } : null,
                    RoomReserved = s.RoomReserved != null ? new
                    {
                        s.RoomReserved.ID,
                        s.RoomReserved.Name
                    } : null,
                    UserReservedBy = new
                    {
                        s.UserReservedBy!.ID,
                        s.UserReservedBy.Name
                    }
                }).ToListAsync();
            return Ok(FetchedSessions);
        }
        catch
        {
            return Problem("Problem Occured Serverside");
        }
    }

    [HttpGet("FetchSessionsByUser/{UserID}")]
    public async Task<ActionResult> FetchSessionsByUser(int UserID)
    {
        try
        {
            var UserExists = await _ePlayContext.users.FirstOrDefaultAsync(p => p.ID == UserID);
            if (UserExists == null)
                return NotFound("User not found");

            var FetchedSessions = await _ePlayContext.sessions
                .Include(s => s.DeviceReserved)
                    .ThenInclude(d => d!.InRoom)
                .Include(s => s.RoomReserved)
                .Include(s => s.UserReservedBy)
                        .Where(s => s.UserReservedBy!.ID == UserID)
                        .Select(s => new
                        {
                            s.ID,
                            s.TimeReservation,
                            s.TimeReserved,
                            s.Price,
                            DeviceReserved = s.DeviceReserved != null ? new
                            {
                                s.DeviceReserved.ID,
                                s.DeviceReserved.TypeOfDevice,
                                Room = s.DeviceReserved.InRoom != null ? new
                                {
                                    s.DeviceReserved.InRoom.ID,
                                    s.DeviceReserved.InRoom.Name
                                } : null
                            } : null,

                            RoomReserved = s.RoomReserved != null ? new
                            {
                                s.RoomReserved.ID,
                                s.RoomReserved.Name
                            } : null
                        }).ToListAsync();
            return Ok(FetchedSessions);
        }
        catch
        {
            return Problem("Problem Occured Serverside");
        }
    }


}