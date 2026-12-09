import { Component, inject } from '@angular/core';
import { Lookups } from '../services/lookups';
import { NewBadgeownerDraft } from '../services/new-badgeowner-draft';

// Venster Nieuwe badgeowner, deel Serverruimtes: de ruimtes van de gekozen company om aan te vinken, in kolommen
// naast elkaar. Geen enkele ruimte kiezen mag ook. Zijn er veel ruimtes, dan schuift de lijst binnen haar deel.
@Component({
  selector: 'app-new-rooms-panel',
  template: `
    <section class="dialog-section">
      <h3>Serverruimtes ({{ draft.selectedRoomIds().length }} gekozen)</h3>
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
    /* De ruimtes in kolommen; hoogstens ongeveer 4 rijen zichtbaar, daarna schuift de lijst binnen haar deel */
    .tiles {
      display: grid; grid-template-columns: repeat(auto-fill, minmax(16rem, 1fr)); gap: var(--space-2) var(--space-3);
      max-height: 15rem; overflow-y: auto; list-style: none; margin: 0; padding: 0;
      scrollbar-width: thin; scrollbar-color: var(--color-line) transparent;
    }
    .empty { grid-column: 1 / -1; white-space: nowrap; }
    .tile {
      display: flex; align-items: center; gap: var(--space-3); cursor: pointer;
      border: 1px solid var(--color-line); border-radius: var(--radius-md); padding: var(--space-1) var(--space-3);
    }
    .tile.selected { border-color: var(--color-ink); }
    input { width: 1.125rem; height: 1.125rem; flex: none; accent-color: var(--color-ink); cursor: pointer; }
    .name, .where { display: block; white-space: nowrap; font-size: var(--text-sm); }
    .name { font-weight: 600; }
    /* Gsm: de ruimtes onder elkaar */
    @media (max-width: 767.98px) {
      .tiles { grid-template-columns: minmax(0, 1fr); }
    }
  `]
})
export class NewRoomsPanel {
  draft = inject(NewBadgeownerDraft);
  lookups = inject(Lookups);
}
