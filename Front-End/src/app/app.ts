import { Component, HostListener, signal, inject, OnInit } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Calendar } from './komponentai/calendar/calendar';
import { FormsModule } from '@angular/forms';
import { translations } from './komponentai/translations';
import { NotesService } from './notes.service';

interface NoteImage {
  id: number;
  url: string;
  rotation: number;
  position: { x: number; y: number };
  isLocked: boolean;
  width: number;
  height: number;
  title: string;
}

interface Note {
  id?: string;
  title: string;
  folder: string;
  content: string;
  images?: NoteImage[]; // Pakeičiam vieną image į paveikslėlių masyvą
}

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Calendar, FormsModule],
  templateUrl: './app.html',
  styleUrl: './app.css',
})

export class App implements OnInit {
  private notesService = inject(NotesService);
  protected readonly title = signal('notebook');
  
  isSidebarOpen = true;
  folders: string[] = [];
  selectedFolder: string = ''; // Siuo momentu atidarytas aplankalo pavadinimas
  notes: Note[] = [];
  // Kintamieji kurie valdo atidaryta langaa
  activeNote: Note | null = null;
  isMaximized: boolean = false;

  isImageModalOpen = false;
  tempImageUrl: string | null = null;
  tempImageRotation = 0;
  protected isImageDragging = false;
  private imageDragOffset = { x: 0, y: 0 };
  private activeDraggingImageId: number | null = null;
  
  ngOnInit() {
    this.loadNotes();
  }

  loadNotes() {
    this.notesService.getNotes().subscribe({
      next: (data: any) => {
        this.notes = data.map((n: any) => {
          const folderName = n.folderName || 'Bendra';
          
          // prides aplankala jei dar nera sarase
          if (!this.folders.includes(folderName)) {
            this.folders.push(folderName);
          }

          return {
            id: n.id,
            title: n.title,
            content: n.content,
            folder: folderName,
            images: []
          };
        });
      },
      error: (err) => console.error('Klaida kraunant užrašus:', err)
    });
  }

// ==== Side List: (Start)=====
// Add Folders
  toggleSideBar(){
    this.isSidebarOpen = !this.isSidebarOpen;
  }
  addFolders(){
    const folderName = prompt(this.t.prompt_folderName);
    
    if(folderName && folderName.trim() !== ''){
      const trimmed = folderName.trim();
      this.folders.push(trimmed);

      this.selectedFolder = trimmed;
    }
  }

  selectFolder(folderName: string){ // Aplankalo sarase naudoti funkcija
    this.selectedFolder = folderName;
  }
  // Klasės viduje pridedame:
  calendarNotificationCount = 0;

  // Metodas, kuris pagaus naują skaičių iš kalendoriaus
  onBadgeUpdate(count: number) {
    this.calendarNotificationCount = count;
  }

// Delete folders
  delFolders(folderName: string){
    const folderToDel = prompt("Write DELETE to Delete Folder");
    if (folderToDel && folderToDel.trim() == 'DELETE') {
      
      // Surasti visus uzrasus kurie yra siame folderi
      const notesToDelete = this.notes.filter(note => note.folder === folderName);

      // Istrinti kekviena uzrasa
      notesToDelete.forEach(note => {
        if (note.id) {
          this.notesService.deleteNote(note.id).subscribe({
            error: (err) => console.error('Nepavyko ištrinti užrašo iš serverio:', err)
          });
        }
      });

      // Isvalyti vietinius masyvus 
      this.folders = this.folders.filter(f => f !== folderName);
      this.notes = this.notes.filter(note => note.folder !== folderName);

      if (this.selectedFolder === folderName) {
        this.selectedFolder = '';
        this.closeNote();
      }
    }
  }
  
  // ==== Side List: (End)=====
  // Add Notes
  notePosition = { x: 400, y: 100 };
  protected isDragging = false;
  private dragOffset = { x: 0, y: 0 };
  protected isAnimating = false;

  // Note Menu
  isMenuOpen = false;
  menuPosition = { x: 800, y: 100 }; // Near note window
  private isMenuDragging = false;
  private menuDragOffset = { x: 0, y: 0 };

  // Paveikslo dydzio keitimas
  protected isResizingImage = false;
  private activeResizingImageId: number | null = null;
  private imageResizeStartDims = { width: 0, height: 0, mouseX: 0, mouseY: 0 }; 

  // To start dragging - click on the top and drag
  startDrag(event: MouseEvent) {
    if (this.isMaximized) return; // If lang maximized no drag
  
    this.isDragging = true;
    this.dragOffset = {
      x: event.clientX - this.notePosition.x,
      y: event.clientY - this.notePosition.y
    };
  }
  // Follow mouse movment on screen
  @HostListener('document:mousemove', ['$event'])
  onDrag(event: MouseEvent) {
  if (this.isDragging) {
    this.notePosition = {
      x: event.clientX - this.dragOffset.x,
      y: event.clientY - this.dragOffset.y
    };
  }
  if (this.isMenuDragging) {
    this.menuPosition = {
      x: event.clientX - this.menuDragOffset.x,
      y: event.clientY - this.menuDragOffset.y
    };
  }
  // paveikslelio vilkimo dalis:
  if (this.isImageDragging && this.activeNote && this.activeNote.images && this.activeDraggingImageId) {
    const img = this.activeNote.images.find(i => i.id === this.activeDraggingImageId);
    if (img) {
    // Apskaiciuoti norima pozicija
      let newX = event.clientX - this.imageDragOffset.x;
      let newY = event.clientY - this.imageDragOffset.y;

    // Surasti turinio lauko elementa
    // Padidinto lango apribojimas kad paveikslas neislistu uz ribu
      if (newX < 0) newX = 0;
      if (newY < 0) newY = 0;

    // Apsaugota vietos
      img.position = { x: newX, y: newY };
    }
  }
  if (this.isResizingImage && this.activeNote?.images && this.activeResizingImageId) {
    const img = this.activeNote.images.find(i => i.id === this.activeResizingImageId);
    if (img) {
      // Peles poslinkis
      const deltaX = event.clientX - this.imageResizeStartDims.mouseX;
      const deltaY = event.clientY - this.imageResizeStartDims.mouseY;

      //  Atnaujinti dydi uzdentant min riba kad paveikslas neisnyktu
      img.width = Math.max(60, this.imageResizeStartDims.width + deltaX);
      img.height = Math.max(60, this.imageResizeStartDims.height + deltaY);
    }
  }
}
  
  // Stop dragging when not clicked
  @HostListener('document:mouseup')
  stopDrag() {
    this.isDragging = false;
    this.isMenuDragging = false;
    this.isImageDragging = false;
    this.activeDraggingImageId = null;
    this.isResizingImage = false;
    this.activeResizingImageId = null;
  }

  addNote() {
    const noteTitle = prompt(this.t.newNoteShort);
    if (noteTitle && noteTitle.trim() !== '' && this.selectedFolder) {
      const currentFolder = this.selectedFolder;
      const newNote = {
        title: noteTitle.trim(),
        content: '',
        folderName: currentFolder
      };

      // Siuncia i back end
      this.notesService.createNote(newNote as any).subscribe({
        next: (savedNote: any) => {
          // Kai serveris isaugo ikelia sukurta uzrasa i ekrana
          this.notes.push({
            id: savedNote.id,
            title: savedNote.title,
            content: savedNote.content,
            folder: savedNote.folderName || currentFolder,
            images: []
          });
        }
      });
    }
  }

  openNote(note: Note) { this.activeNote = note; }
  closeNote() { this.activeNote = null; this.isMaximized = false; }
  toggleMaximize() { 
    this.isAnimating = true;
    this.isMaximized = !this.isMaximized;
  
    // Po 200ms kai langas baigia plestis/susitraukti animacija  isjungiama
    setTimeout(() => {
      this.isAnimating = false;
    }, 200); }

    saveNote(id: string | undefined, currentText: string) {
      if (!id) return;
      const note = this.notes.find(n => n.id === id);
      if (note) {
       note.content = currentText;
      
        // Sukuriame objekta atnaujinimui
        const updatedNote = { id, title: note.title, content: currentText, folderName: note.folder };
      
        // Issaugo serveryje
        this.notesService.createNote(updatedNote as any).subscribe({
          next: () => alert(this.t.noteSaved),
          error: (err) => console.error('Nepavyko išsaugoti:', err)
        });
      }
    }

    deleteNote(id: string | undefined) {
      if (!id) return;
      const note = this.notes.find(n => n.id === id);
      if (!note) return;
    
      const confirmDelete = prompt(`${this.t.prompt_deleteNoteConfirm} ${note.title}`);
      if (confirmDelete !== note.title) {
        alert(this.t.alert_deleteIncorrect);
        return;
      }

      // Siuncia trynimo uzklausa pagal ID i C#
      this.notesService.deleteNote(id).subscribe({
        next: () => {
          this.notes = this.notes.filter(note => note.id !== id);
          if (this.activeNote && this.activeNote.id === id) {
            this.closeNote();
          }
        },
      error: (err) => console.error('Nepavyko ištrinti užrašo:', err)
      });
    }

    // Note menu function:
  startMenuDrag(event: MouseEvent) {
    this.isMenuDragging = true;
    this.menuDragOffset = {
      x: event.clientX - this.menuPosition.x,
      y: event.clientY - this.menuPosition.y
    };
  }
  // Pav ikelimo langas (is meniu)
  tempImageTitle = ''

  openImageLoader() {
    this.isImageModalOpen = true;
    this.tempImageUrl = null;
    this.tempImageRotation = 0;
    this.tempImageTitle = '';
  }
  // Apdoroja paveiksla/faila ir pavercia tekstiniu formatu (Base64)
  onFileSelected(event: Event) {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        this.tempImageUrl = reader.result as string;
        this.tempImageRotation = 0; // Resetuojam sukimą naujam failui
      };
      reader.readAsDataURL(file);
    }
  }
  // Pav pasukimo logika (90 laipsnių žingsniais)
  rotateImage(direction: 'left' | 'right') {
    if (direction === 'left') {
      this.tempImageRotation = (this.tempImageRotation - 90 + 360) % 360;
    } else {
      this.tempImageRotation = (this.tempImageRotation + 90) % 360;
    }
  }
  // Iraso paveiksla
  saveImageToNote() {
    if (this.activeNote && this.tempImageUrl) {
    // Jei uzrasas neturi pav masyvo sukurti tai
      if (!this.activeNote.images) {
        this.activeNote.images = [];
      }

      // Naujas paveikslo objektas (unikalus)
      const newImage: NoteImage = {
        id: Date.now(),
        url: this.tempImageUrl,
        rotation: this.tempImageRotation,
        position: { x: 40, y: 100 }, // Pradine vieta lange
        width: 180, 
        height: 140,
        isLocked: false,
        title: this.tempImageTitle.trim() || 'Paveikslėlis'
      };

      this.activeNote.images.push(newImage);
      this.closeImageLoader();
    }
  }
  // Paveikslo dydzio funkcija
  startImageResize(event: MouseEvent, img: NoteImage) {
    if (img.isLocked) return;
    event.stopPropagation();
    event.preventDefault(); // Apsaugo nuo teksto zymejimo problemu

    this.isResizingImage = true;
    this.activeResizingImageId = img.id;
  
    this.imageResizeStartDims = {
      width: img.width || 180,
      height: img.height || 140,
      mouseX: event.clientX,
      mouseY: event.clientY
    };
  }
  // Paveikslo lango uzdarymas
  closeImageLoader() {
    this.isImageModalOpen = false;
    this.tempImageUrl = null;
    this.tempImageRotation = 0;
  }

  startImageDrag(event: MouseEvent, img: NoteImage) {
    if (img.isLocked) return;
    event.stopPropagation();

    this.isImageDragging = true;
    this.activeDraggingImageId = img.id; // Velkamo pav Id

    this.imageDragOffset = {
      x: event.clientX - img.position.x,
      y: event.clientY - img.position.y
    };
  }
  // uzrakinimo atrakinimo perjungimas
  toggleImageLock(img: NoteImage, event: MouseEvent) {
    event.stopPropagation();
  img.isLocked = !img.isLocked;
  }
  // Paveikslo istrinimas
  removeImageFromNote(imgId: number, event: MouseEvent) {
    event.stopPropagation();
    if (this.activeNote && this.activeNote.images) {
      this.activeNote.images = this.activeNote.images.filter(i => i.id !== imgId);
    }
  }
  isCalendarOpen = false;
  ///================ Other buttons ======================== 
  calendarUpcomingCount = 0;
  openCalendar(){
    
    if(this.isCalendarOpen == false){
      this.isCalendarOpen = true;
    } else {
      this.isCalendarOpen = false
    }
  }
  closeCalendar(){
    this.isCalendarOpen = false
  }
// =================== Vertimas ====================================
  currentLang: 'lt' | 'en' = 'lt';
  // Getter - grazina kalbos zodzius
  get t() {
    return translations[this.currentLang];
  }
}
