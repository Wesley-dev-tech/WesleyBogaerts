import { Component, inject } from '@angular/core';
import { BadgeownerStore } from '../services/badgeowner-store';
import { formatDate, typeName } from '../services/badge-format';

// Kader Badge om enkel te lezen (security en client): nummer, soort en geldigheid.
// De status staat al in het kader op de band.
@Component({
  selector: 'app-badgeowner-badge-info',
  template: `
    @if (store.detail(); as detail) {
      <section class="panel card">
        <h2 class="panel-title"><span class="line-icon line-icon-badge" aria-hidden="true"></span> Badge</h2>
        <ul class="info-rows">
          <li><span class="label">Badgenummer</span><span class="value">{{ detail.badgeNumber }}</span></li>
          <li><span class="label">Soort</span><span class="value">{{ typeName(detail.type) }}</span></li>
          <li><span class="label">Geldig van</span><span class="value">{{ formatDate(detail.validFrom) }}</span></li>
          <li><span class="label">Geldig tot</span><span class="value">{{ formatDate(detail.validUntil) }}</span></li>
        </ul>
      </section>
    }
  `,
  styles: [`
    .card { height: 100%; }
    .card .panel-title { margin-bottom: var(--field-gap); }
    .card .info-rows { gap: var(--space-3); }
  `]
})
export class BadgeownerBadgeInfo {
  store = inject(BadgeownerStore);

  // De gedeelde functies uit badge-format.ts, zodat de template ze kan gebruiken
  formatDate = formatDate;
  typeName = typeName;
}
