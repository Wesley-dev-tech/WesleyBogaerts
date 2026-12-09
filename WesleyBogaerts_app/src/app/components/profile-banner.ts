import { Component, computed, inject } from '@angular/core';
import { Auth } from '../services/auth';
import { ServerRoom } from '../brand/server-room';
import { BadgeCard } from './badge-card';

// Wat elke rol mag, uit de rollen van de opdracht
const ROLE_RIGHTS = {
  superadmin: ['Volledige toegang tot alles'],
  noc: ['Clients beheren', 'Badgeowners beheren'],
  security: ['Gegevens van badgeowners raadplegen', 'Status van badges raadplegen'],
  client: ['Badgeowners aanmaken', 'Langdurige en tijdelijke badges'],
  badgeowner: ['Je persoonlijke gegevens aanpassen'],
};

// De band bovenaan Mijn profiel: een beeld van een serverruimte over de volle breedte als achtergrond.
// Links staat de begroeting met je company (je rol staat al in de kop), rechts zwevende kaders: je badge en je serverruimtes
// (badgeowner) of wat je mag doen (andere rollen). Elk gegeven staat maar 1 keer op de pagina.
@Component({
  selector: 'app-profile-banner',
  imports: [ServerRoom, BadgeCard],
  template: `
    <div class="banner">
      <app-server-room class="art" />

      @if (auth.user(); as user) {
        <div class="content">
          <div class="welcome">
            <h1>Welkom, {{ user.firstName }}</h1>
            @if (user.companyName) {
              <p>{{ user.companyName }}</p>
            }
          </div>

          <div class="cards">
          <app-badge-card />

          @if (user.badge; as badge) {
            <section class="panel">
              <h2 class="panel-title"><span class="line-icon line-icon-door" aria-hidden="true"></span> Serverruimtes</h2>
              <ul class="info-rows rooms">
                @for (room of badge.rooms; track room.id) {
                  <li><span class="label">{{ room.name }}</span><span class="value">{{ room.datacenterName }}, {{ room.hallName }}</span></li>
                } @empty {
                  <li><span class="value">Je badge opent nog geen serverruimtes</span></li>
                }
              </ul>
            </section>
          } @else {
            <section class="panel">
              <h2 class="panel-title"><span class="line-icon line-icon-shield" aria-hidden="true"></span> Wat je mag doen</h2>
              <ul class="info-rows">
                @for (right of rights(); track right) {
                  <li><span class="value">{{ right }}</span></li>
                }
              </ul>
            </section>
          }
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    /* Het beeld vult de hele band, de begroeting en het kader liggen erop */
    .banner { position: relative; height: 100%; min-height: 14rem; overflow: hidden; }
    .art { position: absolute; inset: 0; display: block; }
    .content {
      position: relative; height: 100%; padding: var(--space-6);
      display: flex; align-items: center; justify-content: space-between; gap: var(--space-6);
    }
    /* Lichte tekst op het donkere beeld */
    .welcome { color: var(--color-surface); white-space: nowrap; }
    .welcome h1 { margin: 0; color: var(--color-surface); font-size: 2.5rem; font-weight: 600; line-height: 1.1; }
    .welcome p { margin: var(--space-2) 0 0; font-size: var(--text-lg); }
    /* Rechts de zwevende kaders naast elkaar, even hoog */
    .cards { display: flex; align-items: stretch; gap: var(--space-5); max-height: 100%; }
    .cards > * { width: 22rem; }
    /* Gsm en tablet: de begroeting boven het kader, het kader over de volle breedte */
    @media (max-width: 1023.98px) {
      .content { flex-direction: column; align-items: stretch; padding: var(--space-4); }
      .welcome h1 { font-size: var(--text-2xl); }
      .cards { flex-direction: column; }
      .cards > * { width: auto; }
    }
  `]
})
export class ProfileBanner {
  auth = inject(Auth);

  // Wat de ingelogde gebruiker mag, volgens zijn rol
  rights = computed(() => {
    const user = this.auth.user();
    return user === null ? [] : ROLE_RIGHTS[user.role];
  });
}
