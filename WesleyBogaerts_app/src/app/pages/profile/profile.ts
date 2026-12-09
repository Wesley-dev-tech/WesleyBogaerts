import { Component } from '@angular/core';
import { ProfileStats } from '../../components/profile-stats/profile-stats';
import { PersonalDataForm } from '../../components/personal-data-form/personal-data-form';
import { PasswordForm } from '../../components/password-form/password-form';
import { ProfileRights } from '../../components/profile-rights/profile-rights';
import { ProfilePhoto } from '../../components/profile-photo/profile-photo';

// Mijn profiel (voor elke rol): bovenaan 1 kader met de titel en de tegels, daaronder 2 even hoge kaders
// naast elkaar met de eigen gegevens en het wachtwoord, en dan het kader "Wat je mag doen" met de rechten
// van de rol, dat de pagina vult tot onderaan. Zelfde opbouw als de lijst van badgeowners.
@Component({
  selector: 'app-profile',
  imports: [ProfileStats, PersonalDataForm, PasswordForm, ProfileRights, ProfilePhoto],
  template: `
    <div class="page fill">
      <section class="panel page-top">
        <header class="page-head">
          <h1><span class="line-icon line-icon-user" aria-hidden="true"></span> Mijn profiel</h1>
          <app-profile-photo />
        </header>
        <app-profile-stats />
      </section>

      <div class="forms">
        <app-personal-data-form />
        <app-password-form />
      </div>

      <app-profile-rights />
    </div>
  `,
  styles: [`
    /* De 2 formulieren naast elkaar: even breed en even hoog, zo hoog als hun inhoud */
    .forms { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--space-4); flex: none; }
    .forms > * { display: flex; flex-direction: column; min-width: 0; }
    /* Het component met het kader van de rechten neemt de rest van de hoogte, het kader erin vult die helemaal */
    app-profile-rights { display: flex; flex-direction: column; flex: 1; min-height: 0; }
    /* Smaller dan 1200px staat alles onder elkaar */
    @media (max-width: 1199.98px) {
      .forms { grid-template-columns: minmax(0, 1fr); }
    }
  `]
})
export class Profile {}
