import { Component, OnInit, inject } from '@angular/core';
import { Logout } from '../../services/logout';
import { Logo } from '../../components/logo/logo';
import { ServerRoom } from '../../components/server-room/server-room';
import { LoginForm } from '../../components/login-form/login-form';

// De loginpagina: links het beeld met het logo, rechts het formulier (components/login-form/login-form.ts)
@Component({
  selector: 'app-login',
  imports: [Logo, ServerRoom, LoginForm],
  template: `
    <!-- Het scherm in 2 vlakken: links het logo, rechts het formulier. Samen vullen ze het hele scherm. -->
    <div class="screen">
      <section class="brand">
        <!-- Het beeld van een serverruimte vult het vlak, het logo met naam en slogan staat erop -->
        <app-server-room class="art" />
        <div class="big-logo"><app-logo /></div>
      </section>

      <section class="login">
        <app-login-form />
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
    /* De titel en het formulier van login-form.ts staan zelf in dit vlak, alsof ze hier in de template stonden */
    app-login-form { display: contents; }
    /* Gsm: het formulier onderaan, het donkere vlak met het logo vult de rest van het scherm */
    @media (max-width: 767.98px) {
      .screen { grid-template-columns: minmax(0, 1fr); grid-template-rows: 1fr auto; }
      .brand { padding: var(--space-5) var(--space-4); }
      .big-logo { zoom: 1.5; }
      .login { justify-content: flex-start; padding: var(--space-5) var(--space-4); }
    }
  `]
})
export class Login implements OnInit {
  private session = inject(Logout);

  // Wie op de loginpagina komt (uitgelogd of sessie verlopen), ziet niets meer van de vorige gebruiker
  ngOnInit() {
    this.session.clear();
  }
}
