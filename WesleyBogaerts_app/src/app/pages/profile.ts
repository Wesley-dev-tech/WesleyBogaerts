import { Component, inject } from '@angular/core';
import { Auth } from '../services/auth';
import { PersonalDataForm } from '../components/personal-data-form';
import { PasswordForm } from '../components/password-form';

// Mijn profiel: wie ik ben, en 2 formulieren naast elkaar
@Component({
  selector: 'app-profile',
  imports: [PersonalDataForm, PasswordForm],
  template: `
    <h1>Mijn profiel</h1>

    @if (auth.user(); as user) {
      <dl class="account">
        <div>
          <dt>E-mail</dt>
          <dd>{{ user.email }}</dd>
        </div>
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

    <div class="forms">
      <app-personal-data-form />
      <app-password-form />
    </div>
  `,
  styles: [`
    h1 { margin-bottom: var(--space-4); }
    .account { display: flex; flex-wrap: wrap; gap: var(--space-3) var(--space-6); margin-bottom: var(--space-5); }
    .account dt { font-size: var(--text-sm); font-weight: 600; }
    .account dd { margin: 0; overflow-wrap: anywhere; }
    .forms { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--space-5); }
    @media (max-width: 767.98px) {
      .forms { grid-template-columns: minmax(0, 1fr); }
    }
  `]
})
export class Profile {
  auth = inject(Auth);
}
