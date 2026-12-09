import { Component, inject, signal } from '@angular/core';
import { form, FormField } from '@angular/forms/signals';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faCircleExclamation, faPlus } from '@fortawesome/free-solid-svg-icons';
import { InfrastructureStore } from '../services/infrastructure-store';
import { nameRules } from '../services/infrastructure-rules';

// Een nieuwe zaal toevoegen in het datacenter dat open staat. Staat bovenaan in het kader Zalen.
@Component({
  selector: 'app-hall-form',
  imports: [FormField, FaIconComponent],
  template: `
    <form class="stack add" (submit)="add($event)" novalidate>
      <div class="field">
        <label class="form-label" for="hall-name">Naam</label>
        <input id="hall-name" class="form-control" autocomplete="off" [formField]="hallForm.name" />
        @if (hallForm.name().touched() && hallForm.name().invalid()) {
          @for (error of hallForm.name().errors(); track error.kind) {
            <p class="field-error"><fa-icon [icon]="faCircleExclamation" /> {{ error.message }}</p>
          }
        }
      </div>

      <!-- De zaal komt in het datacenter dat open staat: een infoveld waar je niet in kan klikken -->
      <div class="field wide">
        <span class="form-label">Datacenter</span>
        <div class="form-control info-field">{{ store.datacenter()?.name ?? '' }}</div>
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
