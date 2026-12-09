import { Component, inject, signal } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faCircleExclamation, faDoorClosed } from '@fortawesome/free-solid-svg-icons';
import { Auth } from '../services/auth';
import { BadgeownerStore } from '../services/badgeowner-store';
import { BadgeownerRoomAccess } from './badgeowner-room-access';

// Kader Serverruimtes: de ruimtes die de badge opent, als lijst die binnen het vaste kader schuift.
// NOC en superadmin kunnen bovenaan toegang geven (BadgeownerRoomAccess) en per ruimte de toegang intrekken.
@Component({
  selector: 'app-badgeowner-rooms',
  imports: [FaIconComponent, BadgeownerRoomAccess],
  template: `
    @if (store.detail(); as detail) {
      <section class="panel rooms-panel">
        <h2 class="panel-title"><span class="line-icon line-icon-door" aria-hidden="true"></span> Serverruimtes</h2>

        @if (canManage()) {
          <app-badgeowner-room-access />
        }
        @if (errorMessage()) {
          <p class="form-error"><fa-icon [icon]="faCircleExclamation" /> {{ errorMessage() }}</p>
        }

        <ul class="rooms">
          @for (room of detail.rooms; track room.id) {
            <li class="room">
              <span class="text">
                <span class="name">{{ room.name }}</span>
                <span class="where">{{ room.datacenterName }}, {{ room.hallName }}</span>
              </span>
              @if (canManage()) {
                <button type="button" class="btn btn-outline" (click)="revoke(room.id)"
                        [disabled]="revoking() !== null" [title]="revoking() !== null ? 'Bezig met intrekken' : ''">
                  <fa-icon [icon]="faDoorClosed" />
                  @if (revoking() === room.id) { Bezig met intrekken } @else { Intrekken }
                </button>
              }
            </li>
          } @empty {
            <li>Nog geen serverruimtes</li>
          }
        </ul>
      </section>
    }
  `,
  styles: [`
    /* Het kader is vast: titel en keuzelijst blijven staan, enkel de lijst schuift binnen het kader */
    .rooms-panel { height: 100%; display: flex; flex-direction: column; }
    .rooms-panel > * { flex: none; }
    .rooms-panel > .panel-title { margin-bottom: var(--field-gap); }
    app-badgeowner-room-access { display: block; }
    .form-error { white-space: nowrap; }
    .rooms-panel > .rooms {
      flex: 1; min-height: 0; overflow-y: auto; scrollbar-width: thin; scrollbar-color: var(--color-line) transparent;
      list-style: none; margin: 0; padding: 0;
    }
    .room {
      display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: var(--space-3);
      padding: var(--space-2) 0; border-top: 1px solid var(--color-line);
    }
    .room:first-child { border-top: 0; }
    .name, .where { display: block; white-space: nowrap; }
    .name { font-weight: 700; }
    /* Heel smalle gsm: de knop onder de tekst, in het midden */
    @media (max-width: 359.98px) {
      .room button { grid-column: 1 / -1; justify-self: center; }
    }
  `]
})
export class BadgeownerRooms {
  store = inject(BadgeownerStore);
  private auth = inject(Auth);

  faCircleExclamation = faCircleExclamation;
  faDoorClosed = faDoorClosed;

  // Enkel NOC en superadmin mogen toegang geven en intrekken
  canManage = this.auth.canManageBadgeowners;

  errorMessage = signal('');
  revoking = signal<number | null>(null);   // de ruimte waarvan de toegang nu wordt ingetrokken

  async revoke(roomId: number) {
    const detail = this.store.detail();
    if (detail === null) {
      return;
    }

    this.revoking.set(roomId);
    this.errorMessage.set('');

    try {
      await this.store.removeRoom(detail.id, roomId);
    } catch (error) {
      this.errorMessage.set((error as Error).message);
    }

    this.revoking.set(null);
  }
}
