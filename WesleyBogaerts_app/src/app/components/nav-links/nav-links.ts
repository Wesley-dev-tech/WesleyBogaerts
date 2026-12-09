import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faEnvelope, faIdBadge, faServer, faUser, faUserTie, faUsers } from '@fortawesome/free-solid-svg-icons';
import { Auth } from '../../services/auth';

// De links van het menu, volgens de rol van de gebruiker. De navbar toont ze 2 keer: naast elkaar in de kop
// (vanaf 768px) en onder elkaar in het uitklapmenu (gsm).
@Component({
  selector: 'app-nav-links',
  imports: [RouterLink, RouterLinkActive, FaIconComponent],
  template: `
    @if (auth.canViewBadgeowners()) {
      <a routerLink="/badgeowners" routerLinkActive="active"><fa-icon [icon]="faUsers" [fixedWidth]="true" /> Badgeowners</a>
    }
    @if (auth.canManageClients()) {
      <a routerLink="/clients" routerLinkActive="active"><fa-icon [icon]="faUserTie" [fixedWidth]="true" /> Clients</a>
    }
    @if (auth.canManageInfrastructure()) {
      <a routerLink="/infrastructuur" routerLinkActive="active"><fa-icon [icon]="faServer" [fixedWidth]="true" /> Infrastructuur</a>
    }
    @if (auth.hasRole('badgeowner')) {
      <a routerLink="/mijn-badge" routerLinkActive="active"><fa-icon [icon]="faIdBadge" [fixedWidth]="true" /> Mijn badge</a>
    }
    <a routerLink="/profile" routerLinkActive="active"><fa-icon [icon]="faUser" [fixedWidth]="true" /> Mijn profiel</a>
    <a routerLink="/contact" routerLinkActive="active"><fa-icon [icon]="faEnvelope" [fixedWidth]="true" /> Contact</a>
  `,
  styles: [`
    /* Een link met een koraalkleurige streep op een kleine afstand onder de tekst als hij actief is */
    a {
      display: inline-flex; align-items: center; gap: var(--space-2);
      padding-block: var(--space-2); border-bottom: 3px solid transparent;
      color: var(--color-surface); font-weight: 600; text-decoration: none; white-space: nowrap;
    }
    a.active { border-bottom-color: var(--color-accent); }
    /* Gsm, in het uitklapmenu: elke link een rij van dezelfde hoogte, de koraal streep links van de actieve link */
    @media (max-width: 767.98px) {
      a {
        display: flex; min-height: 2.75rem; padding: 0 var(--space-4);
        border-bottom: 0; border-left: 3px solid transparent;
      }
      a.active { border-left-color: var(--color-accent); }
    }
  `]
})
export class NavLinks {
  auth = inject(Auth);

  faEnvelope = faEnvelope;
  faIdBadge = faIdBadge;
  faServer = faServer;
  faUser = faUser;
  faUsers = faUsers;
  faUserTie = faUserTie;
}
