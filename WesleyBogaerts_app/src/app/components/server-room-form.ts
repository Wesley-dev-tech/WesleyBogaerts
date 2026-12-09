import { Component, OnInit, inject, signal } from '@angular/core';
import { form, FormField, required } from '@angular/forms/signals';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faCircleExclamation, faPlus } from '@fortawesome/free-solid-svg-icons';
import { InfrastructureStore } from '../services/infrastructure-store';
import { Lookups } from '../services/lookups';
import { nameRules } from '../services/infrastructure-rules';

// Een nieuwe serverruimte toevoegen in de zaal die open staat, voor 1 company. Staat bovenaan in het kader Serverruimtes.
@Component({
  selector: 'app-server-room-form',
  imports: [FormField, FaIconComponent],
  template: `
    <form class="stack add" (submit)="add($event)" novalidate>
      <div class="field">
        <label class="form-label" for="room-name">Naam</label>
        <input id="room-name" class="form-control" autocomplete="off" [formField]="roomForm.name" />
        @if (roomForm.name().touched() && roomForm.name().invalid()) {
          @for (error of roomForm.name().errors(); track error.kind) {
            <p class="field-error"><fa-icon [icon]="faCircleExclamation" /> {{ error.message }}</p>
          }
        }
      </div>

      <div class="field">
        <label class="form-label" for="room-company">Company</label>
        <select id="room-company" class="form-select" [formField]="roomForm.companyId">
          <option value="">Kies een company</option>
          @for (company of lookups.companies(); track company.id) {
            <option [value]="company.id">{{ company.name }}</option>
          }
        </select>
        @if (roomForm.companyId().touched() && roomForm.companyId().invalid()) {
          @for (error of roomForm.companyId().errors(); track error.kind) {
            <p class="field-error"><fa-icon [icon]="faCircleExclamation" /> {{ error.message }}</p>
          }
        }
      </div>

      <div class="actions">
        <button type="submit" class="btn btn-primary" [disabled]="roomForm().invalid() || sending() || !store.hall()"
                [title]="addTitle()">
          <fa-icon [icon]="faPlus" />
          @if (sending()) { Bezig met toevoegen } @else { Toevoegen }
        </button>
      </div>
    </form>
  `,
  styles: [`
    /* De velden naast elkaar als het past, de knop altijd op een eigen rij */
    .add { height: auto; grid-template-columns: repeat(auto-fit, minmax(min(11rem, 100%), 1fr)); padding-bottom: var(--field-gap); }
    .add > .actions { grid-column: 1 / -1; }
  `]
})
export class ServerRoomForm implements OnInit {
  store = inject(InfrastructureStore);
  lookups = inject(Lookups);

  faCircleExclamation = faCircleExclamation;
  faPlus = faPlus;

  // Dezelfde regels als checkName en checkCompanyId in de API
  roomModel = signal({ name: '', companyId: '' });
  roomForm = form(this.roomModel, (field) => {
    nameRules(field.name, 'Vul een naam in');
    required(field.companyId, { message: 'Kies een company' });
  });

  sending = signal(false);

  // De companies voor de keuzelijst
  async ngOnInit() {
    try {
      await this.lookups.loadCompanies();
    } catch (error) {
      this.store.actionError.set((error as Error).message);
    }
  }

  // Waarom toevoegen niet kan
  addTitle() {
    if (this.sending()) {
      return 'Bezig met toevoegen';
    }
    if (!this.store.hall()) {
      return 'Voeg eerst een zaal toe';
    }
    return this.roomForm().invalid() ? 'Vul een naam in en kies een company' : '';
  }

  async add(event: Event) {
    event.preventDefault();

    const hall = this.store.hall();
    if (this.roomForm().invalid() || hall === null) {
      return;
    }

    const values = this.roomModel();
    this.sending.set(true);
    this.store.actionError.set('');

    try {
      await this.store.addRoom(hall, values.name.trim(), Number(values.companyId));
      this.roomForm().reset({ name: '', companyId: '' });
    } catch (error) {
      this.store.actionError.set((error as Error).message);   // bv. "Deze zaal heeft al een serverruimte met deze naam"
    }

    this.sending.set(false);
  }
}
