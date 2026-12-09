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

      <!-- De zaal komt in het datacenter dat open staat: een veld dat je enkel kan lezen -->
      <div class="field">
        <label class="form-label" for="hall-datacenter">Datacenter</label>
        <input id="hall-datacenter" class="form-control" readonly [value]="store.datacenter()?.name ?? ''" />
      </div>

      <div class="actions">
        <button type="submit" class="btn btn-primary" [disabled]="hallForm().invalid() || sending() || !store.datacenter()"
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
    this.store.actionError.set('');

    try {
      await this.store.addHall(datacenter.id, this.hallModel().name.trim());
      this.hallForm().reset({ name: '' });
    } catch (error) {
      this.store.actionError.set((error as Error).message);   // bv. "Dit datacenter heeft al een zaal met deze naam"
    }

    this.sending.set(false);
  }
}
