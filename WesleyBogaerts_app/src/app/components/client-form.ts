import { Component, OnInit, inject } from '@angular/core';
import { FormField } from '@angular/forms/signals';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faCircleCheck, faCircleExclamation, faFloppyDisk } from '@fortawesome/free-solid-svg-icons';
import { ClientStore } from '../services/client-store';
import { ClientDraft } from '../services/client-draft';
import { Lookups } from '../services/lookups';
import { ClientPasswordField } from './client-password-field';

// Het kader bovenaan de pagina Clients: een nieuwe client toevoegen, of de client aanpassen die in de tabel gekozen is.
// Een nieuwe client krijgt een startwachtwoord; bij het aanpassen is dat veld er niet (de API wijzigt het niet).
@Component({
  selector: 'app-client-form',
  imports: [FormField, FaIconComponent, ClientPasswordField],
  template: `
    <form class="panel stack" (submit)="save($event)" novalidate>
      <h2 class="panel-title">
        <span class="line-icon" [class.line-icon-plus-user]="draft.editing() === null"
              [class.line-icon-user]="draft.editing() !== null" aria-hidden="true"></span>
        @if (draft.editing() === null) { Nieuwe client } @else { Client aanpassen }
      </h2>

      @for (item of textFields; track item.key) {
        <div class="field">
          <label class="form-label" [for]="'client-' + item.key">{{ item.label }}</label>
          <input [id]="'client-' + item.key" class="form-control" [type]="item.type" autocomplete="off"
                 [formField]="clientForm[item.key]" />
          @if (clientForm[item.key]().touched() && clientForm[item.key]().invalid()) {
            @for (error of clientForm[item.key]().errors(); track error.kind) {
              <p class="field-error"><fa-icon [icon]="faCircleExclamation" /> {{ error.message }}</p>
            }
          }
        </div>
      }

      <div class="field">
        <label class="form-label" for="client-company">Company</label>
        <select id="client-company" class="form-select" [formField]="clientForm.companyId">
          <option value="">Kies een company</option>
          @for (company of lookups.companies(); track company.id) {
            <option [value]="company.id">{{ company.name }}</option>
          }
        </select>
        @if (clientForm.companyId().touched() && clientForm.companyId().invalid()) {
          @for (error of clientForm.companyId().errors(); track error.kind) {
            <p class="field-error"><fa-icon [icon]="faCircleExclamation" /> {{ error.message }}</p>
          }
        }
      </div>

      @if (!clientForm.password().hidden()) {
        <app-client-password-field class="field" />
      }

      @if (draft.errorMessage()) {
        <p class="form-error"><fa-icon [icon]="faCircleExclamation" /> {{ draft.errorMessage() }}</p>
      }
      @if (draft.savedMessage()) {
        <p class="form-success"><fa-icon [icon]="faCircleCheck" /> {{ draft.savedMessage() }}</p>
      }

      <div class="actions">
        <button type="submit" class="btn btn-primary" [disabled]="clientForm().invalid() || sending()"
                [title]="sending() ? 'Bezig met opslaan' : clientForm().invalid() ? requiredText() : ''">
          <fa-icon [icon]="faFloppyDisk" />
          @if (sending()) { Bezig met opslaan } @else if (draft.editing() === null) { Toevoegen } @else { Opslaan }
        </button>
      </div>
    </form>
  `,
  styles: [`
    /* De velden in kolommen van minstens 16rem: op een laptop 6 velden en de knop op 2 rijen */
    .stack { grid-template-columns: repeat(auto-fit, minmax(min(16rem, 100%), 1fr)); height: auto; }
    app-client-password-field { display: block; }
  `]
})
export class ClientForm implements OnInit {
  private store = inject(ClientStore);
  draft = inject(ClientDraft);
  lookups = inject(Lookups);

  clientForm = this.draft.clientForm;
  sending = this.draft.sending;

  faCircleCheck = faCircleCheck;
  faCircleExclamation = faCircleExclamation;
  faFloppyDisk = faFloppyDisk;

  // De 4 tekstvelden staan in een lijst, zodat de template ze met 1 @for toont
  textFields = [
    { key: 'firstName', label: 'Voornaam', type: 'text' },
    { key: 'lastName', label: 'Achternaam', type: 'text' },
    { key: 'email', label: 'E-mail', type: 'email' },
    { key: 'phone', label: 'Telefoon', type: 'tel' }
  ] as const;

  // Waarom de knop uit staat
  requiredText() {
    const fields = 'Voornaam, achternaam, een geldig e-mailadres en een company';
    return this.draft.editing() === null ? fields + ' en een startwachtwoord van minstens 8 tekens zijn verplicht' : fields + ' zijn verplicht';
  }

  // Elke keer leeg beginnen, met de companies voor de keuzelijst
  async ngOnInit() {
    this.draft.startNew();
    try {
      await this.lookups.loadCompanies();
    } catch (error) {
      this.draft.errorMessage.set((error as Error).message);
    }
  }

  async save(event: Event) {
    event.preventDefault();

    if (this.clientForm().invalid()) {
      return;
    }

    const values = this.draft.model();
    const editing = this.draft.editing();
    const data = {
      email: values.email.trim(),
      firstName: values.firstName.trim(),
      lastName: values.lastName.trim(),
      phone: values.phone.trim(),
      companyId: Number(values.companyId)
    };
    this.sending.set(true);
    this.draft.errorMessage.set('');
    this.draft.savedMessage.set('');

    try {
      if (editing === null) {
        await this.store.create({ ...data, password: values.password });
        this.draft.startNew();   // het formulier is weer leeg voor de volgende client
        this.draft.savedMessage.set('De client is toegevoegd');
      } else {
        this.draft.editing.set(await this.store.update(editing.id, data));
        this.draft.savedMessage.set('De client is opgeslagen');
      }
    } catch (error) {
      this.draft.errorMessage.set((error as Error).message);   // bv. "Dit e-mailadres is al in gebruik"
    }

    this.sending.set(false);
  }
}
