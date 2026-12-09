import { Component, inject } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faBuilding, faEnvelope, faUserShield } from '@fortawesome/free-solid-svg-icons';
import { Auth } from '../services/auth';

// De tegels van Mijn profiel: de kerngegevens van de ingelogde gebruiker, elk met icoon, woord en waarde.
// De naam staat al in de kop van de app en in de begroeting, die komt hier dus niet terug.
@Component({
  selector: 'app-profile-stats',
  imports: [FaIconComponent],
  template: `
    @if (auth.user(); as user) {
      <ul class="stats" [class.three]="user.companyName">
        <li class="stat"><fa-icon [icon]="faUserShield" /> Rol <span class="stat-value">{{ auth.roleName() }}</span></li>
        <li class="stat"><fa-icon [icon]="faEnvelope" /> E-mail <span class="stat-value">{{ user.email }}</span></li>
        <!-- Enkel een client en een badgeowner horen bij een company -->
        @if (user.companyName) {
          <li class="stat"><fa-icon [icon]="faBuilding" /> Company <span class="stat-value">{{ user.companyName }}</span></li>
        }
      </ul>
    }
  `,
  styles: [`
    /* Tablet: 2 tegels passen naast elkaar, voor 3 tegels is het e-mailadres te lang: die staan onder elkaar */
    @media (max-width: 1199.98px) {
      .stats { grid-auto-flow: row; grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .stats.three { grid-template-columns: minmax(0, 1fr); }
    }
    /* Gsm: altijd onder elkaar, het e-mailadres past niet in een halve breedte */
    @media (max-width: 767.98px) {
      .stats { grid-template-columns: minmax(0, 1fr); }
    }
  `]
})
export class ProfileStats {
  auth = inject(Auth);

  faBuilding = faBuilding;
  faEnvelope = faEnvelope;
  faUserShield = faUserShield;
}
