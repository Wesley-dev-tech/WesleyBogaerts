import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { form, FormField, required } from '@angular/forms/signals';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faDoorClosed, faPlus } from '@fortawesome/free-solid-svg-icons';
import { Auth } from '../services/auth';
import { BadgeownerStore } from '../services/badgeowner-store';
import { BadgeownerEdit } from '../services/badgeowner-edit';
import { Lookups } from '../services/lookups';

// Venster Bekijken, deel Serverruimtes: de ruimtes waar de badge toegang toe heeft, als tabel die binnen haar deel
// schuift. NOC en superadmin kunnen erboven een serverruimte toekennen (keuzelijst met de ruimtes van de company
// waar de badge nog geen toegang toe heeft) en per rij de toegang intrekken. Security en client zien enkel de tabel.
// Een fout komt in de melding onderaan het venster (zie badgeowner-edit.ts).
@Component({
  selector: 'app-badgeowner-rooms',
  imports: [FormField, FaIconComponent],
  template: `
    @if (store.detail(); as detail) {
      <section class="dialog-section">
        <h3>Serverruimtes ({{ detail.rooms.length }})</h3>
        @if (canManage()) {
          <form class="grant" (submit)="grant($event)" novalidate>
            <select class="form-select" aria-label="Serverruimte" [formField]="roomForm.serverRoomId">
              <option value="">Kies een serverruimte</option>
              @for (room of available(); track room.id) {
                <option [value]="room.id">{{ room.name }} ({{ room.datacenterName }}, {{ room.hallName }})</option>
              }
            </select>
            <button type="submit" class="btn btn-primary" [disabled]="roomForm().invalid() || busy() !== null"
                    [title]="busy() !== null ? 'Bezig met opslaan' : roomForm().invalid() ? 'Kies eerst een serverruimte' : ''">
              <fa-icon [icon]="faPlus" /> Toekennen
            </button>
          </form>
        }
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
                              [disabled]="busy() !== null" [title]="busy() !== null ? 'Bezig met opslaan' : ''">
                        <fa-icon [icon]="faDoorClosed" /> Intrekken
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
    /* De keuzelijst en de knop Toekennen op 1 regel boven de tabel */
    .grant { display: flex; align-items: center; gap: var(--space-3); margin-bottom: var(--space-3); }
    .grant .form-select { width: 24rem; }
    /* Hoogstens de kop en 6 rijen zichtbaar: daarna schuift de tabel binnen haar deel, de kop blijft staan */
    .table-scroll { max-height: calc(7 * var(--row-height)); overflow-y: auto; scrollbar-width: thin; scrollbar-color: var(--color-line) transparent; }
    /* Gsm: de keuzelijst over de volle breedte, de knop eronder in het midden */
    @media (max-width: 767.98px) {
      .grant { flex-wrap: wrap; justify-content: center; }
      .grant .form-select { width: 100%; }
    }
  `]
})
export class BadgeownerRooms implements OnInit {
  store = inject(BadgeownerStore);
  private edit = inject(BadgeownerEdit);
  private lookups = inject(Lookups);
  faDoorClosed = faDoorClosed;
  faPlus = faPlus;
  // Enkel NOC en superadmin mogen serverruimtes toekennen en intrekken
  canManage = inject(Auth).canManageBadgeowners;

  // Enkel de ruimtes van de company waar de badge nog geen toegang toe heeft
  available = computed(() => {
    const current = this.store.detail()?.rooms ?? [];
    return this.lookups.rooms().filter(room => !current.some(own => own.id === room.id));
  });

  // De gekozen ruimte in de keuzelijst ('' is niets gekozen)
  roomModel = signal({ serverRoomId: '' });
  roomForm = form(this.roomModel, (field) => {
    required(field.serverRoomId, { message: 'Kies een serverruimte' });
  });

  busy = signal<number | null>(null);   // de ruimte die nu wordt toegekend of ingetrokken (null: niets bezig)

  // De ruimtes van de company laden voor de keuzelijst (enkel wie mag toekennen)
  async ngOnInit() {
    const detail = this.store.detail();
    if (detail === null || !this.canManage()) {
      return;
    }
    try {
      await this.lookups.loadRooms(detail.companyId);
    } catch (error) {
      this.edit.fail((error as Error).message);
    }
  }

  // De gekozen serverruimte toekennen aan de badge
  async grant(event: Event) {
    event.preventDefault();
    const detail = this.store.detail();
    if (detail === null || this.roomForm().invalid()) {
      return;
    }
    const roomId = Number(this.roomModel().serverRoomId);
    this.busy.set(roomId);
    try {
      await this.store.addRoom(detail.id, roomId);
      this.roomForm().reset({ serverRoomId: '' });
      this.edit.say('Serverruimte toegekend');
    } catch (error) {
      this.edit.fail((error as Error).message);
    }
    this.busy.set(null);
  }

  // De toegang tot 1 serverruimte intrekken
  async revoke(roomId: number) {
    const detail = this.store.detail();
    if (detail === null) {
      return;
    }
    this.busy.set(roomId);
    try {
      await this.store.removeRoom(detail.id, roomId);
      this.edit.say('Toegang ingetrokken');
    } catch (error) {
      this.edit.fail((error as Error).message);
    }
    this.busy.set(null);
  }
}
