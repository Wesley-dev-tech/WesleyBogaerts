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
      <div class="field">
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
    this.store.actionError.set('');

    try {
      await this.store.addDatacenter(values.name.trim(), values.city.trim());
      this.datacenterForm().reset({ name: '', city: '' });
    } catch (error) {
      this.store.actionError.set((error as Error).message);   // bv. "Er bestaat al een datacenter met deze naam"
    }

    this.sending.set(false);
  }
}
