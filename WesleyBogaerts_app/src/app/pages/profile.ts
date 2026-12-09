import { Component, inject } from '@angular/core';
import { Auth } from '../services/auth';
import { ProfileBanner } from '../components/profile-banner';
import { BadgeCard } from '../components/badge-card';
import { RightsCard } from '../components/rights-card';
import { PersonalDataForm } from '../components/personal-data-form';
import { PasswordForm } from '../components/password-form';

// Mijn profiel: bovenaan de band met het beeld en de begroeting, daaronder 3 kaders even breed en even hoog:
// Mijn badge (badgeowner) of Wat je mag doen (andere rollen), Persoonlijke gegevens en Inloggegevens.
@Component({
  selector: 'app-profile',
  imports: [ProfileBanner, BadgeCard, RightsCard, PersonalDataForm, PasswordForm],
  template: `
    <div class="profile">
      <app-profile-banner />
      <div class="row">
        <div class="first">
          @if (auth.user()?.badge) {
            <app-badge-card />
          } @else {
            <app-rights-card />
          }
        </div>
        <app-personal-data-form />
        <app-password-form />
      </div>
    </div>
  `,
  styles: [`
    /* De band neemt de hoogte die over is, de rij kaders zo veel als de formulieren nodig hebben */
    .profile { display: grid; grid-template-rows: minmax(0, 1fr) auto; gap: var(--space-5); height: 100%; }
    app-profile-banner { display: block; min-height: 0; }
    .row { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--space-5); }
    .row > * { display: block; }
    /* Het eerste kader bepaalt de hoogte van de rij niet: het is even hoog als de formulieren,
       wat niet past schuift in het kader */
    .first { contain: size; }
    .first > * { display: block; height: 100%; }
    @media (max-width: 1023.98px) {
      .profile { grid-template-rows: auto auto; }
      .row { grid-template-columns: minmax(0, 1fr); }
      .first { contain: none; }
    }
  `]
})
export class Profile {
  auth = inject(Auth);
}
