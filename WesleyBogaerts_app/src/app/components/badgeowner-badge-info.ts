import { Component, inject } from '@angular/core';
import { BadgeownerStore } from '../services/badgeowner-store';
import { formatDate, typeName } from '../services/badge-format';

// Kader Badge om enkel te lezen (security en client): nummer, soort en geldigheid.
// De status staat al in de werkbalk bovenaan de pagina.
@Component({
  selector: 'app-badgeowner-badge-info',
  template: `
    @if (store.detail(); as detail) {
      <section class="panel card">
        <div class="panel-head"><h2>Badge</h2></div>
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
    /* Zelfde opbouw als de formulieren van NOC: de kop met de titel, daaronder de gegevens.
       Het kader is even hoog als de kaders ernaast. */
    .card { height: 100%; padding-top: var(--space-4); padding-inline: var(--space-5); }
    @media (max-width: 767.98px) {
      .card { padding-inline: var(--space-4); }
    }
    .card .panel-head { margin-bottom: var(--field-gap); }
    .card .info-rows { gap: var(--space-3); }
  `]
})
export class BadgeownerBadgeInfo {
  store = inject(BadgeownerStore);

  // De gedeelde functies uit badge-format.ts, zodat de template ze kan gebruiken
  formatDate = formatDate;
  typeName = typeName;
}
