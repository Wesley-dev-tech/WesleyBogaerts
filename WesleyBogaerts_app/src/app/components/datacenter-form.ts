import { Component, inject, signal } from '@angular/core';
import { form, FormField } from '@angular/forms/signals';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faCircleExclamation, faPlus } from '@fortawesome/free-solid-svg-icons';
import { InfrastructureStore } from '../services/infrastructure-store';
import { nameRules } from '../services/infrastructure-rules';

// Een nieuw datacenter toevoegen: naam en stad. Staat bovenaan in het kader Datacenters.
@Component({
  selector: 'app-datacenter-form',
  imports: [FormField, FaIconComponent],
  template: `
    <form class="stack add" (submit)="add($event)" novalidate>
      <div class="field first">
        <label class="form-label" for="datacenter-name">Naam</label>
        <input id="datacenter-name" class="form-control" autocomplete="off" [formField]="datacenterForm.name" />
        @if (datacenterForm.name().touched() && datacenterForm.name().invalid()) {
          @for (error of datacenterForm.name().errors(); track error.kind) {
            <p class="field-error"><fa-icon [icon]="faCircleExclamation" /> {{ error.message }}</p>
          }
        }
      </div>

      <div class="field">
        <label class="form-label" for="datacenter-city">Stad</label>
        <input id="datacenter-city" class="form-control" autocomplete="off" [formField]="datacenterForm.city" />
        @if (datacenterForm.city().touched() && datacenterForm.city().invalid()) {
          @for (error of datacenterForm.city().errors(); track error.kind) {
            <p class="field-error"><fa-icon [icon]="faCircleExclamation" /> {{ error.message }}</p>
          }
        }
      </div>

      <div class="actions">
        <button type="submit" class="btn btn-primary" [disabled]="datacenterForm().invalid() || sending()"
                [title]="sending() ? 'Bezig met toevoegen' : datacenterForm().invalid() ? 'Vul een naam en een stad in' : ''">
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
export class DatacenterForm {
  private store = inject(InfrastructureStore);

  faCircleExclamation = faCircleExclamation;
  faPlus = faPlus;

  // Dezelfde regels als checkDatacenter in de API
  datacenterModel = signal({ name: '', city: '' });
  datacenterForm = form(this.datacenterModel, (field) => {
    nameRules(field.name, 'Vul een naam in');
    nameRules(field.city, 'Vul een stad in');
  });

  sending = signal(false);

  async add(event: Event) {
    event.preventDefault();

    if (this.datacenterForm().invalid()) {
      return;
    }

    const values = this.datacenterModel();
    this.sending.set(true);
    this.store.datacenterError.set('');

    try {
      await this.store.addDatacenter(values.name.trim(), values.city.trim());
      this.datacenterForm().reset({ name: '', city: '' });
    } catch (error) {
      this.store.datacenterError.set((error as Error).message);   // bv. "Er bestaat al een datacenter met deze naam"
    }

    this.sending.set(false);
  }
}
