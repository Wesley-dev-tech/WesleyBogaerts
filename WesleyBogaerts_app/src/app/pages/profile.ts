import { Component, inject } from '@angular/core';
import { Auth } from '../services/auth';
import { ProfileBanner } from '../components/profile-banner';
import { BadgeCard } from '../components/badge-card';
import { PersonalDataForm } from '../components/personal-data-form';
import { PasswordForm } from '../components/password-form';

// Mijn profiel: bovenaan een band met een beeld en wie je bent, daaronder een rij kaders
// (Mijn badge voor een badgeowner, Persoonlijke gegevens en Inloggegevens), allemaal even hoog.
@Component({
  selector: 'app-profile',
  imports: [ProfileBanner, BadgeCard, PersonalDataForm, PasswordForm],
  template: `
    <div class="profile">
      <app-profile-banner />
      <div class="row" [class.three]="auth.user()?.badge">
        @if (auth.user()?.badge) {
          <app-badge-card />
        }
        <app-personal-data-form />
        <app-password-form />
      </div>
    </div>
  `,
  styles: [`
    /* De band krijgt de hoogte die over is, de rij kaders zo veel als ze nodig heeft */
    .profile { display: grid; grid-template-rows: minmax(0, 1fr) auto; gap: var(--space-4); height: 100%; }
    app-profile-banner { display: block; min-height: 0; }
    .row { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--space-4); }
    .row.three { grid-template-columns: repeat(3, minmax(0, 1fr)); }
    .row > * { display: block; }
    @media (max-width: 1023.98px) {
      .profile { grid-template-rows: auto auto; }
      .row, .row.three { grid-template-columns: minmax(0, 1fr); }
    }
  `]
})
export class Profile {
  auth = inject(Auth);
}
