import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { form, FormField, required } from '@angular/forms/signals';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faCircleExclamation, faEye, faEyeSlash, faRightToBracket } from '@fortawesome/free-solid-svg-icons';
import { Auth } from '../services/auth';
import { Logo } from '../brand/logo';

@Component({
  selector: 'app-login',
  imports: [FormField, FaIconComponent, Logo],
  template: `
    <!-- Het scherm in 2 vlakken: links het logo met de slogan, rechts het formulier. Samen vullen ze het hele scherm. -->
    <div class="screen">
      <section class="brand">
        <!-- Logo, naam en slogan als 1 geheel: de slogan staat recht onder de naam -->
        <div class="big-logo">
          <app-logo />
          <p class="slogan">Toegang onder controle</p>
        </div>
      </section>

      <section class="login">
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
      </section>
    </div>
  `,
  styles: [`
    .screen { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); min-height: 100dvh; }
    .brand {
      display: flex; align-items: center; justify-content: center;
      padding: var(--space-6); background: var(--color-header); color: var(--color-surface);
    }
    .big-logo { zoom: 2; }
    /* 40px = breedte van het beeldmerk (32px) + de ruimte ernaast (8px): zo begint de slogan waar de naam begint */
    .slogan { margin: -4px 0 0 40px; font-size: 0.625rem; letter-spacing: 0.02em; white-space: nowrap; }
    .login {
      display: flex; flex-direction: column; justify-content: center;
      padding: var(--space-6) max(var(--space-6), calc(50% - 200px)); background: var(--color-surface);
    }
    /* Gsm: het formulier onderaan, het donkere vlak met het logo vult de rest van het scherm */
    @media (max-width: 767.98px) {
      .screen { grid-template-columns: minmax(0, 1fr); grid-template-rows: 1fr auto; }
      .brand { padding: var(--space-5) var(--space-4); }
      .big-logo { zoom: 1.5; }
      .login { justify-content: flex-start; padding: var(--space-5) var(--space-4); }
    }
    h1 { margin-bottom: var(--space-4); }
    .field { margin-bottom: var(--space-3); }
    .form-error { margin: 0 0 var(--space-3); }
  `]
})
export class Login {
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
