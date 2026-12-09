import { Component, inject, signal } from '@angular/core';
import { form, FormField } from '@angular/forms/signals';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faCircleExclamation, faPlus } from '@fortawesome/free-solid-svg-icons';
import { InfrastructureStore } from '../services/infrastructure-store';
import { nameRules } from '../services/infrastructure-rules';

// Een nieuwe company toevoegen: enkel een naam. Staat bovenaan in het kader Companies.
@Component({
  selector: 'app-company-form',
  imports: [FormField, FaIconComponent],
  template: `
    <form class="stack add" (submit)="add($event)" novalidate>
      <div class="field">
        <label class="form-label" for="company-name">Naam</label>
        <input id="company-name" class="form-control" autocomplete="off" [formField]="companyForm.name" />
        @if (companyForm.name().touched() && companyForm.name().invalid()) {
          @for (error of companyForm.name().errors(); track error.kind) {
            <p class="field-error"><fa-icon [icon]="faCircleExclamation" /> {{ error.message }}</p>
          }
        }
      </div>

      <div class="actions">
        <button type="submit" class="btn btn-primary" [disabled]="companyForm().invalid() || sending()"
                [title]="sending() ? 'Bezig met toevoegen' : companyForm().invalid() ? 'Vul een naam in' : ''">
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
export class CompanyForm {
  private store = inject(InfrastructureStore);

  faCircleExclamation = faCircleExclamation;
  faPlus = faPlus;

  // Dezelfde regel als de API: een naam van hoogstens 100 tekens
  companyModel = signal({ name: '' });
  companyForm = form(this.companyModel, (field) => {
    nameRules(field.name, 'Vul een naam in');
  });

  sending = signal(false);

  async add(event: Event) {
    event.preventDefault();

    if (this.companyForm().invalid()) {
      return;
    }

    this.sending.set(true);
    this.store.companyError.set('');

    try {
      await this.store.addCompany(this.companyModel().name.trim());
      this.companyForm().reset({ name: '' });
    } catch (error) {
      this.store.companyError.set((error as Error).message);   // bv. "Er bestaat al een company met deze naam"
    }

    this.sending.set(false);
  }
}
