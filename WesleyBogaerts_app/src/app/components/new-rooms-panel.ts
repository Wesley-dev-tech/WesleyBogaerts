import { Component, inject } from '@angular/core';
import { Lookups } from '../services/lookups';
import { NewBadgeownerDraft } from '../services/new-badgeowner-draft';

// Nieuwe badgeowner, kader Serverruimtes over de volle breedte: de ruimtes van de gekozen company om aan te
// vinken, in kolommen naast elkaar. Geen enkele ruimte kiezen mag ook. Het kader is zo hoog als zijn inhoud;
// zijn er meer ruimtes dan er op het scherm passen, dan schuift de lijst binnen het kader.
@Component({
  selector: 'app-new-rooms-panel',
  template: `
    <section class="panel table-panel rooms-panel">
      <div class="panel-head">
        <h2>Serverruimtes</h2>
      </div>

      <ul class="tiles">
        @for (room of lookups.rooms(); track room.id) {
          <li>
            <label class="tile" [class.selected]="draft.selectedRoomIds().includes(room.id)">
              <input type="checkbox" [checked]="draft.selectedRoomIds().includes(room.id)"
                     (change)="draft.toggleRoom(room.id)" />
              <span class="text">
                <span class="name">{{ room.name }}</span>
                <span class="where">{{ room.datacenterName }}, {{ room.hallName }}</span>
              </span>
            </label>
          </li>
        } @empty {
          <li class="empty">
            @if (draft.model().companyId === '') { Kies eerst een company } @else { Geen serverruimtes }
          </li>
        }
      </ul>
    </section>
  `,
  styles: [`
    /* Het kader wordt nooit hoger dan de plaats die de pagina geeft: dan schuiven de ruimtes, de kop blijft staan */
    .rooms-panel { min-height: 0; }
    .tiles {
      min-height: 0; overflow: auto; align-content: start;
      display: grid; grid-template-columns: repeat(auto-fill, minmax(16rem, 1fr)); gap: var(--space-3);
      list-style: none; margin: 0; padding: 0;
      scrollbar-width: thin; scrollbar-color: var(--color-line) transparent;
    }
    .empty { grid-column: 1 / -1; white-space: nowrap; }
    .tile {
      display: flex; align-items: center; gap: var(--space-3); cursor: pointer;
      border: 1px solid var(--color-line); border-radius: var(--radius-md); padding: var(--space-2) var(--space-3);
    }
    .tile.selected { border-color: var(--color-ink); }
    input { width: 1.125rem; height: 1.125rem; flex: none; accent-color: var(--color-ink); cursor: pointer; }
    .name, .where { display: block; white-space: nowrap; }
    .name { font-weight: 600; }
    /* Smaller dan 1200px schuift de pagina, niet het kader */
    @media (max-width: 1199.98px) {
      .tiles { overflow: visible; }
    }
    /* Gsm: de ruimtes onder elkaar, de tekst links in het kader */
    @media (max-width: 767.98px) {
      .tiles { grid-template-columns: minmax(0, 1fr); }
    }
  `]
})
export class NewRoomsPanel {
  draft = inject(NewBadgeownerDraft);
  lookups = inject(Lookups);
}
