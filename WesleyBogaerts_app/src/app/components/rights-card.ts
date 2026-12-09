import { Component, computed, inject } from '@angular/core';
import { Auth } from '../services/auth';

// Wat elke rol mag, uit de rollen van de opdracht
const ROLE_RIGHTS = {
  superadmin: ['Volledige toegang tot alles'],
  noc: ['Clients beheren', 'Badgeowners beheren'],
  security: ['Gegevens van badgeowners raadplegen', 'Status van badges raadplegen'],
  client: ['Badgeowners aanmaken', 'Langdurige en tijdelijke badges'],
  badgeowner: ['Je persoonlijke gegevens aanpassen'],
};

// Wat je mag doen: de rechten van de ingelogde gebruiker volgens zijn rol (rollen zonder badge)
@Component({
  selector: 'app-rights-card',
  template: `
    <section class="panel card">
      <h2 class="panel-title"><span class="line-icon line-icon-shield" aria-hidden="true"></span> Wat je mag doen</h2>
      <ul class="info-rows">
        @for (right of rights(); track right) {
          <li><span class="value">{{ right }}</span></li>
        }
      </ul>
    </section>
  `,
  styles: [`
    .card { height: 100%; }
  `]
})
export class RightsCard {
  private auth = inject(Auth);

  // Wat de ingelogde gebruiker mag, volgens zijn rol
  rights = computed(() => {
    const user = this.auth.user();
    return user === null ? [] : ROLE_RIGHTS[user.role];
  });
}
