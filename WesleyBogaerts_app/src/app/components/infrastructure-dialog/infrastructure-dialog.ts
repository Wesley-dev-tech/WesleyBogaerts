import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faCircleExclamation, faPlus, faXmark } from '@fortawesome/free-solid-svg-icons';
import { InfrastructureView } from '../../services/infrastructure-view';
import { InfrastructureDraft } from '../../services/infrastructure-draft';
import { InfrastructureDialogFields } from '../infrastructure-dialog-fields/infrastructure-dialog-fields';

// Het venster boven de lijst om een datacenter, zaal, serverruimte of company toe te voegen.
// De kop zegt wat je toevoegt, in het midden staan de velden, onderaan in het midden Annuleren en Toevoegen
// met erboven de melding van de API (bv. "Er bestaat al een company met deze naam").
// Het venster sluit met Sluiten, Annuleren, de toets Escape en na het toevoegen. De lijst erachter verandert niet.
@Component({
  selector: 'app-infrastructure-dialog',
  imports: [FaIconComponent, InfrastructureDialogFields],
  template: `
    <div class="overlay">
      <form class="dialog small" role="dialog" aria-modal="true" aria-labelledby="infrastructure-dialog-title"
            (submit)="save($event)" novalidate>
        <header class="dialog-head">
          <h2 id="infrastructure-dialog-title">{{ title() }}</h2>
          <button type="button" class="btn btn-outline" (click)="close()" [disabled]="sending()"
                  [title]="sending() ? 'Bezig met toevoegen' : 'Het venster sluiten'">
            <fa-icon [icon]="faXmark" /> Sluiten
          </button>
        </header>

        <div class="dialog-body">
          <app-infrastructure-dialog-fields />
        </div>

        <footer class="dialog-foot">
          <!-- De melding van de API: het element staat er altijd, zo verandert het venster niet van maat -->
          <p class="message" role="status">
            @if (errorMessage()) {
              <fa-icon [icon]="faCircleExclamation" /> {{ errorMessage() }}
            }
          </p>
          <button type="button" class="btn btn-outline" (click)="close()" [disabled]="sending()"
                  [title]="sending() ? 'Bezig met toevoegen' : 'Het venster sluiten zonder toe te voegen'">
            <fa-icon [icon]="faXmark" /> Annuleren
          </button>
          <button type="submit" class="btn btn-primary" [disabled]="draft.draftForm().invalid() || sending()"
                  [title]="sending() ? 'Bezig met toevoegen' : draft.draftForm().invalid() ? 'Vul eerst alle velden in' : ''">
            <fa-icon [icon]="faPlus" /> Toevoegen
          </button>
        </footer>
      </form>
    </div>
  `,
  styles: [`
    /* Onder de laatste rij velden blijft de vaste ruimte voor een fout, met wat extra zodat de fout niet tegen de lijn van de voet staat */
    .dialog-body { padding-block: var(--field-gap) calc(var(--field-gap) + var(--space-1)); }
    app-infrastructure-dialog-fields { display: block; }
    /* De melding in de kleur van een fout, met wat ruimte tussen het icoon en de tekst (de plaats staat in styles.css) */
    .dialog-foot .message { gap: var(--space-2); color: var(--color-danger); }
  `]
})
export class InfrastructureDialog implements OnInit, OnDestroy {
  private view = inject(InfrastructureView);
  draft = inject(InfrastructureDraft);

  sending = signal(false);      // true: de vraag naar de server loopt nog
  errorMessage = signal('');    // de melding van de API, boven de knoppen in de voet

  // De titel van het venster, bv. "Nieuw datacenter"
  title = computed(() => this.view.tabs.find(item => item.key === this.draft.kind())?.add ?? '');

  faCircleExclamation = faCircleExclamation;
  faPlus = faPlus;
  faXmark = faXmark;

  // Een pijlfunctie als veld, zodat removeEventListener dezelfde functie terugvindt: Escape sluit het venster
  private onKey = (event: KeyboardEvent) => {
    if (event.key === 'Escape') {
      this.close();
    }
  };

  // Zolang het venster open staat, luisteren we naar de toets Escape
  ngOnInit() {
    document.addEventListener('keydown', this.onKey);
  }

  // Het venster is weg: niet meer luisteren naar Escape
  ngOnDestroy() {
    document.removeEventListener('keydown', this.onKey);
  }

  // Het venster sluiten zonder toe te voegen; tijdens het toevoegen blijft het open
  close() {
    if (!this.sending()) {
      this.draft.close();
    }
  }

  // Toevoegen; try/catch omdat de server nog kan weigeren (bv. 409: de naam bestaat al). Lukt het, dan sluit het venster.
  async save(event: Event) {
    event.preventDefault();
    if (this.draft.draftForm().invalid()) {
      return;
    }

    this.sending.set(true);
    this.errorMessage.set('');

    try {
      await this.draft.save();
      this.draft.close();
    } catch (error) {
      this.errorMessage.set((error as Error).message);
    }

    this.sending.set(false);
  }
}
