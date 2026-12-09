import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { form, FormField, required } from '@angular/forms/signals';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faCircleExclamation, faPlus } from '@fortawesome/free-solid-svg-icons';
import { BadgeownerStore } from '../services/badgeowner-store';
import { Lookups } from '../services/lookups';

// Toegang geven tot een serverruimte (enkel NOC en superadmin): een keuzelijst met de ruimtes van de company
// van de badgeowner waar zijn badge nog niet in kan, en een knop. Staat bovenaan in het kader Serverruimtes.
@Component({
  selector: 'app-badgeowner-room-access',
  imports: [FormField, FaIconComponent],
  template: `
    <form class="add" (submit)="grant($event)" novalidate>
      <select class="form-select" aria-label="Serverruimte" [formField]="roomForm.serverRoomId">
        <option value="">Kies een serverruimte</option>
        @for (room of available(); track room.id) {
          <option [value]="room.id">{{ room.name }} ({{ room.datacenterName }}, {{ room.hallName }})</option>
        }
      </select>
      <button type="submit" class="btn btn-primary" [disabled]="roomForm().invalid() || sending()"
              [title]="sending() ? 'Bezig met opslaan' : roomForm().invalid() ? 'Kies eerst een serverruimte' : ''">
        <fa-icon [icon]="faPlus" />
        @if (sending()) { Bezig met opslaan } @else { Toegang geven }
      </button>
    </form>
    @if (errorMessage()) {
      <p class="form-error"><fa-icon [icon]="faCircleExclamation" /> {{ errorMessage() }}</p>
    }
  `,
  styles: [`
    .add { display: flex; flex-wrap: wrap; gap: var(--space-3); margin-bottom: var(--space-3); }
    .add .form-select { flex: 1 1 10rem; width: auto; min-width: 0; }
    .form-error { white-space: nowrap; }
    /* Gsm: de keuzelijst over de hele breedte, de knop eronder in het midden */
    @media (max-width: 767.98px) {
      .add { flex-direction: column; align-items: center; }
      .add .form-select { flex: none; width: 100%; }
    }
  `]
})
export class BadgeownerRoomAccess implements OnInit {
  private store = inject(BadgeownerStore);
  private lookups = inject(Lookups);

  faCircleExclamation = faCircleExclamation;
  faPlus = faPlus;

  // Enkel de ruimtes van de company waar de badge nog niet in kan
  available = computed(() => {
    const current = this.store.detail()?.rooms ?? [];
    return this.lookups.rooms().filter(room => !current.some(own => own.id === room.id));
  });

  // De gekozen ruimte in de keuzelijst ('' is niets gekozen)
  roomModel = signal({ serverRoomId: '' });
  roomForm = form(this.roomModel, (field) => {
    required(field.serverRoomId, { message: 'Kies een serverruimte' });
  });

  errorMessage = signal('');
  sending = signal(false);

  async ngOnInit() {
    const detail = this.store.detail();
    if (detail === null) {
      return;
    }
    try {
      await this.lookups.loadRooms(detail.companyId);
    } catch (error) {
      this.errorMessage.set((error as Error).message);
    }
  }

  async grant(event: Event) {
    event.preventDefault();

    const detail = this.store.detail();
    if (detail === null || this.roomForm().invalid()) {
      return;
    }

    this.sending.set(true);
    this.errorMessage.set('');

    try {
      await this.store.addRoom(detail.id, Number(this.roomModel().serverRoomId));
      this.roomForm().reset({ serverRoomId: '' });
    } catch (error) {
      this.errorMessage.set((error as Error).message);
    }

    this.sending.set(false);
  }
}
