import { Component, inject, signal } from '@angular/core';
import { form, FormField } from '@angular/forms/signals';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faCircleExclamation, faPlus } from '@fortawesome/free-solid-svg-icons';
import { InfrastructureStore } from '../services/infrastructure-store';
import { nameRules } from '../services/infrastructure-rules';

// Een nieuwe zaal toevoegen in het datacenter dat gekozen is (zijn naam staat in de titel van het kader Zalen).
@Component({
  selector: 'app-hall-form',
  imports: [FormField, FaIconComponent],
  template: `
    <form class="stack add" (submit)="add($event)" novalidate>
      <div class="field first">
        <label class="form-label" for="hall-name">Naam</label>
        <input id="hall-name" class="form-control" autocomplete="off" [formField]="hallForm.name" />
        @if (hallForm.name().touched() && hallForm.name().invalid()) {
          @for (error of hallForm.name().errors(); track error.kind) {
            <p class="field-error"><fa-icon [icon]="faCircleExclamation" /> {{ error.message }}</p>
          }
        }
      </div>


      <div class="actions">
        <button type="submit" class="btn btn-primary" [disabled]="hallForm().invalid() || sending() || !store.datacenter()"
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
export class HallForm {
  store = inject(InfrastructureStore);

  faCircleExclamation = faCircleExclamation;
  faPlus = faPlus;

  // Dezelfde regel als checkName in de API
  hallModel = signal({ name: '' });
  hallForm = form(this.hallModel, (field) => {
    nameRules(field.name, 'Vul een naam in');
  });

  sending = signal(false);

  // Waarom toevoegen niet kan
  addTitle() {
    if (this.sending()) {
      return 'Bezig met toevoegen';
    }
    if (!this.store.datacenter()) {
      return 'Voeg eerst een datacenter toe';
    }
    return this.hallForm().invalid() ? 'Vul een naam in' : '';
  }

  async add(event: Event) {
    event.preventDefault();

    const datacenter = this.store.datacenter();
    if (this.hallForm().invalid() || datacenter === null) {
      return;
    }

    this.sending.set(true);
    this.store.hallError.set('');

    try {
      await this.store.addHall(datacenter.id, this.hallModel().name.trim());
      this.hallForm().reset({ name: '' });
    } catch (error) {
      this.store.hallError.set((error as Error).message);   // bv. "Dit datacenter heeft al een zaal met deze naam"
    }

    this.sending.set(false);
  }
}
