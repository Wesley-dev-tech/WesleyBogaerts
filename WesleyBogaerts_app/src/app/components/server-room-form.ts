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

      <div class="field wide">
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
    /* Het formulier staat op 1 regel: elk label voor zijn veld, de knop Toevoegen helemaal rechts */
    .add { display: flex; flex-wrap: wrap; align-items: center; column-gap: var(--space-3); row-gap: var(--space-4); height: auto; }
    .add .field { flex: 1 1 10rem; display: flex; align-items: center; gap: var(--space-2); min-width: 0; }
    /* Een keuzelijst krijgt meer plaats: de langste naam past er volledig in */
    .add .field.wide { flex: 1.25 1 15.5rem; }
    .add .form-label { flex: none; margin: 0; white-space: nowrap; }
    .add .form-control, .add .form-select { flex: 1; width: auto; min-width: 0; }
    /* Een fout staat in de ruimte onder het veld */
    .add .field-error { height: var(--space-4); }
    .add .actions { flex: none; }
    /* Smal kader (tablet en gsm): de velden onder elkaar met de labels even breed, de knop in het midden */
    @media (max-width: 1199.98px) {
      .add .field, .add .field.wide { flex: 1 1 100%; }
      .add .form-label { width: 5.25rem; }
      .add .field-error { left: calc(5.25rem + var(--space-2)); }
      .add .actions { flex: 1 1 100%; display: flex; justify-content: center; }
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
