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
      <div class="field first">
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
          @if (sending()) { Bezig } @else { Toevoegen }
        </button>
      </div>
    </form>
  `,
  styles: [`
    /* In elk kader dezelfde opbouw: de naam op de eerste regel, op de tweede regel het tweede veld (als er een is)
       met rechts de knop Toevoegen in haar gewone breedte. Zo beginnen de lijsten in de 3 kaders op dezelfde hoogte. */
    .add { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; column-gap: var(--space-3); row-gap: var(--space-4); height: auto; }
    .add .field { display: flex; align-items: center; gap: var(--space-2); min-width: 0; }
    .add .field.first { grid-column: 1 / -1; }
    .add .form-label { flex: none; width: 4.5rem; margin: 0; white-space: nowrap; }
    .add .form-control, .add .form-select { flex: 1; width: auto; min-width: 0; }
    /* Een fout staat in de ruimte onder het veld, recht onder het veld zelf */
    .add .field-error { left: calc(4.5rem + var(--space-2)); height: var(--space-4); }
    .add .actions { grid-column: 2; grid-row: 2; }
    /* Tablet en gsm: de velden onder elkaar, de knop op een eigen regel in het midden */
    @media (max-width: 1199.98px) {
      .add { grid-template-columns: minmax(0, 1fr); }
      .add .actions { grid-column: 1; grid-row: auto; justify-self: center; }
    }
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
      this.store.companyError.set((error as Error).message);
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
    this.store.roomError.set('');

    try {
      await this.store.addRoom(hall, values.name.trim(), Number(values.companyId));
      this.roomForm().reset({ name: '', companyId: '' });
    } catch (error) {
      this.store.roomError.set((error as Error).message);   // bv. "Deze zaal heeft al een serverruimte met deze naam"
    }

    this.sending.set(false);
  }
}
