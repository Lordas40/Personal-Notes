namespace NoteBook.BackEnd.Controllers;

using Microsoft.AspNetCore.Mvc;
using NoteBook.BackEnd.Models;

[ApiController]
[Route("api/[controller]")] // api/notes - Kelias

public class NotesController : ControllerBase
{
    //  Laikinas sarasas uzrasams saugoti atmintyje (static)
    private static readonly List<Note> Notes = new()
    {
        new Note { Title = "Pirmas užrašas", Content = "Sveiki atvykę į C# Back-End!", FolderName = "Bendra" }
    };

    // (GET: api/notes) - Gauti visus uzrasus
    [HttpGet]
    public ActionResult<IEnumerable<Note>> GetNotes()
    {
        return Ok(Notes);
    }

    // (POST: api/notes) - sukurti nauja uzrasa
    [HttpPost]
    public ActionResult<Note> CreateNote([FromBody] Note note)
    {
        // jei Front-End ID neatsiuntė sugeneruoti nauja id
        if (note.Id == Guid.Empty)
        {
            note.Id = Guid.NewGuid();
        }
        
        note.CreatedAt = DateTime.UtcNow;
        Notes.Add(note);
        
        return Ok(note);
    }

    // (DELETE: api/notes/{id}) - Istrinti uzrasa
    [HttpDelete("{id}")]
    public IActionResult DeleteNote(Guid id)
    {
        var note = Notes.Find(n => n.Id == id);
        if (note == null)
        {
            return NotFound(); // return 404 jei nerasta
        }

        Notes.Remove(note);
        return NoContent(); // return 204 jei istrinta sekmingai
    }
}