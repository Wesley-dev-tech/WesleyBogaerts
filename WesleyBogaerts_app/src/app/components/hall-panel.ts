import { Component, inject, signal } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faCircleExclamation, faChevronRight, faTrash } from '@fortawesome/free-solid-svg-icons';
import { InfrastructureStore } from '../services/infrastructure-store';
import { firstSentence } from '../services/infrastructure-rules';
import { Hall } from '../models/hall';
import { HallForm } from './hall-form';

// Kader 2, Zalen: de zalen van het datacenter dat in kader 1 gekozen is; zijn naam staat in de titel.
// Bovenaan een nieuwe zaal toevoegen, daaronder de lijst die binnen het kader schuift.
// Klik op een rij om die zaal te kiezen: kader 3 toont dan haar serverruimtes.
// Verwijderen staat altijd aan: heeft de zaal nog serverruimtes, dan weigert de API (409) en staat haar melding in de kop.
@Component({
  selector: 'app-hall-panel',
  imports: [FaIconComponent, HallForm],
  template: `
    <section class="panel card">
      <!-- De kop: de titel met rechts het aantal. Een melding (bv. 409) neemt de plaats van de kop in, het kader groeit niet. -->
      <div class="panel-head">
        @if (store.hallError()) {
          <p class="count form-error" [title]="store.hallError()"><fa-icon [icon]="faCircleExclamation" /> {{ short(store.hallError()) }}</p>
        } @else {
          <h2>2. Zalen{{ store.datacenter() ? ' in ' + store.datacenter()?.name : '' }}</h2>
          <span class="count">{{ halls().length }}</span>
        }
      </div>
      <app-hall-form />

      <ul class="items">
        @if (!store.datacenter()) {
          <li class="item hint">Kies eerst een datacenter</li>
        }
        @for (hall of halls(); track hall.id) {
          <li class="item">
            <button type="button" class="pick" [attr.aria-pressed]="hall.id === store.hall()?.id" (click)="pick(hall)">
              <span class="text">
                <span class="name">{{ hall.name }}</span>
                <span class="where">{{ hall.rooms.length }} {{ hall.rooms.length === 1 ? 'ruimte' : 'ruimtes' }}</span>
              </span>
              @if (hall.id === store.hall()?.id) {
                <fa-icon [icon]="faChevronRight" />
              }
            </button>
            <button type="button" class="btn btn-primary" (click)="remove(hall)"><fa-icon [icon]="faTrash" /> Verwijderen</button>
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
export class HallPanel {
  store = inject(InfrastructureStore);

  faCircleExclamation = faCircleExclamation;
  faChevronRight = faChevronRight;
  faTrash = faTrash;

  // true: er loopt al een verwijdering, een tweede klik slaan we over
  removing = signal(false);

  // De melding past op 1 regel: enkel de eerste zin, de volledige tekst staat in de title
  short = firstSentence;

  // De zalen van het datacenter dat gekozen is
  halls() {
    return this.store.datacenter()?.halls ?? [];
  }

  // Deze zaal kiezen: kader 3 toont haar serverruimtes
  pick(hall: Hall) {
    this.store.hallError.set('');
    this.store.selectedHallId.set(hall.id);
  }

  // De zaal verwijderen. Weigert de API, dan tonen we haar melding in de kop.
  async remove(hall: Hall) {
    if (this.removing()) {
      return;
    }
    this.removing.set(true);
    this.store.hallError.set('');

    try {
      await this.store.removeHall(hall);
    } catch (error) {
      this.store.hallError.set((error as Error).message);   // bv. "Deze zaal heeft nog serverruimtes" (409)
    }

    this.removing.set(false);
  }
}
