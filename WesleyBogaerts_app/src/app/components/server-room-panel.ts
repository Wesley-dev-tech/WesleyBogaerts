import { Component, inject, signal } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faTrash } from '@fortawesome/free-solid-svg-icons';
import { InfrastructureStore } from '../services/infrastructure-store';
import { ServerRoomForm } from './server-room-form';

// Kader Serverruimtes: de serverruimtes van de zaal die open staat, elk met de company die ze huurt.
// Bovenaan een nieuwe serverruimte toevoegen, daaronder de lijst die binnen het kader schuift.
// Heeft een badge nog toegang tot de ruimte, dan weigert de API het verwijderen (409) en tonen we zijn melding.
@Component({
  selector: 'app-server-room-panel',
  imports: [FaIconComponent, ServerRoomForm],
  template: `
    <section class="panel column">
      <h2 class="panel-title"><span class="line-icon line-icon-rack" aria-hidden="true"></span> Serverruimtes</h2>
      <app-server-room-form />

      <ul class="items">
        @for (room of store.hall()?.rooms ?? []; track room.id) {
          <li class="item">
            <span class="text">
              <span class="name">{{ room.name }}</span>
              <span class="where">{{ room.companyName }}</span>
            </span>
            <button type="button" class="btn btn-outline" (click)="remove(room.id)"
                    [disabled]="removing()" [title]="removing() ? 'Bezig met verwijderen' : ''">
              <fa-icon [icon]="faTrash" /> Verwijderen
            </button>
          </li>
        }
      </ul>
    </section>
  `,
  styles: [`
    /* Het kader vult de hoogte: titel en formulier blijven staan, enkel de lijst schuift binnen het kader */
    .column { display: flex; flex-direction: column; height: 100%; }
    .column > * { flex: none; }
    app-server-room-form { display: block; }
    .column > .items {
      flex: 1; min-height: 0; overflow-y: auto; scrollbar-width: thin; scrollbar-color: var(--color-line) transparent;
      list-style: none; margin: 0; padding: 0; border-top: 1px solid var(--color-line);
    }
    .item {
      display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: var(--space-2) var(--space-3);
      padding: var(--space-2) 0 var(--space-2) var(--space-3); border-left: 3px solid transparent;
    }
    .item + .item { border-top: 1px solid var(--color-line); }
    .name, .where { display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .name { font-weight: 700; }
  `]
})
export class ServerRoomPanel {
  store = inject(InfrastructureStore);

  faTrash = faTrash;

  removing = signal(false);

  async remove(roomId: number) {
    const hall = this.store.hall();
    if (hall === null) {
      return;
    }

    this.removing.set(true);
    this.store.actionError.set('');

    try {
      await this.store.removeRoom(hall, roomId);
    } catch (error) {
      this.store.actionError.set((error as Error).message);   // bv. nog badges met toegang (409)
    }

    this.removing.set(false);
  }
}
