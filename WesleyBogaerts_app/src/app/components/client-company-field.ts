import { Component, inject } from '@angular/core';
import { FormField } from '@angular/forms/signals';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faCircleExclamation } from '@fortawesome/free-solid-svg-icons';
import { ClientDraft } from '../services/client-draft';
import { Lookups } from '../services/lookups';

// De keuzelijst Company in het formulier van een client: alle companies uit de API
@Component({
  selector: 'app-client-company-field',
  imports: [FormField, FaIconComponent],
  template: `
    <label class="form-label" for="client-company">Company</label>
    <select id="client-company" class="form-select" [formField]="clientForm.companyId">
      <option value="">Kies een company</option>
      @for (company of lookups.companies(); track company.id) {
        <option [value]="company.id">{{ company.name }}</option>
      }
    </select>
    <!-- Hoogstens 1 fout: ze staat op een vaste plaats onder het veld -->
    @if (clientForm.companyId().touched() && clientForm.companyId().invalid()) {
      @for (error of clientForm.companyId().errors().slice(0, 1); track error.kind) {
        <p class="field-error"><fa-icon [icon]="faCircleExclamation" /> {{ error.message }}</p>
      }
    }
  `,
  styles: [`
    /* De keuzelijst is altijd even breed als haar veld, welke company je ook kiest */
    .form-select { width: 100%; min-width: 0; }
  `]
})
export class ClientCompanyField {
  private draft = inject(ClientDraft);
  lookups = inject(Lookups);

  clientForm = this.draft.clientForm;

  faCircleExclamation = faCircleExclamation;
}
