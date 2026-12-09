import { Component, inject, signal } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faCircleExclamation, faFolderOpen, faTrash } from '@fortawesome/free-solid-svg-icons';
import { InfrastructureStore } from '../services/infrastructure-store';
import { firstSentence } from '../services/infrastructure-rules';
import { Hall } from '../models/hall';
import { HallForm } from './hall-form';

// Kader Zalen: de zalen van het datacenter dat open staat. Bovenaan een nieuwe zaal toevoegen,
// daaronder de lijst die binnen het kader schuift. Een zaal met serverruimtes kan je niet verwijderen.
@Component({
  selector: 'app-hall-panel',
  imports: [FaIconComponent, HallForm],
  template: `
    <section class="panel card">
      <div class="panel-head">
        <h2>Zalen</h2>
        @if (store.hallError()) {
          <p class="count form-error" [title]="store.hallError()"><fa-icon [icon]="faCircleExclamation" /> {{ short(store.hallError()) }}</p>
        } @else {
          <span class="count">{{ halls().length }} {{ halls().length === 1 ? 'zaal' : 'zalen' }}</span>
        }
      </div>
      <app-hall-form />

      <ul class="items">
        @for (hall of halls(); track hall.id) {
          <li class="item" [class.open]="hall.id === store.hall()?.id">
            <span class="text">
              <span class="name">{{ hall.name }}</span>
              <span class="where">{{ hall.rooms.length }} {{ hall.rooms.length === 1 ? 'ruimte' : 'ruimtes' }}</span>
            </span>
            <span class="buttons">
              <button type="button" class="btn btn-outline" (click)="store.selectedHallId.set(hall.id)"
                      [disabled]="hall.id === store.hall()?.id"
                      [title]="hall.id === store.hall()?.id ? 'Deze zaal staat al open' : ''">
                <fa-icon [icon]="faFolderOpen" /> Openen
              </button>
              <button type="button" class="btn btn-outline" (click)="remove(hall)"
                      [disabled]="hall.rooms.length > 0 || removing()" [title]="removeTitle(hall)">
                <fa-icon [icon]="faTrash" /> Verwijderen
              </button>
            </span>
          </li>
        }
      </ul>
    </section>
  `,
  styles: [`
    /* Het kader vult zijn plaats in het raster: de kop en het formulier blijven staan, de lijst schuift binnen het kader */
    .card { display: flex; flex-direction: column; gap: var(--space-4); height: 100%; padding: var(--space-4) var(--space-5); overflow: hidden; }
    .card > * { flex: none; display: block; }
    .card > .panel-head { display: flex; }
    /* Het aantal en de melding staan op dezelfde plaats en zijn even hoog: de kop verandert nooit van maat */
    .panel-head .count { display: flex; align-items: center; height: 1.25rem; }
    .panel-head .form-error { gap: var(--space-1); margin-bottom: 0; font-size: 0.75rem; line-height: 1; }
    .card > .items {
      --item-height: var(--row-height);
      flex: 1 1 auto; min-height: 0; overflow-y: auto; scrollbar-width: thin; scrollbar-color: var(--color-line) transparent;
      list-style: none; margin: 0; padding: 0; border-top: 1px solid var(--color-line);
    }
    /* Elke rij is even hoog: links de naam met een kleinere regel eronder, rechts de knoppen */
    .item {
      display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; column-gap: var(--space-2); row-gap: var(--space-1);
      height: var(--item-height); padding-left: var(--space-2); border-left: 3px solid transparent; border-bottom: 1px solid var(--color-line);
    }
    .item.open { border-left-color: var(--color-accent); }
    .name, .where { display: block; line-height: 1.3; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .name { font-weight: 600; }
    .where { font-size: var(--text-sm); }
    .buttons { display: flex; gap: var(--space-2); }
    /* Tablet: de pagina is hier langer dan het scherm, de lijst toont hoogstens 4 rijen en schuift dan */
    @media (min-width: 768px) and (max-width: 1199.98px) {
      .card > .items { max-height: calc(4 * var(--item-height)); }
    }
    /* Smal kader (tablet en gsm): het aantal onder de titel, de knoppen onder de naam, alles in het midden */
    @media (max-width: 1199.98px) {
      .card { padding: var(--space-4); }
      .panel-head { flex-direction: column; align-items: center; gap: var(--space-2); }
      .panel-head .count { margin-left: 0; }
      .card > .items { --item-height: 6.5rem; }
      .item { grid-template-columns: minmax(0, 1fr); align-content: center; padding-right: calc(var(--space-2) + 3px); }
      .buttons { justify-content: center; }
    }
  `]
})
export class HallPanel {
  store = inject(InfrastructureStore);

  faFolderOpen = faFolderOpen;
  faCircleExclamation = faCircleExclamation;
  faTrash = faTrash;

  removing = signal(false);

  // De melding past op 1 regel: enkel de eerste zin, de volledige tekst staat in de title
  short = firstSentence;

  // De zalen van het datacenter dat open staat
  halls() {
    return this.store.datacenter()?.halls ?? [];
  }

  // Waarom verwijderen niet kan
  removeTitle(hall: Hall) {
    if (hall.rooms.length > 0) {
      return 'Deze zaal heeft nog serverruimtes. Verwijder eerst de serverruimtes.';
    }
    return this.removing() ? 'Bezig met verwijderen' : '';
  }

  async remove(hall: Hall) {
    this.removing.set(true);
    this.store.hallError.set('');

    try {
      await this.store.removeHall(hall);
    } catch (error) {
      this.store.hallError.set((error as Error).message);
    }

    this.removing.set(false);
  }
}
