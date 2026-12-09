import { Component, inject } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { Auth } from '../services/auth';
import { formatDate, statusIcon, typeName } from '../services/badge-format';

// Mijn badge: de gegevens van de eigen badge van een badgeowner, als rijen van een tabel
@Component({
  selector: 'app-badge-card',
  imports: [FaIconComponent],
  template: `
    @if (auth.user()?.badge; as badge) {
      <section class="panel card">
        <h2 class="panel-title"><span class="line-icon line-icon-badge" aria-hidden="true"></span> Mijn badge</h2>
        <ul class="info-rows">
          <li><span class="label">Badgenummer</span><span class="value">{{ badge.badgeNumber }}</span></li>
          <li><span class="label">Soort</span><span class="value">{{ typeName(badge.type) }}</span></li>
          <li><span class="label">Geldig van</span><span class="value">{{ formatDate(badge.validFrom) }}</span></li>
          <li><span class="label">Geldig tot</span><span class="value">{{ formatDate(badge.validUntil) }}</span></li>
          <li>
            <span class="label">Status</span>
            <span class="value" [class.blocked]="badge.status === 'Geblokkeerd'">
              <fa-icon [icon]="statusIcon(badge.status)" /> {{ badge.status }}
            </span>
          </li>
        </ul>
      </section>
    }
  `,
  styles: [`
    .card { display: flex; flex-direction: column; gap: var(--space-3); height: 100%; }
    /* De 5 rijen zijn samen even hoog als de 3 velden en de knop van een formulier ernaast */
    .info-rows li { height: var(--form-row-height); }
    .blocked fa-icon { color: var(--color-danger); }
  `]
})
export class BadgeCard {
  auth = inject(Auth);

  // De gedeelde functies uit badge-format.ts, zodat de template ze kan gebruiken
  formatDate = formatDate;
  typeName = typeName;
  statusIcon = statusIcon;
}
