import { Component, inject } from '@angular/core';
import { Auth } from '../services/auth';
import { OwnBadgePanel } from '../components/own-badge-panel';
import { PersonalDataForm } from '../components/personal-data-form';
import { PasswordForm } from '../components/password-form';

// Mijn profiel: titel met rol en company, de eigen badge (enkel voor een badgeowner)
// en 2 formulieren naast elkaar met elk 3 velden, zodat ze vanzelf even hoog zijn
@Component({
  selector: 'app-profile',
  imports: [OwnBadgePanel, PersonalDataForm, PasswordForm],
  template: `
    <div class="title">
      <h1>Mijn profiel</h1>
      @if (auth.user(); as user) {
        <dl class="account">
          <div>
            <dt>Rol</dt>
            <dd>{{ auth.roleName() }}</dd>
          </div>
          @if (user.companyName) {
            <div>
              <dt>Company</dt>
              <dd>{{ user.companyName }}</dd>
            </div>
          }
        </dl>
      }
    </div>

    <!-- Enkel een badgeowner heeft een eigen badge -->
    @if (auth.user()?.badge) {
      <app-own-badge-panel />
    }

    <div class="forms">
      <app-personal-data-form />
      <app-password-form />
    </div>
  `,
  styles: [`
    .title {
      display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between;
      gap: var(--space-3) var(--space-5); margin-bottom: var(--space-5);
    }
    h1 { margin: 0; }
    .account { display: flex; flex-wrap: wrap; gap: var(--space-2) var(--space-6); margin: 0; }
    /* Label en waarde op 1 regel: Rol Superadmin */
    .account div { display: flex; align-items: baseline; gap: var(--space-2); white-space: nowrap; }
    .account dt { font-size: var(--text-sm); font-weight: 600; }
    .account dd { margin: 0; }
    app-own-badge-panel { display: block; margin-bottom: var(--space-5); }
    .forms { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--space-5); }
    @media (max-width: 767.98px) {
      .forms { grid-template-columns: minmax(0, 1fr); }
    }
  `]
})
export class Profile {
  auth = inject(Auth);
}
