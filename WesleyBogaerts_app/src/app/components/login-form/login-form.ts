import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { form, FormField, required } from '@angular/forms/signals';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faCircleExclamation, faEye, faEyeSlash, faRightToBracket } from '@fortawesome/free-solid-svg-icons';
import { Auth } from '../../services/auth';

// Het formulier van de loginpagina: e-mail en wachtwoord (met een oogje), de foutmelding en de knop Inloggen.
// De pagina zelf (pages/login/login.ts) zet het naast het beeld met het logo.
@Component({
  selector: 'app-login-form',
  imports: [FormField, FaIconComponent],
  template: `
    <h1>Inloggen</h1>

    <form (submit)="login($event)" novalidate>
      <div class="field">
        <label class="form-label" for="email">E-mail</label>
        <input id="email" class="form-control" type="email" autocomplete="username" [formField]="loginForm.email" />
      </div>

      <div class="field">
        <label class="form-label" for="password">Wachtwoord</label>
        <div class="password-field">
          <input id="password" class="form-control" [type]="showPassword() ? 'text' : 'password'"
                 autocomplete="current-password" [formField]="loginForm.password" />
          <button type="button" class="eye" [attr.aria-pressed]="showPassword()"
                  [title]="showPassword() ? 'Verberg wachtwoord' : 'Toon wachtwoord'"
                  [attr.aria-label]="showPassword() ? 'Verberg wachtwoord' : 'Toon wachtwoord'"
                  (click)="showPassword.set(!showPassword())">
            <fa-icon [icon]="showPassword() ? faEyeSlash : faEye" />
          </button>
        </div>
      </div>

      @if (errorMessage()) {
        <p class="form-error"><fa-icon [icon]="faCircleExclamation" /> {{ errorMessage() }}</p>
      }

      <div class="actions">
        <button type="submit" class="btn btn-primary"
                [disabled]="loginForm().invalid() || sending()"
                [title]="sending() ? 'Bezig met inloggen' : loginForm().invalid() ? 'Vul je e-mailadres en wachtwoord in' : ''">
          <fa-icon [icon]="faRightToBracket" />
          @if (sending()) { Bezig met inloggen } @else { Inloggen }
        </button>
      </div>
    </form>
  `,
  styles: [`
    h1 { margin-bottom: var(--space-4); }
    .field { margin-bottom: var(--space-3); }
    .form-error { margin: 0 0 var(--space-3); }
  `]
})
export class LoginForm {
  private auth = inject(Auth);
  private router = inject(Router);

  faCircleExclamation = faCircleExclamation;
  faRightToBracket = faRightToBracket;
  faEye = faEye;
  faEyeSlash = faEyeSlash;

  loginModel = signal({ email: '', password: '' });

  loginForm = form(this.loginModel, (field) => {
    required(field.email);
    required(field.password);
  });

  errorMessage = signal('');
  sending = signal(false);   // true zolang we op de server wachten
  showPassword = signal(false);   // true: het wachtwoord staat als gewone tekst in het veld

  // Inloggen: enkel als beide velden ingevuld zijn; try/catch omdat de server een fout wachtwoord weigert
  async login(event: Event) {
    event.preventDefault();

    if (this.loginForm().invalid()) {
      return;
    }

    this.sending.set(true);
    this.errorMessage.set('');

    try {
      await this.auth.login(this.loginModel().email, this.loginModel().password);
      this.router.navigate(['/']);   // de startroute kiest de juiste pagina voor de rol
    } catch (error) {
      this.errorMessage.set((error as Error).message);   // "E-mail of wachtwoord is fout"
    }

    this.sending.set(false);
  }
}
