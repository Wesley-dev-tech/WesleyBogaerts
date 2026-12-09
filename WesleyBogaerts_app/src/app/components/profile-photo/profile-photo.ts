import { Component, inject, signal } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faCamera, faCircleCheck, faCircleExclamation } from '@fortawesome/free-solid-svg-icons';
import { Auth } from '../../services/auth';

// De profielfoto in de kop van Mijn profiel: de foto (of de initialen als er nog geen is) en de knop om een
// foto te kiezen. Kies je een bestand, dan gaat het meteen naar de server (POST /me/avatar).
// De melding heeft een vaste plaats links van de foto: de kop verandert er niet door van maat.
@Component({
  selector: 'app-profile-photo',
  imports: [FaIconComponent],
  template: `
    <div class="photo">
      <span class="status" role="status" [class.error]="errorMessage()">
        @if (errorMessage()) { <fa-icon [icon]="faCircleExclamation" /> {{ errorMessage() }} }
        @else if (saved()) { <fa-icon [icon]="faCircleCheck" /> Je profielfoto is opgeslagen }
      </span>
      @if (auth.avatarUrl()) {
        <img [src]="auth.avatarUrl()" alt="Profielfoto" width="44" height="44" />
      } @else {
        <span class="initials" title="Je hebt nog geen profielfoto">{{ auth.initials() }}</span>
      }
      <!-- De knop is het label van het bestandsveld: klik je erop, dan opent het venster om een bestand te kiezen -->
      <label class="btn btn-primary" title="Een jpg, png of webp van hoogstens 2 MB">
        <fa-icon [icon]="faCamera" />
        @if (sending()) { Bezig met opslaan } @else { Profielfoto kiezen }
        <input type="file" accept="image/jpeg,image/png,image/webp" [disabled]="sending()" (change)="upload($event)" />
      </label>
    </div>
  `,
  styles: [`
    .photo { display: flex; align-items: center; gap: var(--space-3); }
    .status { display: inline-flex; align-items: center; gap: var(--space-2); min-height: 1.5rem; font-size: var(--text-sm); white-space: nowrap; }
    .status.error { color: var(--color-danger); }
    /* De foto en de initialen zijn even groot en rond. De initialen zijn enkel info: geen vlak, een dunne rand. */
    img, .initials { flex: none; width: 2.75rem; height: 2.75rem; border: 1px solid var(--color-line); border-radius: 50%; }
    img { object-fit: cover; }
    .initials { display: inline-flex; align-items: center; justify-content: center; font-weight: 700; }
    /* Het bestandsveld zelf is niet te zien: de knop errond doet het werk */
    label { position: relative; margin: 0; cursor: pointer; }
    input { position: absolute; width: 1px; height: 1px; opacity: 0; }
    /* Gsm: de melding op een eigen regel boven de foto en de knop, alles in het midden */
    @media (max-width: 767.98px) {
      .photo { flex-wrap: wrap; justify-content: center; }
      .status { flex-basis: 100%; justify-content: center; }
    }
  `]
})
export class ProfilePhoto {
  auth = inject(Auth);

  faCamera = faCamera;
  faCircleCheck = faCircleCheck;
  faCircleExclamation = faCircleExclamation;

  errorMessage = signal('');
  saved = signal(false);
  sending = signal(false);

  // Er is een bestand gekozen: nakijken of het niet te groot is en het dan naar de server sturen.
  // De server kijkt het type, de grootte en de inhoud van het bestand na, vandaar try/catch voor zijn foutmelding.
  async upload(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input.files === null || input.files.length === 0) {
      return;
    }
    const file = input.files[0];
    this.errorMessage.set('');
    this.saved.set(false);

    if (file.size > 2 * 1024 * 1024) {
      this.errorMessage.set('Kies een foto van hoogstens 2 MB');
      input.value = '';
      return;
    }

    this.sending.set(true);
    try {
      await this.auth.uploadAvatar(file);
      this.saved.set(true);
    } catch (error) {
      this.errorMessage.set((error as Error).message);
    }
    this.sending.set(false);
    input.value = '';   // zo kan je daarna hetzelfde bestand opnieuw kiezen
  }
}
