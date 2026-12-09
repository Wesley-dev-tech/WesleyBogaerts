import { Component, inject } from '@angular/core';
import { BadgeownerStore } from '../services/badgeowner-store';

// Kader Persoon om enkel te lezen (security en client): dezelfde gegevens als het formulier voor NOC
@Component({
  selector: 'app-badgeowner-person-info',
  template: `
    @if (store.detail(); as detail) {
      <section class="panel card">
        <div class="panel-head"><h2>Persoon</h2></div>
        <ul class="info-rows">
          <li><span class="label">Voornaam</span><span class="value">{{ detail.firstName }}</span></li>
          <li><span class="label">Achternaam</span><span class="value">{{ detail.lastName }}</span></li>
          <li><span class="label">E-mail</span><span class="value">{{ detail.email }}</span></li>
          <li><span class="label">Telefoon</span><span class="value">{{ detail.phone || 'Niet ingevuld' }}</span></li>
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
export class BadgeownerPersonInfo {
  store = inject(BadgeownerStore);
}
