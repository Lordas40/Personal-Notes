namespace NoteBook.BackEnd.Controllers;

using Microsoft.AspNetCore.Mvc;
using NoteBook.BackEnd.Models;

[ApiController]
[Route("api/[controller]")] // api/events

public class EventsController : ControllerBase
{
    private static readonly List<CalendarEvent> Events = new()
    {
        new CalendarEvent { Title = "Projektas", Description = "Pradėtas Back-End!", DateString = "2026-06-23" }
    };

    [HttpGet]
    public ActionResult<IEnumerable<CalendarEvent>> GetEvents()
    {
        return Ok(Events);
    }

    [HttpPost]
    public ActionResult<CalendarEvent> CreateEvent([FromBody] CalendarEvent ev)
    {
        if (ev.Id == Guid.Empty) ev.Id = Guid.NewGuid();
        ev.CreatedAt = DateTime.UtcNow;
        Events.Add(ev);
        return Ok(ev);
    }

    [HttpDelete("{id}")]
    public IActionResult DeleteEvent(Guid id)
    {
        var ev = Events.Find(e => e.Id == id);
        if (ev == null) return NotFound();
        Events.Remove(ev);
        return NoContent();
    }
}