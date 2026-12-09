import { Component } from '@angular/core';
import { ProfileBanner } from '../components/profile-banner';
import { PersonalDataForm } from '../components/personal-data-form';
import { PasswordForm } from '../components/password-form';

// Mijn profiel: bovenaan een band met een beeld, de begroeting en je badge, daaronder 2 kaders even hoog:
// Persoonlijke gegevens en Inloggegevens.
@Component({
  selector: 'app-profile',
  imports: [ProfileBanner, PersonalDataForm, PasswordForm],
  template: `
    <div class="profile">
      <app-profile-banner />
      <div class="row">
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
    .row > * { display: block; }
    @media (max-width: 1023.98px) {
      .profile { grid-template-rows: auto auto; }
      .row { grid-template-columns: minmax(0, 1fr); }
    }
  `]
})
export class Profile {}
