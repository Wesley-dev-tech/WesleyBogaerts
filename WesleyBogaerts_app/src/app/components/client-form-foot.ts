import { Component, inject } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faCircleExclamation, faFloppyDisk, faUserPlus, faXmark } from '@fortawesome/free-solid-svg-icons';
import { ClientDraft } from '../services/client-draft';

// De voet van het venster van een client: links de melding van de API, rechts de knoppen Annuleren en
// Aanmaken (nieuwe client) of Opslaan (aanpassen). De knop Opslaan verstuurt het formulier waar deze voet in staat.
@Component({
  selector: 'app-client-form-foot',
  imports: [FaIconComponent],
  template: `
    <footer class="dialog-foot">
      <!-- De melding van de API: het element staat er altijd, zo verandert het venster niet van maat -->
      <p class="message" role="status">
        @if (draft.errorMessage()) {
          <fa-icon [icon]="faCircleExclamation" /> {{ draft.errorMessage() }}
        }
      </p>
      <button type="button" class="btn btn-outline" (click)="close()" [disabled]="draft.sending()"
              [title]="draft.sending() ? 'Bezig met opslaan' : 'Het venster sluiten zonder op te slaan'">
        <fa-icon [icon]="faXmark" /> Annuleren
      </button>
      <button type="submit" class="btn btn-primary" [disabled]="draft.clientForm().invalid() || draft.sending()"
              [title]="draft.sending() ? 'Bezig met opslaan' : draft.clientForm().invalid() ? requiredText() : ''">
        @if (draft.editing() === null) {
          <fa-icon [icon]="faUserPlus" /> Aanmaken
        } @else {
          <fa-icon [icon]="faFloppyDisk" /> Opslaan
        }
      </button>
    </footer>
  `,
  styles: [`
    /* De melding: icoon en tekst op 1 regel in de kleur van een fout, altijd 1 regel hoog */
    .dialog-foot .message {
      display: flex; align-items: center; gap: var(--space-2); min-height: calc(1.5 * var(--text-sm));
      margin-block: 0; color: var(--color-danger);
    }
    /* Gsm: de melding in het midden */
    @media (max-width: 767.98px) {
      .dialog-foot .message { justify-content: center; }
    }
  `]
})
export class ClientFormFoot {
  draft = inject(ClientDraft);

  faCircleExclamation = faCircleExclamation;
  faFloppyDisk = faFloppyDisk;
  faUserPlus = faUserPlus;
  faXmark = faXmark;

  // Het venster sluiten zonder op te slaan; tijdens het opslaan blijft het open
  close() {
    if (!this.draft.sending()) {
      this.draft.startNew();
    }
  }

  // Waarom de knop uit staat
  requiredText() {
    const fields = 'Voornaam, achternaam, een geldig e-mailadres en een company';
    return this.draft.editing() === null ? fields + ' en een wachtwoord van minstens 8 tekens zijn verplicht' : fields + ' zijn verplicht';
  }
}
