import { Component, inject } from '@angular/core';
import { Auth } from '../services/auth';
import { WelcomePanel } from '../components/welcome-panel';
import { ProfileStats } from '../components/profile-stats';
import { BadgeCard } from '../components/badge-card';
import { RightsCard } from '../components/rights-card';
import { PersonalDataForm } from '../components/personal-data-form';
import { PasswordForm } from '../components/password-form';

// Mijn profiel: de regel bovenaan, de tegels met de kerngegevens, 2 formulieren naast elkaar en daaronder
// 1 kader over de volle breedte: Mijn badge (badgeowner) of Wat je mag doen (andere rollen).
@Component({
  selector: 'app-profile',
  imports: [WelcomePanel, ProfileStats, BadgeCard, RightsCard, PersonalDataForm, PasswordForm],
  template: `
    <div class="page fill">
      <header class="page-head">
        <h1><span class="line-icon line-icon-user" aria-hidden="true"></span> Mijn profiel</h1>
        <app-welcome-panel />
      </header>

      <app-profile-stats />

      <div class="forms">
        <app-personal-data-form />
        <app-password-form />
      </div>

      @if (auth.user()?.badge) {
        <app-badge-card class="fit-row" />
      } @else {
        <app-rights-card class="fit-row" />
      }
    </div>
  `,
  styles: [`
    app-profile-stats { display: block; }
    /* Het laatste kader loopt tot onderaan het scherm (.fit-row in styles.css). Het zit in een component:
       de host is een flex-kolom, zo krimpt het kader mee als de inhoud langer is dan het scherm. */
    .fit-row { display: flex; flex-direction: column; }
    /* De 2 formulieren naast elkaar, even breed en even hoog, zo hoog als hun inhoud */
    .forms { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--space-4); }
    .forms > * { display: block; min-width: 0; }
    /* Smaller dan 1200px staat alles onder elkaar en mag de pagina langer zijn dan het scherm */
    @media (max-width: 1199.98px) {
      .forms { grid-template-columns: minmax(0, 1fr); }
    }
  `]
})
export class Profile {
  auth = inject(Auth);
}
