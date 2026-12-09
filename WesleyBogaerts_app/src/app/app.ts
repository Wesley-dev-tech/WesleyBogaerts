import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faRightFromBracket, faUser } from '@fortawesome/free-solid-svg-icons';
import { Logo } from './brand/logo';
import { Auth } from './services/auth';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, FaIconComponent, Logo],
  template: `
    <!-- De kop staat er enkel als je ingelogd bent: de loginpagina vult zelf het hele scherm -->
    @if (auth.isLoggedIn()) {
      <header>
        <div class="bar">
          <a routerLink="/" class="home" aria-label="AccessDesk, naar de startpagina"><app-logo /></a>

          <nav>
            <a routerLink="/profile" routerLinkActive="active">
              <fa-icon [icon]="faUser" /> Mijn profiel
            </a>
          </nav>

          <div class="user">
            <span class="who">{{ auth.fullName() }}, {{ auth.roleName() }}</span>
            <button type="button" class="btn btn-outline" (click)="logout()">
              <fa-icon [icon]="faRightFromBracket" /> Uitloggen
            </button>
          </div>
        </div>
      </header>
    }

    <main [class.full]="!auth.isLoggedIn()">
      <router-outlet />
    </main>
  `,
  styles: [`
    header { background: var(--color-header); color: var(--color-surface); }
    .bar, main { max-width: var(--content-width); margin: 0 auto; padding-inline: var(--space-4); }
    .bar { display: flex; align-items: center; gap: var(--space-5); min-height: 60px; }
    .home { color: var(--color-surface); text-decoration: none; }
    nav { display: flex; gap: var(--space-5); }
    nav a {
      display: inline-flex; align-items: center; gap: var(--space-2);
      color: var(--color-surface); font-weight: 600; text-decoration: none; white-space: nowrap;
      padding-block: var(--space-2); border-bottom: 2px solid transparent;
    }
    nav a.active { border-bottom-color: var(--color-accent); }
    .user { display: flex; align-items: center; gap: var(--space-3); margin-left: auto; }
    .who { font-size: var(--text-sm); white-space: nowrap; }
    /* Uitloggen op de donkere kop: lichte rand en tekst, bij hover licht vlak met donkere tekst */
    .user .btn-outline {
      --bs-btn-color: var(--color-surface); --bs-btn-border-color: var(--color-surface);
      --bs-btn-hover-bg: var(--color-surface); --bs-btn-hover-color: var(--color-ink); --bs-btn-hover-border-color: var(--color-surface);
      --bs-btn-active-bg: var(--color-surface); --bs-btn-active-color: var(--color-ink); --bs-btn-active-border-color: var(--color-surface);
    }
    main { padding-block: var(--space-6); }
    main.full { max-width: none; padding: 0; }

    /* Smal scherm: logo en uitloggen op de eerste rij, de links op een eigen rij eronder */
    @media (max-width: 767.98px) {
      .bar { flex-wrap: wrap; row-gap: 0; padding-block: var(--space-2); }
      nav { order: 3; width: 100%; justify-content: center; }
      .who { display: none; }
      main { padding-block: var(--space-5); }
    }
  `]
})
export class App {
  auth = inject(Auth);
  private router = inject(Router);

  faRightFromBracket = faRightFromBracket;
  faUser = faUser;

  async logout() {
    await this.auth.logout();
    // Hier komen straks ook de stores van badgeowners en clients: store.clear()
    this.router.navigate(['/login']);
  }
}
