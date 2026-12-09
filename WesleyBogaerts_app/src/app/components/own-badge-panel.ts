import { Component, inject } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faDoorOpen } from '@fortawesome/free-solid-svg-icons';
import { Auth } from '../services/auth';
import { formatDate, statusIcon, typeName } from '../services/badge-format';

// Mijn badge: de eigen badge van een badgeowner en de serverruimtes die hij opent
@Component({
  selector: 'app-own-badge-panel',
  imports: [FaIconComponent],
  template: `
    @if (auth.user()?.badge; as badge) {
      <section class="panel">
        <h2>Mijn badge</h2>

        <dl class="facts">
          <div>
            <dt>Badgenummer</dt>
            <dd>{{ badge.badgeNumber }}</dd>
          </div>
          <div>
            <dt>Soort</dt>
            <dd>{{ typeName(badge.type) }}</dd>
          </div>
          <div>
            <dt>Geldig van</dt>
            <dd>{{ formatDate(badge.validFrom) }}</dd>
          </div>
          <div>
            <dt>Geldig tot</dt>
            <dd>{{ formatDate(badge.validUntil) }}</dd>
          </div>
          <div>
            <dt>Status</dt>
            <dd class="status" [class.blocked]="badge.status === 'Geblokkeerd'">
              <fa-icon [icon]="statusIcon(badge.status)" /> {{ badge.status }}
            </dd>
          </div>
        </dl>

        <h3>Serverruimtes die je badge opent</h3>
        <ul class="rooms">
          @for (room of badge.rooms; track room.id) {
            <li class="room">
              <fa-icon [icon]="faDoorOpen" />
              <span>
                <span class="name">{{ room.name }}</span>
                <span class="where">{{ room.datacenterName }}, {{ room.hallName }}</span>
              </span>
            </li>
          } @empty {
            <li class="room">Je badge opent nog geen serverruimtes</li>
          }
        </ul>
      </section>
    }
  `,
  styles: [`
    h2 { margin-bottom: var(--space-4); }
    h3 { font-size: var(--text-base); font-weight: 600; margin: var(--space-5) 0 var(--space-3); }
    .facts { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: var(--space-4); margin: 0; }
    .facts dt { font-size: var(--text-sm); font-weight: 600; }
    .facts dd { margin: 0; white-space: nowrap; }
    .status { display: inline-flex; align-items: center; gap: var(--space-2); }
    .status.blocked fa-icon { color: var(--color-danger); }
    .rooms {
      display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: var(--space-3);
      list-style: none; margin: 0; padding: 0;
    }
    .room {
      display: flex; align-items: center; gap: var(--space-3);
      border: 1px solid var(--color-line); border-radius: var(--radius-md); padding: var(--space-3);
    }
    .name { display: block; font-weight: 600; }
    .where { display: block; font-size: var(--text-sm); }
    @media (max-width: 767.98px) {
      .facts { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    }
  `]
})
export class OwnBadgePanel {
  auth = inject(Auth);

  faDoorOpen = faDoorOpen;

  // De gedeelde functies uit badge-format.ts, zodat de template ze kan gebruiken
  formatDate = formatDate;
  typeName = typeName;
  statusIcon = statusIcon;
}
