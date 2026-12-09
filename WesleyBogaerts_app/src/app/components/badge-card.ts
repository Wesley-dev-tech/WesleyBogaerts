import { Component, inject } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { Auth } from '../services/auth';
import { formatDate, statusIcon, typeName } from '../services/badge-format';

// Mijn badge: de gegevens van de eigen badge van een badgeowner en de serverruimtes die hij opent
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
        <h3 class="sub">Serverruimtes</h3>
        <ul class="info-rows rooms">
          @for (room of badge.rooms; track room.id) {
            <li><span class="label">{{ room.name }}</span><span class="value">{{ room.datacenterName }}, {{ room.hallName }}</span></li>
          } @empty {
            <li><span class="value">Je badge opent nog geen serverruimtes</span></li>
          }
        </ul>
      </section>
    }
  `,
  styles: [`
    /* Het kader is vast: titel en badgegegevens blijven staan, enkel de lijst van serverruimtes
       schuift binnen het kader als er meer ruimtes zijn dan er passen */
    .card { height: 100%; display: flex; flex-direction: column; }
    .card > * { flex: none; }
    /* Zelfde ruimte onder de titel als in de formulieren ernaast, en wat meer lucht tussen de rijen */
    .card > .panel-title { margin-bottom: var(--field-gap); }
    .card .info-rows { gap: 0.6rem; }
    .card > .rooms { flex: 1; min-height: 0; overflow-y: auto; scrollbar-width: thin; scrollbar-color: var(--color-line) transparent; }
    /* Tussentitel in het kader, met een dunne lijn erboven: even veel ruimte boven als onder de lijn */
    .sub { margin: var(--space-4) 0 var(--space-3); padding-top: var(--space-4); border-top: 1px solid var(--color-line); font-size: var(--text-lg); font-weight: 500; }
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
