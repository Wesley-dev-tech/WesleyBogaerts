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
    /* Naam en knop op 1 regel, links in het kader: het veld is hoogstens 24rem breed en wordt niet uitgerekt */
    .add { display: flex; align-items: center; gap: var(--space-3); height: auto; }
    .add .field { flex: 0 1 24rem; display: flex; align-items: center; gap: var(--space-2); min-width: 0; }
    .add .form-label { flex: none; margin: 0; white-space: nowrap; }
    .add .form-control { flex: 1; width: auto; min-width: 0; }
    /* Een fout staat in de ruimte onder het veld */
    .add .field-error { height: var(--space-4); }
    .add .actions { flex: none; }
    /* Gsm: de knop op een eigen regel in het midden */
    @media (max-width: 767.98px) {
      .add { flex-wrap: wrap; row-gap: var(--space-4); justify-content: center; }
      .add .field { flex: 1 1 100%; }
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
