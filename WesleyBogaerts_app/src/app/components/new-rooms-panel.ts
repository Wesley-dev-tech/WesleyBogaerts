import { Component, inject } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faCircleExclamation, faUserPlus } from '@fortawesome/free-solid-svg-icons';
import { Lookups } from '../services/lookups';
import { NewBadgeownerDraft } from '../services/new-badgeowner-draft';

// Nieuwe badgeowner, kader Serverruimtes: de ruimtes van de company als tegels met een checkbox,
// onderaan de knop die het hele formulier verstuurt. Geen enkele ruimte kiezen mag ook.
@Component({
  selector: 'app-new-rooms-panel',
  imports: [FaIconComponent],
  template: `
    <section class="panel rooms-panel">
      <h2 class="panel-title"><span class="line-icon line-icon-door" aria-hidden="true"></span> Serverruimtes</h2>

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
          <li>
            @if (draft.model().companyId === '') { Kies eerst een company } @else { Geen serverruimtes }
          </li>
        }
      </ul>

      <div class="bottom">
        @if (draft.errorMessage()) {
          <p class="form-error"><fa-icon [icon]="faCircleExclamation" /> {{ draft.errorMessage() }}</p>
        }
        <div class="actions">
          <button type="submit" class="btn btn-primary"
                  [disabled]="draft.invalid() || draft.sending()"
                  [title]="draft.sending() ? 'Bezig met aanmaken' : draft.invalid() ? 'Vul alle velden van Persoon en Badge correct in' : ''">
            <fa-icon [icon]="faUserPlus" />
            @if (draft.sending()) { Bezig met aanmaken } @else { Badgeowner aanmaken }
          </button>
        </div>
      </div>
    </section>
  `,
  styles: [`
    /* Het kader vult de hoogte: de tegels schuiven, de knop staat altijd onderaan */
    .rooms-panel { display: flex; flex-direction: column; height: 100%; }
    .tiles {
      flex: 1; min-height: 0; overflow: auto; align-content: start;
      display: grid; grid-template-columns: repeat(auto-fill, minmax(min(15rem, 100%), 1fr)); gap: var(--space-3);
      list-style: none; margin: 0; padding: 0;
    }
    .tile {
      display: flex; align-items: center; gap: var(--space-3); cursor: pointer;
      border: 1px solid var(--color-line); border-radius: var(--radius-md); padding: var(--space-3);
    }
    .tile.selected { border-color: var(--color-ink); }
    input { width: 1.125rem; height: 1.125rem; flex: none; accent-color: var(--color-ink); cursor: pointer; }
    .name, .where { display: block; white-space: nowrap; }
    .name { font-weight: 700; }
    .bottom { display: flex; align-items: center; justify-content: flex-end; gap: var(--space-4); padding-top: var(--space-4); }
    .bottom .form-error { margin: 0; white-space: nowrap; }
    @media (max-width: 767.98px) {
      .bottom { flex-direction: column; }
    }
  `]
})
export class NewRoomsPanel {
  draft = inject(NewBadgeownerDraft);
  lookups = inject(Lookups);

  faCircleExclamation = faCircleExclamation;
  faUserPlus = faUserPlus;
}
