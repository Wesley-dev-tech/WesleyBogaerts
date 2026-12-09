import { Component, computed, inject } from '@angular/core';
import { Auth } from '../services/auth';
import { ServerRoom } from '../brand/server-room';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faEnvelope, faIdBadge, faPhone } from '@fortawesome/free-solid-svg-icons';
import { formatDate } from '../services/badge-format';

// Wat elke rol mag, uit de rollen van de opdracht
const ROLE_RIGHTS = {
  superadmin: ['Volledige toegang tot alles'],
  noc: ['Clients beheren', 'Badgeowners beheren'],
  security: ['Gegevens van badgeowners raadplegen', 'Status van badges raadplegen'],
  client: ['Badgeowners aanmaken', 'Langdurige en tijdelijke badges'],
  badgeowner: ['Je persoonlijke gegevens aanpassen'],
};

// De band bovenaan Mijn profiel: een beeld van een serverruimte over de volle breedte als achtergrond.
// Links staat de begroeting met je rol en company, rechts 1 zwevend kader: je serverruimtes (badgeowner)
// of wat je mag doen (andere rollen).
@Component({
  selector: 'app-profile-banner',
  imports: [ServerRoom, FaIconComponent],
  template: `
    <div class="banner">
      <app-server-room class="art" />

      @if (auth.user(); as user) {
        <div class="content">
          <div class="welcome">
            <h1>Welkom, {{ user.firstName }}</h1>
            <p>{{ auth.roleName() }}@if (user.companyName) { bij {{ user.companyName }}}</p>
            <!-- Je gegevens in het kort, zoals de contactgegevens op de kaart van een datacenter -->
            <ul class="facts">
              <li><fa-icon [icon]="faEnvelope" /> {{ user.email }}</li>
              @if (user.phone) {
                <li><fa-icon [icon]="faPhone" /> {{ user.phone }}</li>
              }
              @if (user.badge; as badge) {
                <li><fa-icon [icon]="faIdBadge" /> Badge {{ badge.badgeNumber }}, {{ badge.status }}@if (badge.validUntil) {, geldig tot {{ formatDate(badge.validUntil) }}} @else {, geen einddatum}</li>
              }
            </ul>
          </div>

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
    .facts { list-style: none; margin: var(--space-5) 0 0; padding: var(--space-4) 0 0; border-top: 1px solid var(--color-line); display: flex; flex-direction: column; gap: var(--space-3); }
    .facts li { display: flex; align-items: center; gap: var(--space-3); }
    .facts fa-icon { width: 1.25rem; color: var(--color-line); }
    .panel { width: 28rem; max-height: 100%; }
    .info-rows > li { grid-template-columns: 6rem minmax(0, 1fr); }
    .info-rows li:last-child { border-bottom: 0; }
    /* Gsm en tablet: de begroeting boven het kader, het kader over de volle breedte */
    @media (max-width: 1023.98px) {
      .content { flex-direction: column; align-items: stretch; padding: var(--space-4); }
      .welcome h1 { font-size: var(--text-2xl); }
      .panel { width: auto; }
    }
  `]
})
export class ProfileBanner {
  auth = inject(Auth);

  faEnvelope = faEnvelope;
  faIdBadge = faIdBadge;
  faPhone = faPhone;

  // De gedeelde functie uit badge-format.ts, zodat de template ze kan gebruiken
  formatDate = formatDate;

  // Wat de ingelogde gebruiker mag, volgens zijn rol
  rights = computed(() => {
    const user = this.auth.user();
    return user === null ? [] : ROLE_RIGHTS[user.role];
  });
}
