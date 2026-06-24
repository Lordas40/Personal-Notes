import { Component, Output, EventEmitter, OnInit, Input } from '@angular/core'; 
import { DatePipe } from '@angular/common';
import { translations } from '../translations';

interface CalendarEvents {
  dateString: string;
  title: string;
  description: string;
}

@Component({
  selector: 'calendar',
  standalone: true,
  imports: [DatePipe],
  templateUrl: './calendar.html',
  styleUrl: './calendar.css'
})

export class Calendar implements OnInit {
  
  currentDate = new Date();
  daysInMonth: number[] = [];
  isDatePickerOpen = false;

  events: CalendarEvents[] = []; // masyvas kuriame saugomi ivykiai
  selectedDate: Date = new Date(); // Siuo metu parinkta diena

  isFirstPopupOpen = false; // issaugojimo langai
  isSecondPopupOpen = false; // issaugojimo langai
  tempDescription = ''; // Laikini kintamieji formu reiksmems saugot
  tempTitle = '';// Laikini kintamieji formu reiksmems saugot

  isViewPopupOpen = false;
  selectedEventToView: CalendarEvents | null = null;

  months = [
    'Sausis', 'Vasaris', 'Kovas', 'Balandis', 'Gegužė', 'Birželis',
    'Liepa', 'Rugpjūtis', 'Rugsėjis', 'Spalis', 'Lapkritis', 'Gruodis'
  ];

  get years(): number[] {
    let currentYear = this.currentDate.getFullYear();
    const yearsArr: number[] = [];

    for (let i = currentYear - 10; i <= currentYear + 20; i ++){
     yearsArr.push(i);
    }
    return yearsArr;
  }

  generateCalendar(){
    const year = this.currentDate.getFullYear();
    const month = this.currentDate.getMonth();
    // kiek dienu turi esamas menuo 0-toji sekanti menesio diena yra esamo menesio pabaiga
    const totalDays = new Date(year, month + 1, 0).getDate();

    // Uzpildyti su dienu skaiciais
    this.daysInMonth = Array.from({length: totalDays}, (_,i)=> i + 1);
  }
  
  ngOnInit(): void {
    this.generateCalendar();
  }
  // Gaudys app.html
  @Output() closeWindow = new EventEmitter<void>();

  onCloseClick() {
    this.closeWindow.emit();
  }

  toggleDatePicker() {
    this.isDatePickerOpen = !this.isDatePickerOpen;
  }

  selectMonth(monthIndex: number) {
    // Sukurti nauja data, islaikyti esamus metus bet pakeisti menesi
    this.currentDate = new Date(this.currentDate.getFullYear(), monthIndex, 1);
    this.generateCalendar(); // Atnaujinti tinklelio dienas
  }

  selectYear(year: number) {
    // Sukurti nauja data, islaikyti esamus metus bet pakeisti menesi
    this.currentDate = new Date(year, this.currentDate.getMonth(), 1);
    this.generateCalendar(); // Atnaujinti tinklelio dienas
  }

  goToToday() {
    this.currentDate = new Date();
    this.generateCalendar();
    this.isDatePickerOpen = false;
  }

  selectedDay(day: number){
    const clickedDate = new Date(this.currentDate.getFullYear(), this.currentDate.getMonth(), day);
    
    // Ar paspausta diena jau pasirinkta
    const isAlreadySelected = 
      this.selectedDate.getDate() === clickedDate.getDate() &&
      this.selectedDate.getMonth() === clickedDate.getMonth() &&
      this.selectedDate.getFullYear() === clickedDate.getFullYear();

    // Atnaujinti pasirinkta data
    this.selectedDate = clickedDate;

    if (isAlreadySelected) {
      // Jei paspausta ant svytincios datos atidaryti langa
      this.tempDescription = ''; 
      this.isFirstPopupOpen = true;
    } else {
      // Jei viena kart paspausta neatidaryti
      this.isFirstPopupOpen = false;
      this.isSecondPopupOpen = false;
    }
  }

  eventFilterMode: 'all' | 'selected' = 'all';

  get filteredEvents(): CalendarEvents[] {
  // Paversti data i teksta "YYYY-MM-DD" (palyginimui)
    if (this.eventFilterMode === 'selected') {
      const selectedStr = this.formatLocalDate(this.selectedDate);
      return this.events.filter(event => event.dateString === selectedStr);
    }
    // Grazinti visa masyva jei pasirinkta all
    return this.events;
  }
  
  toggleFilterMode() {
    this.eventFilterMode = this.eventFilterMode === 'all' ? 'selected' : 'all';
  }

  formatLocalDate(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  //  Issaugojant ivyki eiti i tvirtinimo langa
  goToSecondStep(descriptionText: string) {
    if (!descriptionText.trim()) return;
    this.tempDescription = descriptionText;
    this.tempTitle = ''; // Isvalyti pavadinima
    this.isFirstPopupOpen = false;
    this.isSecondPopupOpen = true;
  }
  // Iraso issaugojimo patvirtinimo langas
  confirmAndSaveEvent(titleText: string) {
    if (!titleText.trim() || titleText.length > 20) return;
    const dateStr = this.formatLocalDate(this.selectedDate);
    // Irasyti i masyva
    this.events.push({
      dateString: dateStr,
      title: titleText,
      description: this.tempDescription
    });
    this.updateBadgeCount();
    // Uzdaryti ir isvalyti
    this.isSecondPopupOpen = false;
  }
  // Iraso trinimas
  deleteEvent(index: number, event: Event) {
    event.stopPropagation(); // kad paspaudus Trinima nesuveiktu kiti paspaudimai
    // Iraso pasalinimas pagal jo vieta
    this.events.splice(index, 1);
    this.updateBadgeCount();
  }

  // Iraso kalendoriuje perziura
  viewEvent(eventItem: CalendarEvents) {
    this.selectedEventToView = eventItem;
    this.isViewPopupOpen = true;
  }

  // Iraso kalendoriuje perziura uzdarymas
  closeViewPopup() {
    this.isViewPopupOpen = false;
    this.selectedEventToView = null;
  }

  hasEvents(day: number): boolean {
    const dateStr = this.formatLocalDate(new Date(this.currentDate.getFullYear(), this.currentDate.getMonth(), day));
    return this.events.some(event => event.dateString === dateStr);
  }

  @Output() badgeCountChange = new EventEmitter<number>();
  @Output() upcomingCountChange = new EventEmitter<number>();
    // skaiciuoja ivykius kuriu data velesne arba siandien
  updateBadgeCount() {
    const today = new Date();
    const todayStr = this.formatLocalDate(today);

    // Data kuri bus po 2 dienu
    const maxUpcomingDate = new Date();
    maxUpcomingDate.setDate(today.getDate() + 2);
    const maxUpcomingStr = this.formatLocalDate(maxUpcomingDate);

    const incomingEvents = this.events.filter(e => e.dateString >= todayStr).length;
  
      // Issiusti skaiciu i App komponenta
    this.badgeCountChange.emit(incomingEvents);
    
    const upcomingEvents = this.events.filter(e => e.dateString >= todayStr && e.dateString <= maxUpcomingStr).length;
    this.upcomingCountChange.emit(upcomingEvents);
  }
  
  // =================== Vertimas ====================================
  @Input() currentLang: 'lt' | 'en' = 'lt';
  get t() {
    return translations[this.currentLang];
  }
}