import { Component, inject, signal } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faCircleExclamation, faTrash } from '@fortawesome/free-solid-svg-icons';
import { InfrastructureStore } from '../services/infrastructure-store';
import { firstSentence } from '../services/infrastructure-rules';
import { ServerRoomForm } from './server-room-form';

// Kader 3, Serverruimtes: de serverruimtes van de zaal die in kader 2 gekozen is; haar naam staat in de titel.
// Elke ruimte toont de company die ze huurt. Bovenaan een nieuwe serverruimte toevoegen, daaronder de lijst die
// binnen het kader schuift. Heeft een badge nog toegang tot de ruimte, dan weigert de API het verwijderen (409)
// en staat haar melding in de kop.
@Component({
  selector: 'app-server-room-panel',
  imports: [FaIconComponent, ServerRoomForm],
  template: `
    <section class="panel card">
      <!-- De kop: de titel met rechts het aantal. Een melding (bv. 409) neemt de plaats van de kop in, het kader groeit niet. -->
      <div class="panel-head">
        @if (store.roomError()) {
          <p class="count form-error" [title]="store.roomError()"><fa-icon [icon]="faCircleExclamation" /> {{ short(store.roomError()) }}</p>
        } @else {
          <h2>3. Serverruimtes{{ store.hall() ? ' in ' + store.hall()?.name : '' }}</h2>
          <span class="count">{{ rooms().length }}</span>
        }
      </div>
      <app-server-room-form />

      <ul class="items">
        @if (!store.hall()) {
          <li class="item hint">Kies eerst een zaal</li>
        }
        @for (room of rooms(); track room.id) {
          <li class="item">
            <span class="text">
              <span class="name">{{ room.name }}</span>
              <span class="where">{{ room.companyName }}</span>
            </span>
            <button type="button" class="btn btn-primary" (click)="remove(room.id)"><fa-icon [icon]="faTrash" /> Verwijderen</button>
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
export class ServerRoomPanel {
  store = inject(InfrastructureStore);

  faCircleExclamation = faCircleExclamation;
  faTrash = faTrash;

  // true: er loopt al een verwijdering, een tweede klik slaan we over
  removing = signal(false);

  // De melding past op 1 regel: enkel de eerste zin, de volledige tekst staat in de title
  short = firstSentence;

  // De serverruimtes van de zaal die gekozen is
  rooms() {
    return this.store.hall()?.rooms ?? [];
  }

  // De serverruimte verwijderen. Weigert de API, dan tonen we haar melding in de kop.
  async remove(roomId: number) {
    const hall = this.store.hall();
    if (hall === null || this.removing()) {
      return;
    }
    this.removing.set(true);
    this.store.roomError.set('');

    try {
      await this.store.removeRoom(hall, roomId);
    } catch (error) {
      this.store.roomError.set((error as Error).message);   // bv. nog badges met toegang (409)
    }

    this.removing.set(false);
  }
}
