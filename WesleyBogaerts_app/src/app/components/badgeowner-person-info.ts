import { Component, inject } from '@angular/core';
import { BadgeownerStore } from '../services/badgeowner-store';

// Kader Persoon om enkel te lezen (security en client): dezelfde gegevens als het formulier voor NOC
@Component({
  selector: 'app-badgeowner-person-info',
  template: `
    @if (store.detail(); as detail) {
      <section class="panel card">
        <h2 class="panel-title"><span class="line-icon line-icon-user" aria-hidden="true"></span> Persoon</h2>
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
    .card { height: 100%; }
    .card .panel-title { margin-bottom: var(--field-gap); }
    .card .info-rows { gap: var(--space-3); }
  `]
})
export class BadgeownerPersonInfo {
  store = inject(BadgeownerStore);
}
