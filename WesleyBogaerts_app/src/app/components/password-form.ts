import { Component, inject, signal } from '@angular/core';
import { form, FormField, required, minLength, maxLength } from '@angular/forms/signals';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faCircleCheck, faCircleExclamation, faEye, faEyeSlash, faKey } from '@fortawesome/free-solid-svg-icons';
import { Auth } from '../services/auth';

// Inloggegevens: het e-mailadres (enkel lezen) en het eigen wachtwoord wijzigen.
// Met het e-mailadres erbij heeft dit kader 3 velden, net als Persoonlijke gegevens: zo zijn ze vanzelf even hoog.
@Component({
  selector: 'app-password-form',
  imports: [FormField, FaIconComponent],
  template: `
    <form class="panel stack" (submit)="save($event)" novalidate>
      <h2 class="panel-title"><span class="line-icon line-icon-lock" aria-hidden="true"></span> Inloggegevens</h2>

      <div class="field">
        <!-- Enkel ter info: je e-mailadres is je login en kan hier niet gewijzigd worden, dus geen invoerveld -->
        <span class="form-label">E-mail</span>
        <div class="form-control info-field">{{ auth.user()?.email }}</div>
      </div>

      <div class="field">
        <label class="form-label" for="currentPassword">Huidig wachtwoord</label>
        <div class="password-field">
          <input id="currentPassword" class="form-control" [type]="showCurrent() ? 'text' : 'password'"
                 autocomplete="current-password" [formField]="passwordForm.currentPassword" />
          <button type="button" class="eye" [attr.aria-pressed]="showCurrent()"
                  [title]="showCurrent() ? 'Verberg wachtwoord' : 'Toon wachtwoord'"
                  [attr.aria-label]="showCurrent() ? 'Verberg wachtwoord' : 'Toon wachtwoord'"
                  (click)="showCurrent.set(!showCurrent())">
            <fa-icon [icon]="showCurrent() ? faEyeSlash : faEye" />
          </button>
        </div>
        @if (passwordForm.currentPassword().touched() && passwordForm.currentPassword().invalid()) {
          @for (error of passwordForm.currentPassword().errors(); track error.kind) {
            <p class="field-error"><fa-icon [icon]="faCircleExclamation" /> {{ error.message }}</p>
          }
        }
      </div>

      <div class="field">
        <label class="form-label" for="newPassword">Nieuw wachtwoord</label>
        <div class="password-field">
          <input id="newPassword" class="form-control" [type]="showNew() ? 'text' : 'password'"
                 autocomplete="new-password" [formField]="passwordForm.newPassword" />
          <button type="button" class="eye" [attr.aria-pressed]="showNew()"
                  [title]="showNew() ? 'Verberg wachtwoord' : 'Toon wachtwoord'"
                  [attr.aria-label]="showNew() ? 'Verberg wachtwoord' : 'Toon wachtwoord'"
                  (click)="showNew.set(!showNew())">
            <fa-icon [icon]="showNew() ? faEyeSlash : faEye" />
          </button>
        </div>
        @if (passwordForm.newPassword().touched() && passwordForm.newPassword().invalid()) {
          @for (error of passwordForm.newPassword().errors(); track error.kind) {
            <p class="field-error"><fa-icon [icon]="faCircleExclamation" /> {{ error.message }}</p>
          }
        }
      </div>

      @if (errorMessage()) {
        <p class="form-error"><fa-icon [icon]="faCircleExclamation" /> {{ errorMessage() }}</p>
      }
      @if (saved()) {
        <p class="form-success"><fa-icon [icon]="faCircleCheck" /> Je wachtwoord is gewijzigd</p>
      }

      <div class="actions">
        <button type="submit" class="btn btn-primary"
                [disabled]="passwordForm().invalid() || sending()"
                [title]="sending() ? 'Bezig met wijzigen' : passwordForm().invalid() ? 'Vul je huidige wachtwoord en een nieuw wachtwoord van 8 tot 72 tekens in' : ''">
          <fa-icon [icon]="faKey" />
          @if (sending()) { Bezig met wijzigen } @else { Wachtwoord wijzigen }
        </button>
      </div>
    </form>
  `
})
export class PasswordForm {
  auth = inject(Auth);

  faCircleCheck = faCircleCheck;
  faCircleExclamation = faCircleExclamation;
  faKey = faKey;
  faEye = faEye;
  faEyeSlash = faEyeSlash;

  passwordModel = signal({ currentPassword: '', newPassword: '' });

  // Dezelfde regels als checkPassword in de API
  passwordForm = form(this.passwordModel, (field) => {
    required(field.currentPassword, { message: 'Vul je huidige wachtwoord in' });
    required(field.newPassword, { message: 'Kies een nieuw wachtwoord' });
    minLength(field.newPassword, 8, { message: 'Minstens 8 tekens' });
    maxLength(field.newPassword, 72, { message: 'Maximaal 72 tekens' });
  });

  errorMessage = signal('');
  saved = signal(false);
  sending = signal(false);
  showCurrent = signal(false);   // true: het wachtwoord staat als gewone tekst in het veld
  showNew = signal(false);

  async save(event: Event) {
    event.preventDefault();

    if (this.passwordForm().invalid()) {
      return;
    }

    const { currentPassword, newPassword } = this.passwordModel();
    this.sending.set(true);
    this.errorMessage.set('');
    this.saved.set(false);

    try {
      await this.auth.changePassword(currentPassword, newPassword);
      this.saved.set(true);
      this.passwordForm().reset({ currentPassword: '', newPassword: '' });
    } catch (error) {
      this.errorMessage.set((error as Error).message);   // bv. "Je huidige wachtwoord is fout"
    }

    this.sending.set(false);
  }
}
