import { Component, inject, signal } from '@angular/core';
import { FormField } from '@angular/forms/signals';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faCircleExclamation, faEye, faEyeSlash } from '@fortawesome/free-solid-svg-icons';
import { ClientDraft } from '../../services/client-draft';

// Het wachtwoord van een nieuwe client, met een oogje om het te tonen (zoals bij een nieuwe badgeowner)
@Component({
  selector: 'app-client-password-field',
  imports: [FormField, FaIconComponent],
  template: `
    <label class="form-label" for="client-password">Wachtwoord</label>
    <div class="password-field">
      <input id="client-password" class="form-control" [type]="showPassword() ? 'text' : 'password'"
             autocomplete="new-password" [formField]="draft.clientForm.password" />
      <button type="button" class="eye" [attr.aria-pressed]="showPassword()"
              [title]="showPassword() ? 'Verberg wachtwoord' : 'Toon wachtwoord'"
              [attr.aria-label]="showPassword() ? 'Verberg wachtwoord' : 'Toon wachtwoord'"
              (click)="togglePassword()">
        <fa-icon [icon]="showPassword() ? faEyeSlash : faEye" />
      </button>
    </div>
    <!-- De regels van het wachtwoord staan in een computed (passwordError in client-draft.ts) -->
    @if (draft.clientForm.password().touched() && draft.passwordError()) {
      <p class="field-error"><fa-icon [icon]="faCircleExclamation" /> {{ draft.passwordError() }}</p>
    }
  `
})
export class ClientPasswordField {
  draft = inject(ClientDraft);

  faCircleExclamation = faCircleExclamation;
  faEye = faEye;
  faEyeSlash = faEyeSlash;

  showPassword = signal(false);   // true: het wachtwoord staat als gewone tekst in het veld

  // Het oogje: het wachtwoord tonen als het verborgen is, en omgekeerd
  togglePassword() {
    this.showPassword.update(value => !value);
  }
}
