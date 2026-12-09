import { Component, inject } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { Auth } from '../services/auth';
import { formatDate, statusIcon, typeName } from '../services/badge-format';

// Mijn badge: de gegevens van de eigen badge van een badgeowner op 1 regel
// en daaronder de serverruimtes die de badge opent, in een tabel
@Component({
  selector: 'app-badge-card',
  imports: [FaIconComponent],
  template: `
    @if (auth.user()?.badge; as badge) {
      <section class="panel table-panel">
        <div class="panel-head">
          <h2>Mijn badge</h2>
          <span class="count">{{ badge.rooms.length }} {{ badge.rooms.length === 1 ? 'serverruimte' : 'serverruimtes' }}</span>
        </div>
        <ul class="info-rows facts">
          <li><span class="label">Badge</span><span class="value">{{ badge.badgeNumber }}</span></li>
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
        <div class="table-scroll">
          <table class="data-table">
            <thead><tr><th>Serverruimte</th><th>Zaal</th><th>Datacenter</th></tr></thead>
            <tbody>
              @for (room of badge.rooms; track room.id) {
                <tr>
                  <td data-label="Serverruimte">{{ room.name }}</td>
                  <td data-label="Zaal">{{ room.hallName }}</td>
                  <td data-label="Datacenter">{{ room.datacenterName }}</td>
                </tr>
              } @empty {
                <tr><td class="empty" colspan="3">Je badge opent nog geen serverruimtes</td></tr>
              }
            </tbody>
          </table>
        </div>
      </section>
    }
  `,
  styles: [`
    .facts { flex: none; }
    .blocked fa-icon { color: var(--color-danger); }
    /* Breed scherm: de badgegegevens naast elkaar op 1 regel, elk als label en waarde */
    @media (min-width: 1200px) {
      /* Het kader is zo hoog als zijn inhoud; is de tabel langer dan het scherm, dan schuift ze binnen het kader */
      .table-scroll { min-height: 0; overflow-y: auto; }
      .facts { display: flex; gap: var(--space-5); }
      .facts > li { display: flex; gap: var(--space-2); }
      .facts .label { padding-right: 0; }
    }
  `]
})
export class BadgeCard {
  auth = inject(Auth);

  // De gedeelde functies uit badge-format.ts, zodat de template ze kan gebruiken
  formatDate = formatDate;
  typeName = typeName;
  statusIcon = statusIcon;
}
