import { Component, inject } from '@angular/core';
import { FormField } from '@angular/forms/signals';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faCircleExclamation, faFloppyDisk, faXmark } from '@fortawesome/free-solid-svg-icons';
import { ClientStore } from '../services/client-store';
import { ClientDraft } from '../services/client-draft';
import { ClientCompanyField } from './client-company-field';
import { ClientPasswordField } from './client-password-field';

// Het formulier op de pagina Clients, een eigen kader tussen de werkbalk en de tabel:
// een nieuwe client toevoegen of de gekozen client aanpassen. Op desktop staan alle velden en de knoppen op 1 rij.
// Een nieuwe client krijgt een wachtwoord; bij het aanpassen is dat veld er niet (de API wijzigt het niet).
// Na het opslaan en bij Annuleren gaat het kader weer dicht.
@Component({
  selector: 'app-client-form',
  imports: [FormField, FaIconComponent, ClientCompanyField, ClientPasswordField],
  template: `
    <form class="panel stack client-form" [class.editing]="draft.editing() !== null" (submit)="save($event)" novalidate>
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
          <!-- Hoogstens 1 fout per veld: ze staat op een vaste plaats onder het veld -->
          @if (clientForm[item.key]().touched() && clientForm[item.key]().invalid()) {
            @for (error of clientForm[item.key]().errors().slice(0, 1); track error.kind) {
              <p class="field-error"><fa-icon [icon]="faCircleExclamation" /> {{ error.message }}</p>
            }
          }
        </div>
      }

      <app-client-company-field class="field" />

      @if (!clientForm.password().hidden()) {
        <app-client-password-field class="field" />
      }

      <div class="actions">
        <button type="submit" class="btn btn-primary" [disabled]="clientForm().invalid() || sending()"
                [title]="sending() ? 'Bezig met opslaan' : clientForm().invalid() ? requiredText() : ''">
          <fa-icon [icon]="faFloppyDisk" /> Opslaan
        </button>
        <button type="button" class="btn btn-outline" (click)="draft.startNew()" [disabled]="sending()"
                [title]="sending() ? 'Bezig met opslaan' : 'Het formulier sluiten'">
          <fa-icon [icon]="faXmark" /> Annuleren
        </button>
      </div>

      @if (draft.errorMessage()) {
        <p class="form-error"><fa-icon [icon]="faCircleExclamation" /> {{ draft.errorMessage() }}</p>
      }
    </form>
  `,
  styles: [`
    /* Het kader is zo hoog als zijn inhoud. De knoppen staan rechts onderaan, nooit uitgerekt. */
    .panel.stack.client-form { height: auto; grid-template-columns: minmax(0, 1fr); }
    .client-form .actions { grid-column: 1 / -1; display: flex; justify-content: center; gap: var(--space-3); }
    app-client-company-field, app-client-password-field { display: block; }

    /* Vanaf tablet: 2 kolommen, de knoppen rechts onder de velden. De fout van een veld staat in de ruimte eronder.
       De melding van de API heeft een vaste plaats in de regel van de titel, links van het icoon. */
    @media (min-width: 768px) {
      .panel.stack.client-form { grid-template-columns: repeat(2, minmax(0, 1fr)); padding: var(--space-3) var(--space-4); }
      .panel.stack.client-form > .actions { justify-content: flex-end; margin-top: 0; }
      .panel.stack.client-form > .form-error {
        top: var(--space-3); bottom: auto; left: auto; right: calc(2 * var(--space-4) + var(--panel-icon));
        height: calc(1.2 * var(--text-panel-title));
      }
    }

    /* Desktop: alle velden en de knoppen op 1 rij. Elk veld is breed genoeg voor zijn eigen fout, Company zo breed als
       haar langste keuze. Onder de velden blijft de ruimte voor de fout van een veld: het kader verandert nooit van hoogte. */
    @media (min-width: 1200px) {
      .panel.stack.client-form {
        grid-template-columns: minmax(0, 1.15fr) minmax(0, 1.15fr) minmax(0, 1.5fr) minmax(0, 1fr) 12.5rem minmax(0, 0.9fr) max-content;
        row-gap: var(--space-3); padding-bottom: var(--field-gap);
      }
      .panel.stack.client-form.editing {
        grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1.5fr) minmax(0, 1fr) 12.5rem max-content;
      }
      .panel.stack.client-form > .actions { grid-column: auto; align-self: end; }
    }
  `]
})
export class ClientForm {
  private store = inject(ClientStore);
  draft = inject(ClientDraft);

  clientForm = this.draft.clientForm;
  sending = this.draft.sending;

  faCircleExclamation = faCircleExclamation;
  faFloppyDisk = faFloppyDisk;
  faXmark = faXmark;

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
    return this.draft.editing() === null ? fields + ' en een wachtwoord van minstens 8 tekens zijn verplicht' : fields + ' zijn verplicht';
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

    try {
      if (editing === null) {
        await this.store.create({ ...data, password: values.password });
      } else {
        await this.store.update(editing.id, data);
      }
      this.draft.startNew();   // het formulier gaat dicht
    } catch (error) {
      this.draft.errorMessage.set((error as Error).message);   // bv. "Dit e-mailadres is al in gebruik"
    }

    this.sending.set(false);
  }
}
