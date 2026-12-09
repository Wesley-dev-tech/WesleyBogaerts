import { Component, OnInit, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { form, FormField, required } from '@angular/forms/signals';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faCircleExclamation, faEye, faEyeSlash, faRightToBracket } from '@fortawesome/free-solid-svg-icons';
import { Auth } from '../../services/auth';
import { BadgeownerStore } from '../../services/badgeowner-store';
import { BadgeownerFilter } from '../../services/badgeowner-filter';
import { NewBadgeownerDraft } from '../../services/new-badgeowner-draft';
import { Lookups } from '../../services/lookups';
import { ClientStore } from '../../services/client-store';
import { ClientDraft } from '../../services/client-draft';
import { ClientFilter } from '../../services/client-filter';
import { InfrastructureStore } from '../../services/infrastructure-store';
import { Logo } from '../../components/logo/logo';
import { ServerRoom } from '../../components/server-room/server-room';

// De loginpagina: links het beeld met het logo, rechts het formulier met e-mail en wachtwoord
@Component({
  selector: 'app-login',
  imports: [FormField, FaIconComponent, Logo, ServerRoom],
  template: `
    <!-- Het scherm in 2 vlakken: links het logo, rechts het formulier. Samen vullen ze het hele scherm. -->
    <div class="screen">
      <section class="brand">
        <!-- Het beeld van een serverruimte vult het vlak, het logo met naam en slogan staat erop -->
        <app-server-room class="art" />
        <div class="big-logo"><app-logo /></div>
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
      position: relative; overflow: hidden;
      display: flex; align-items: center; justify-content: center;
      padding: var(--space-6); background: var(--color-header); color: var(--color-surface);
    }
    .art { position: absolute; inset: 0; display: block; }
    /* Het logo als een zwevend kader zoals in de app, maar donker: marineblauw vlak, een lichtblauwe rand
       met een fijn randje erbinnen en een diepe schaduw. Zo springt het uit het beeld zonder licht vlak.
       Beeldmerk en Desk in lichtblauw, de slogan in koraal. */
    .big-logo {
      position: relative; zoom: 2.2; padding: var(--space-4) var(--space-5);
      color: var(--color-surface); background: var(--color-header);
      border: 2px solid var(--color-line); border-radius: var(--radius-md);
      outline: 1px solid var(--color-line); outline-offset: -0.3rem;
      box-shadow: 0 0 0 0.4rem rgb(19 41 75 / 0.6), 0.5rem 0.5rem 1.5rem rgb(0 0 0 / 0.45);
      --logo-mark-color: var(--color-line);
      --logo-desk-color: var(--color-line);
      --logo-slogan-color: var(--color-accent);
    }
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
export class Login implements OnInit {
  private auth = inject(Auth);
  private router = inject(Router);
  private badgeownerStore = inject(BadgeownerStore);
  private badgeownerFilter = inject(BadgeownerFilter);
  private draft = inject(NewBadgeownerDraft);
  private lookups = inject(Lookups);
  private clientStore = inject(ClientStore);
  private clientDraft = inject(ClientDraft);
  private clientFilter = inject(ClientFilter);
  private infrastructureStore = inject(InfrastructureStore);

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

  // Wie op de loginpagina komt (uitgelogd of sessie verlopen), ziet niets meer van de vorige gebruiker
  ngOnInit() {
    this.badgeownerStore.clear();
    this.badgeownerFilter.clear();
    this.draft.reset();
    this.lookups.clear();
    this.clientStore.clear();
    this.clientDraft.startNew();
    this.clientFilter.clear();
    this.infrastructureStore.clear();
  }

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
