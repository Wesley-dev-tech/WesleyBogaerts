import { Component, inject } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faCalendarDays, faIdBadge, faTag } from '@fortawesome/free-solid-svg-icons';
import { Auth } from '../../services/auth';
import { formatDate, statusIcon, typeName } from '../../services/badge-format';

// De 4 tegels boven Mijn badge: het badgenummer, de soort, tot wanneer de badge geldig is en de status
// (klasse stats uit styles.css, zoals de tegels boven de lijst van badgeowners)
@Component({
  selector: 'app-my-badge-stats',
  imports: [FaIconComponent],
  template: `
    @if (auth.user()?.badge; as badge) {
      <ul class="stats">
        <li class="stat"><fa-icon [icon]="faIdBadge" /> Badgenummer <span class="stat-value">{{ badge.badgeNumber }}</span></li>
        <li class="stat"><fa-icon [icon]="faTag" /> Soort <span class="stat-value">{{ typeName(badge.type) }}</span></li>
        <li class="stat"><fa-icon [icon]="faCalendarDays" /> Geldig tot <span class="stat-value">{{ formatDate(badge.validUntil) }}</span></li>
        <li class="stat" [class.blocked]="badge.status === 'Geblokkeerd'">
          <fa-icon [icon]="statusIcon(badge.status)" /> Status <span class="stat-value">{{ badge.status }}</span>
        </li>
      </ul>
    }
  `,
  styles: [`
    .blocked fa-icon { color: var(--color-danger); }
    /* Tablet: 2 tegels naast elkaar, anders past "Geen einddatum" niet in een tegel */
    @media (max-width: 1199.98px) {
      .stats { grid-auto-flow: row; grid-template-columns: repeat(2, minmax(0, 1fr)); }
    }
    /* Gsm: de tegels onder elkaar */
    @media (max-width: 767.98px) {
      .stats { grid-template-columns: minmax(0, 1fr); }
    }
  `]
})
export class MyBadgeStats {
  auth = inject(Auth);

  faCalendarDays = faCalendarDays;
  faIdBadge = faIdBadge;
  faTag = faTag;

  // De gedeelde functies uit badge-format.ts, zodat de template ze kan gebruiken
  formatDate = formatDate;
  typeName = typeName;
  statusIcon = statusIcon;
}
