import { Component, inject } from '@angular/core';
import { FormField } from '@angular/forms/signals';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faCircleExclamation } from '@fortawesome/free-solid-svg-icons';
import { ClientDraft } from '../../services/client-draft';

// De 4 tekstvelden in het venster van een client: voornaam, achternaam, e-mail en telefoon.
// De fout van een veld staat in de vaste ruimte onder dat veld (zie styles.css): het venster verandert niet van maat.
@Component({
  selector: 'app-client-fields',
  imports: [FormField, FaIconComponent],
  template: `
    <div class="field">
      <label class="form-label" for="client-firstName">Voornaam</label>
      <input id="client-firstName" class="form-control" type="text" autocomplete="off" [formField]="draft.clientForm.firstName" />
      @if (draft.clientForm.firstName().touched() && draft.clientForm.firstName().invalid()) {
        @for (error of draft.clientForm.firstName().errors(); track error.kind) {
          <p class="field-error"><fa-icon [icon]="faCircleExclamation" /> {{ error.message }}</p>
        }
      }
    </div>

    <div class="field">
      <label class="form-label" for="client-lastName">Achternaam</label>
      <input id="client-lastName" class="form-control" type="text" autocomplete="off" [formField]="draft.clientForm.lastName" />
      @if (draft.clientForm.lastName().touched() && draft.clientForm.lastName().invalid()) {
        @for (error of draft.clientForm.lastName().errors(); track error.kind) {
          <p class="field-error"><fa-icon [icon]="faCircleExclamation" /> {{ error.message }}</p>
        }
      }
    </div>

    <div class="field">
      <label class="form-label" for="client-email">E-mail</label>
      <input id="client-email" class="form-control" type="email" autocomplete="off" [formField]="draft.clientForm.email" />
      @if (draft.clientForm.email().touched() && draft.clientForm.email().invalid()) {
        @for (error of draft.clientForm.email().errors(); track error.kind) {
          <p class="field-error"><fa-icon [icon]="faCircleExclamation" /> {{ error.message }}</p>
        }
      }
    </div>

    <div class="field">
      <label class="form-label" for="client-phone">Telefoon</label>
      <input id="client-phone" class="form-control" type="tel" autocomplete="off" [formField]="draft.clientForm.phone" />
      @if (draft.clientForm.phone().touched() && draft.clientForm.phone().invalid()) {
        @for (error of draft.clientForm.phone().errors(); track error.kind) {
          <p class="field-error"><fa-icon [icon]="faCircleExclamation" /> {{ error.message }}</p>
        }
      }
    </div>
  `
})
export class ClientFields {
  draft = inject(ClientDraft);

  faCircleExclamation = faCircleExclamation;
}
