import { Component, inject, signal } from '@angular/core';
import { FormField } from '@angular/forms/signals';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faCircleExclamation, faEye, faEyeSlash } from '@fortawesome/free-solid-svg-icons';
import { ClientDraft } from '../services/client-draft';

// Het wachtwoord van een nieuwe client, met een oogje om het te tonen (zoals bij een nieuwe badgeowner)
@Component({
  selector: 'app-client-password-field',
  imports: [FormField, FaIconComponent],
  template: `
    <label class="form-label" for="client-password">Wachtwoord</label>
    <div class="password-field">
      <input id="client-password" class="form-control" [type]="showPassword() ? 'text' : 'password'"
             autocomplete="new-password" [formField]="clientForm.password" />
      <button type="button" class="eye" [attr.aria-pressed]="showPassword()"
              [title]="showPassword() ? 'Verberg wachtwoord' : 'Toon wachtwoord'"
              [attr.aria-label]="showPassword() ? 'Verberg wachtwoord' : 'Toon wachtwoord'"
              (click)="showPassword.set(!showPassword())">
        <fa-icon [icon]="showPassword() ? faEyeSlash : faEye" />
      </button>
    </div>
    @if (clientForm.password().touched() && clientForm.password().invalid()) {
      @for (error of clientForm.password().errors().slice(0, 1); track error.kind) {
        <p class="field-error"><fa-icon [icon]="faCircleExclamation" /> {{ error.message }}</p>
      }
    }
  `
})
export class ClientPasswordField {
  private draft = inject(ClientDraft);

  clientForm = this.draft.clientForm;

  faCircleExclamation = faCircleExclamation;
  faEye = faEye;
  faEyeSlash = faEyeSlash;

  showPassword = signal(false);   // true: het wachtwoord staat als gewone tekst in het veld
}
