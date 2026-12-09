import { Injectable, signal } from '@angular/core';

// Houdt bij of het venster Mijn profiel open staat. De kop van de app opent het, het venster sluit zichzelf.
@Injectable({ providedIn: 'root' })
export class ProfileDialogState {
  // true: het venster staat open boven de pagina
  open = signal(false);

  // Het venster openen
  show() {
    this.open.set(true);
  }

  // Het venster sluiten
  close() {
    this.open.set(false);
  }
}
