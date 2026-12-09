import { Component, computed, inject } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faCircleExclamation, faPlus } from '@fortawesome/free-solid-svg-icons';
import { InfrastructureStore } from '../../services/infrastructure-store';
import { InfrastructureView } from '../../services/infrastructure-view';
import { InfrastructureDraft } from '../../services/infrastructure-draft';
import { firstSentence } from '../../services/infrastructure-rules';

// De kop van het kader met de lijst: de titel van de gekozen lijst en rechts de knop om toe te voegen.
// Het aantal rijen staat enkel onderaan bij de paginering. Mislukt het laden of weigert de API een verwijdering
// (409 bij een company), dan staat de melding tussen de titel en de knop: de kop blijft even hoog.
@Component({
  selector: 'app-infrastructure-head',
  imports: [FaIconComponent],
  template: `
    <div class="panel-head" [class.failed]="message() !== ''">
      <h2>{{ view.current().title }}</h2>
      <!-- Het aantal staat enkel onderaan bij de paginering; deze plaats is er alleen voor een melding -->
      @if (message()) {
        <span class="count error" role="alert" [title]="message()"><fa-icon [icon]="faCircleExclamation" /> {{ shortMessage() }}</span>
      }
      <div class="actions">
        <button type="button" class="btn btn-primary" (click)="openNew()">
          <fa-icon [icon]="faPlus" /> {{ view.current().add }}
        </button>
      </div>
    </div>
  `,
  styles: [`
    /* De melding tussen de titel en de knop: icoon en tekst op 1 regel, in de kleur van een fout */
    .count.error { display: inline-flex; align-items: center; gap: var(--space-2); color: var(--color-danger); }
    /* Gsm: de kop staat onder elkaar. Een melding neemt daar de plaats van de titel in en is even hoog:
       zo blijft de kop even hoog met en zonder melding (het gekozen tabblad zegt nog altijd welke lijst je ziet). */
    @media (max-width: 767.98px) {
      .panel-head.failed h2 { display: none; }
      .count.error { height: calc(1.2 * var(--text-panel-title)); }
    }
  `]
})
export class InfrastructureHead {
  private store = inject(InfrastructureStore);
  private draft = inject(InfrastructureDraft);
  view = inject(InfrastructureView);

  faCircleExclamation = faCircleExclamation;
  faPlus = faPlus;

  // De melding van het laden of van de laatste verwijdering die geweigerd werd
  message = computed(() => this.store.loadError() || this.view.message());

  // De melding past op 1 regel: enkel de eerste zin, de volledige tekst staat in de title
  shortMessage = computed(() => firstSentence(this.message()));

  // De knop in de kop: het venster openen om iets toe te voegen aan de lijst die je ziet
  openNew() {
    this.view.clearMessage();
    this.view.cancelConfirm();
    this.draft.open(this.view.tab(), this.view.hasDatacenterFilter() ? this.view.datacenterId() : '');
  }
}
