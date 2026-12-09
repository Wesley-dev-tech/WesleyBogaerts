import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faCircleExclamation, faPlus, faXmark } from '@fortawesome/free-solid-svg-icons';
import { InfrastructureView } from '../services/infrastructure-view';
import { InfrastructureDraft } from '../services/infrastructure-draft';
import { InfrastructureDialogFields } from './infrastructure-dialog-fields';

// Het venster boven de lijst om een datacenter, zaal, serverruimte of company toe te voegen.
// De kop zegt wat je toevoegt, in het midden staan de velden, onderaan links de melding van de API
// (bv. "Er bestaat al een company met deze naam") en rechts Annuleren en Toevoegen.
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
          <button type="button" class="btn btn-outline" (click)="close()" [disabled]="draft.sending()"
                  [title]="draft.sending() ? 'Bezig met toevoegen' : 'Het venster sluiten'">
            <fa-icon [icon]="faXmark" /> Sluiten
          </button>
        </header>

        <div class="dialog-body">
          <app-infrastructure-dialog-fields />
        </div>

        <footer class="dialog-foot">
          <!-- De melding van de API: het element staat er altijd, zo verandert het venster niet van maat -->
          <p class="message" role="status">
            @if (draft.errorMessage()) {
              <fa-icon [icon]="faCircleExclamation" /> {{ draft.errorMessage() }}
            }
          </p>
          <button type="button" class="btn btn-outline" (click)="close()" [disabled]="draft.sending()"
                  [title]="draft.sending() ? 'Bezig met toevoegen' : 'Het venster sluiten zonder toe te voegen'">
            <fa-icon [icon]="faXmark" /> Annuleren
          </button>
          <button type="submit" class="btn btn-primary" [disabled]="draft.draftForm().invalid() || draft.sending()"
                  [title]="draft.sending() ? 'Bezig met toevoegen' : draft.draftForm().invalid() ? 'Vul eerst alle velden in' : ''">
            <fa-icon [icon]="faPlus" /> Toevoegen
          </button>
        </footer>
      </form>
    </div>
  `,
  styles: [`
    /* Iets breder dan het kleine venster: de langste melding van de API past zo volledig naast de 2 knoppen */
    .dialog.small { width: min(100%, 46rem); }
    /* Onder de laatste rij velden blijft de vaste ruimte voor een fout, met wat extra zodat de fout niet tegen de lijn van de voet staat */
    .dialog-body { padding-block: var(--field-gap) calc(var(--field-gap) + var(--space-1)); }
    app-infrastructure-dialog-fields { display: block; }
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
export class InfrastructureDialog implements OnInit, OnDestroy {
  private view = inject(InfrastructureView);
  draft = inject(InfrastructureDraft);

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

  ngOnDestroy() {
    document.removeEventListener('keydown', this.onKey);
  }

  // De titel van het venster, bv. "Nieuw datacenter"
  title() {
    return this.view.tabs.find(item => item.key === this.draft.kind())?.add ?? '';
  }

  // Het venster sluiten zonder toe te voegen; tijdens het toevoegen blijft het open
  close() {
    if (!this.draft.sending()) {
      this.draft.close();
    }
  }

  // Toevoegen; try/catch omdat de server nog kan weigeren (bv. 409: de naam bestaat al). Lukt het, dan sluit het venster.
  async save(event: Event) {
    event.preventDefault();
    if (this.draft.draftForm().invalid()) {
      return;
    }

    this.draft.sending.set(true);
    this.draft.errorMessage.set('');

    try {
      await this.draft.save();
      this.draft.close();
    } catch (error) {
      this.draft.errorMessage.set((error as Error).message);
    }

    this.draft.sending.set(false);
  }
}
