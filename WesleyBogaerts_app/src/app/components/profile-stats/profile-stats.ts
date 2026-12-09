import { Component, inject } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faBuilding, faUser, faUserShield } from '@fortawesome/free-solid-svg-icons';
import { Auth } from '../../services/auth';

// De tegels boven Mijn profiel: de naam, de rol en (client en badgeowner) de company van de gebruiker.
// Het e-mailadres staat in het kader Inloggegevens: het is te lang voor een tegel op een gsm.
@Component({
  selector: 'app-profile-stats',
  imports: [FaIconComponent],
  template: `
    @if (auth.user(); as user) {
      <ul class="stats">
        <li class="stat"><fa-icon [icon]="faUser" /> Naam <span class="stat-value">{{ auth.fullName() }}</span></li>
        <li class="stat"><fa-icon [icon]="faUserShield" /> Rol <span class="stat-value">{{ auth.roleName() }}</span></li>
        <!-- Enkel een client en een badgeowner horen bij een company -->
        @if (user.companyName) {
          <li class="stat"><fa-icon [icon]="faBuilding" /> Company <span class="stat-value">{{ user.companyName }}</span></li>
        }
      </ul>
    }
  `,
  styles: [`
    /* Tablet: de tegels 2 aan 2; een derde tegel neemt de volle breedte, zo blijft er geen lege plaats */
    @media (max-width: 1199.98px) {
      .stats { grid-auto-flow: row; grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .stat:nth-child(3) { grid-column: 1 / -1; }
    }
    /* Gsm: de tegels onder elkaar, een naam past niet in een halve breedte */
    @media (max-width: 767.98px) {
      .stats { grid-template-columns: minmax(0, 1fr); }
    }
  `]
})
export class ProfileStats {
  auth = inject(Auth);

  faBuilding = faBuilding;
  faUser = faUser;
  faUserShield = faUserShield;
}
