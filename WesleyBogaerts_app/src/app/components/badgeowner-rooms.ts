import { Component, computed, inject, signal } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faCircleExclamation, faDoorClosed } from '@fortawesome/free-solid-svg-icons';
import { Auth } from '../services/auth';
import { BadgeownerStore } from '../services/badgeowner-store';
import { BadgeownerMessage } from '../services/badgeowner-message';
import { BadgeownerRoomAccess } from './badgeowner-room-access';

// Kader Serverruimtes over de volle breedte: de ruimtes waar de badge toegang toe heeft als tabel. Het kader is zo
// hoog als zijn inhoud; is de lijst langer dan het scherm, dan schuift de tabel binnen het kader.
// NOC en superadmin kunnen in de kop een serverruimte toekennen (BadgeownerRoomAccess) en per rij de toegang
// intrekken. Security en client zien enkel de tabel. Een fout staat in de kop, op de plaats van het aantal.
@Component({
  selector: 'app-badgeowner-rooms',
  imports: [FaIconComponent, BadgeownerRoomAccess],
  template: `
    @if (store.detail(); as detail) {
      <section class="panel table-panel rooms-panel">
        <div class="panel-head">
          <h2>Serverruimtes</h2>
          <span class="count" role="status" [class.error]="errorMessage() !== ''">
            @if (errorMessage()) {
              <fa-icon [icon]="faCircleExclamation" /> {{ errorMessage() }}
            } @else {
              {{ count() }}
            }
          </span>
          @if (canManage()) {
            <app-badgeowner-room-access />
          }
        </div>

        <div class="table-scroll">
          <table class="data-table">
            <thead>
              <tr>
                <th>Serverruimte</th><th>Zaal</th><th>Datacenter</th>
                @if (canManage()) { <th></th> }
              </tr>
            </thead>
            <tbody>
              @for (room of detail.rooms; track room.id) {
                <tr>
                  <td data-label="Serverruimte">{{ room.name }}</td>
                  <td data-label="Zaal">{{ room.hallName }}</td>
                  <td data-label="Datacenter">{{ room.datacenterName }}</td>
                  @if (canManage()) {
                    <td class="row-actions">
                      <button type="button" class="btn btn-outline" (click)="revoke(room.id)"
                              [disabled]="revoking() !== null" [title]="revoking() !== null ? 'Bezig met intrekken' : ''">
                        <fa-icon [icon]="faDoorClosed" />
                        @if (revoking() === room.id) { Bezig } @else { Intrekken }
                      </button>
                    </td>
                  }
                </tr>
              } @empty {
                <tr><td class="empty" [attr.colspan]="canManage() ? 4 : 3">Nog geen serverruimtes</td></tr>
              }
            </tbody>
          </table>
        </div>
      </section>
    }
  `,
  styles: [`
    /* Het kader wordt nooit hoger dan de plaats die de pagina geeft: dan schuift de tabel, de kop blijft staan */
    .rooms-panel { min-height: 0; }
    .rooms-panel > .table-scroll { min-height: 0; overflow-y: auto; scrollbar-width: thin; scrollbar-color: var(--color-line) transparent; }
    .count { display: flex; align-items: center; gap: var(--space-2); }
    .count.error { color: var(--color-danger); }
    /* Smaller dan 1200px is de tabel een lijst en schuift de pagina, niet het kader */
    @media (max-width: 1199.98px) {
      .rooms-panel > .table-scroll { overflow: visible; }
    }
    /* Gsm: de keuzelijst over de volle breedte van het kader */
    @media (max-width: 767.98px) {
      app-badgeowner-room-access { align-self: stretch; }
    }
  `]
})
export class BadgeownerRooms {
  store = inject(BadgeownerStore);
  private auth = inject(Auth);

  faCircleExclamation = faCircleExclamation;
  faDoorClosed = faDoorClosed;

  // Enkel NOC en superadmin mogen serverruimtes toekennen en intrekken
  canManage = this.auth.canManageBadgeowners;

  // De meldingsplaats in de kop, gedeeld met het toekennen (zie badgeowner-message.ts)
  errorMessage = inject(BadgeownerMessage).rooms;
  revoking = signal<number | null>(null);   // de ruimte waarvan de toegang nu wordt ingetrokken

  // Het aantal ruimtes in de kop van het kader
  count = computed(() => {
    const amount = this.store.detail()?.rooms.length ?? 0;
    return amount === 1 ? '1 serverruimte' : amount + ' serverruimtes';
  });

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
