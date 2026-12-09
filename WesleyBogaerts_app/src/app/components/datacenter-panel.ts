import { Component, inject, signal } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faCircleExclamation, faChevronRight, faTrash } from '@fortawesome/free-solid-svg-icons';
import { InfrastructureStore } from '../services/infrastructure-store';
import { firstSentence } from '../services/infrastructure-rules';
import { Datacenter } from '../models/datacenter';
import { DatacenterForm } from './datacenter-form';

// Kader 1, Datacenters: de eerste stap van de weg datacenter, zaal, serverruimte.
// Bovenaan een nieuw datacenter toevoegen, daaronder de lijst die binnen het kader schuift.
// Klik op een rij om dat datacenter te kiezen: kader 2 toont dan zijn zalen.
// Verwijderen staat altijd aan: heeft het datacenter nog zalen, dan weigert de API (409) en staat haar melding in de kop.
@Component({
  selector: 'app-datacenter-panel',
  imports: [FaIconComponent, DatacenterForm],
  template: `
    <section class="panel card">
      <!-- De kop: de titel met rechts het aantal. Een melding (bv. 409) neemt de plaats van de kop in, het kader groeit niet. -->
      <div class="panel-head">
        @if (message()) {
          <p class="count form-error" [title]="message()"><fa-icon [icon]="faCircleExclamation" /> {{ short(message()) }}</p>
        } @else {
          <h2>1. Datacenters</h2>
          <span class="count">{{ store.datacenters().length }}</span>
        }
      </div>
      <app-datacenter-form />

      <ul class="items">
        @for (datacenter of store.datacenters(); track datacenter.id) {
          <li class="item">
            <button type="button" class="pick" [attr.aria-pressed]="datacenter.id === store.datacenter()?.id" (click)="pick(datacenter)">
              <span class="text">
                <span class="name">{{ datacenter.name }}</span>
                <span class="where">{{ datacenter.city }}</span>
              </span>
              @if (datacenter.id === store.datacenter()?.id) {
                <fa-icon [icon]="faChevronRight" />
              }
            </button>
            <button type="button" class="btn btn-primary" (click)="remove(datacenter)"><fa-icon [icon]="faTrash" /> Verwijderen</button>
          </li>
        }
      </ul>
    </section>
  `,
  styles: [`
    /* Het kader vult zijn plaats in de rij: de kop en het formulier blijven staan, de lijst schuift binnen het kader */
    .card { display: flex; flex-direction: column; gap: var(--space-4); height: 100%; padding: var(--space-4); overflow: hidden; }
    .card > * { flex: none; display: block; }
    .card > .panel-head { display: flex; }
    /* Het aantal en de melding zijn even hoog: de kop verandert nooit van maat */
    .panel-head .count { display: flex; align-items: center; height: 1.25rem; font-weight: 700; }
    .panel-head .form-error { gap: var(--space-1); margin: 0 0 0 auto; font-size: 0.75rem; font-weight: 500; line-height: 1; }
    .card > .items {
      flex: 1 1 auto; min-height: 0; overflow-y: auto; scrollbar-width: thin; scrollbar-color: var(--color-line) transparent;
      list-style: none; margin: 0; padding: 0; border-top: 1px solid var(--color-line);
    }
    /* Elke rij is even hoog: links de naam met een kleinere regel eronder, rechts de knop Verwijderen */
    .item {
      display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; column-gap: var(--space-3); row-gap: var(--space-1);
      height: var(--row-height); border-bottom: 1px solid var(--color-line);
    }
    .item.hint { display: flex; padding: 0 var(--space-2); }
    .text { display: block; min-width: 0; padding: 0 var(--space-2); }
    .name, .where { display: block; line-height: 1.2; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .name { font-weight: 600; }
    .where { font-size: var(--text-sm); }
    /* Kiezen doe je met de rij zelf: de gekozen rij is een lichtblauw vlak met een pijl, de andere krijgt een rand als je ze aanwijst */
    .pick {
      display: flex; align-items: center; justify-content: space-between; gap: var(--space-2); width: 100%; min-width: 0; height: var(--button-height);
      padding: 0 var(--space-2) 0 0; background: transparent; color: var(--color-ink); text-align: left;
      border: 1px solid transparent; border-radius: var(--radius-md); cursor: pointer;
    }
    .pick:hover, .pick:focus-visible { border-color: var(--color-line); outline: none; }
    .pick[aria-pressed='true'] { background: var(--color-line); }
    /* Tablet en gsm: de kaders staan onder elkaar. Vanaf een tablet toont de lijst hoogstens 4 rijen en schuift dan. */
    @media (min-width: 768px) and (max-width: 1199.98px) {
      .card > .items { max-height: calc(4 * 6rem); }
    }
    /* De knop Verwijderen staat dan onder de naam, in het midden */
    @media (max-width: 1199.98px) {
      .item { grid-template-columns: minmax(0, 1fr); justify-items: center; align-content: center; height: 6rem; }
      .item.hint { height: var(--row-height); }
      .text, .pick { justify-self: stretch; }
    }
    /* Gsm: de titel en het aantal blijven op 1 regel, zodat de kop even hoog is met of zonder melding */
    @media (max-width: 767.98px) {
      .panel-head { flex-direction: row; }
      .panel-head .count { margin-left: auto; }
    }
  `]
})
export class DatacenterPanel {
  store = inject(InfrastructureStore);

  faCircleExclamation = faCircleExclamation;
  faChevronRight = faChevronRight;
  faTrash = faTrash;

  // true: er loopt al een verwijdering, een tweede klik slaan we over
  removing = signal(false);

  // De melding past op 1 regel: enkel de eerste zin, de volledige tekst staat in de title
  short = firstSentence;

  // De melding van de polling (deze lijst laden) of van de laatste actie in dit kader
  message() {
    return this.store.loadError() || this.store.datacenterError();
  }

  // Dit datacenter kiezen: kader 2 toont zijn zalen, met de eerste zaal gekozen
  pick(datacenter: Datacenter) {
    this.store.datacenterError.set('');
    this.store.selectedDatacenterId.set(datacenter.id);
    this.store.selectedHallId.set(null);
  }

  // Het datacenter verwijderen. Weigert de API, dan tonen we haar melding in de kop.
  async remove(datacenter: Datacenter) {
    if (this.removing()) {
      return;
    }
    this.removing.set(true);
    this.store.datacenterError.set('');

    try {
      await this.store.removeDatacenter(datacenter.id);
    } catch (error) {
      this.store.datacenterError.set((error as Error).message);   // bv. "Dit datacenter heeft nog zalen" (409)
    }

    this.removing.set(false);
  }
}
