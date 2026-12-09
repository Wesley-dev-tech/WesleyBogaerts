import { Component, inject } from '@angular/core';
import { Lookups } from '../../services/lookups';
import { NewBadgeownerDraft } from '../../services/new-badgeowner-draft';

// Venster Nieuwe badgeowner, deel Serverruimtes: de ruimtes van de gekozen company om aan te vinken, in kolommen
// naast elkaar. Geen enkele ruimte kiezen mag ook. De lijst heeft een vaste, lage hoogte (2 rijen tegels, op gsm
// 3 tegels), zo is het venster altijd even hoog; zijn er meer ruimtes, dan schuift de lijst binnen haar deel.
@Component({
  selector: 'app-new-rooms-panel',
  template: `
    <section class="dialog-section">
      <h3>Serverruimtes ({{ draft.selectedRoomIds().length }} gekozen)</h3>
      <ul class="tiles scroll-list">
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
    /* De ruimtes in kolommen, bovenaan in de lijst. De lijst is exact 2 rijen tegels hoog (elke tegel heeft een vaste
       hoogte). De eigen strook voor de schuifbalk komt uit styles.css (.dialog-section .scroll-list): de balk ligt
       nooit over een ruimte. */
    .tiles {
      --tile-height: 3.25rem; --list-height: calc(2 * var(--tile-height) + var(--space-2));
      display: grid; grid-template-columns: repeat(auto-fill, minmax(16rem, 1fr)); gap: var(--space-2) var(--space-3);
      align-content: start; list-style: none; margin: 0; padding-left: 0;
      scrollbar-width: thin; scrollbar-color: var(--color-line) transparent;
    }
    .tiles.scroll-list { height: var(--list-height); }
    /* De tekst van een lege lijst staat in het midden van die vaste hoogte */
    .empty { grid-column: 1 / -1; display: flex; align-items: center; justify-content: center; height: var(--list-height); white-space: nowrap; }
    .tile {
      height: var(--tile-height); display: flex; align-items: center; gap: var(--space-3); cursor: pointer;
      border: 1px solid var(--color-line); border-radius: var(--radius-md); padding: var(--space-1) var(--space-3);
    }
    .tile.selected { border-color: var(--color-ink); }
    input { width: 1.125rem; height: 1.125rem; flex: none; accent-color: var(--color-ink); cursor: pointer; }
    .name, .where { display: block; white-space: nowrap; font-size: var(--text-sm); }
    .name { font-weight: 600; }
    /* Gsm: de ruimtes onder elkaar, de lijst is exact 3 tegels hoog */
    @media (max-width: 767.98px) {
      .tiles { --list-height: calc(3 * var(--tile-height) + 2 * var(--space-2)); grid-template-columns: minmax(0, 1fr); }
    }
  `]
})
export class NewRoomsPanel {
  draft = inject(NewBadgeownerDraft);
  lookups = inject(Lookups);
}
