namespace NoteBook.BackEnd.Models;

public class Note
{
    public Guid Id { get; set; } = Guid.NewGuid(); // Sugeneruoti unikalu Id
    public string Title { get; set; } = string.Empty;
    public string Content { get; set; } = string.Empty;
    public string? FolderName { get; set; } // Gali buti null ( ? )
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}