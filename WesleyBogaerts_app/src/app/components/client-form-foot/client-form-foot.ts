import { Component, computed, inject } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faCircleExclamation, faFloppyDisk, faUserPlus, faXmark } from '@fortawesome/free-solid-svg-icons';
import { ClientDraft } from '../../services/client-draft';

// De voet van het venster van een client: in het midden de knoppen Annuleren en Aanmaken (nieuwe client) of
// Opslaan (aanpassen), met in de vaste ruimte erboven de melding van de API (zie styles.css).
// De knop Aanmaken of Opslaan verstuurt het formulier waar deze voet in staat.
@Component({
  selector: 'app-client-form-foot',
  imports: [FaIconComponent],
  template: `
    <footer class="dialog-foot">
      <!-- De melding van de API: het element staat er altijd, zo verandert het venster niet van maat.
           Icoon en tekst staan samen in 1 span, zo blijft de spatie ertussen staan. -->
      <p class="message" role="status">
        @if (draft.errorMessage()) {
          <span><fa-icon [icon]="faCircleExclamation" /> {{ draft.errorMessage() }}</span>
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
    /* De melding van de API is altijd een fout: in de kleur van een fout */
    .message { color: var(--color-danger); }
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

  // Waarom de knop uit staat: wat verplicht is, met het wachtwoord erbij voor een nieuwe client
  requiredText = computed(() => {
    const fields = 'Voornaam, achternaam, een geldig e-mailadres en een company';
    return this.draft.editing() === null ? fields + ' en een wachtwoord van minstens 8 tekens zijn verplicht' : fields + ' zijn verplicht';
  });
}
