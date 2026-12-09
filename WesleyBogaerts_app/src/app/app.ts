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
      </header>
    }

    <!-- class app-main: de pagina erin vult de rest van het scherm (zie styles.css) -->
    <main class="app-main" [class.full]="!auth.isLoggedIn()">
      <router-outlet />
    </main>
  `,
  styles: [`
    /* De kop: marineblauw met lichte tekst. Logo links, links ernaast, gebruiker rechts. */
    header {
      display: flex; align-items: center; gap: var(--space-6);
      height: var(--header-height); padding-inline: var(--space-6);
      background: var(--color-header); color: var(--color-surface);
    }
    .home, .home app-logo { display: flex; }
    .home { color: var(--color-surface); text-decoration: none; }
    nav { display: flex; align-items: center; gap: var(--space-5); }
    /* Een link met een koraalkleurige streep op een kleine afstand onder de tekst als hij actief is */
    nav a {
      display: inline-flex; align-items: center; gap: var(--space-2);
      padding-block: var(--space-2); border-bottom: 3px solid transparent;
      color: var(--color-surface); font-weight: 600; text-decoration: none; white-space: nowrap;
    }
    nav a.active { border-bottom-color: var(--color-accent); }
    .user { display: flex; align-items: center; gap: var(--space-4); margin-left: auto; }
    .who { font-size: var(--text-sm); white-space: nowrap; }
    /* Uitloggen: dezelfde marineblauwe knop, met een lichte rand zodat hij zichtbaar is op de marineblauwe kop */
    .user .btn-outline {
      --bs-btn-border-color: var(--color-surface);
      --bs-btn-hover-bg: var(--color-surface); --bs-btn-hover-color: var(--color-ink); --bs-btn-hover-border-color: var(--color-surface);
      --bs-btn-active-bg: var(--color-surface); --bs-btn-active-color: var(--color-ink); --bs-btn-active-border-color: var(--color-surface);
    }

    /* De inhoud vult exact de rest van het scherm */
    main { height: calc(100dvh - var(--header-height)); padding: var(--space-5) var(--space-6); }
    main.full { height: 100dvh; padding: 0; }

    /* Gsm en tablet: logo en uitloggen op de eerste rij, de links op een eigen rij eronder.
       De pagina mag hier langer zijn dan het scherm, dus geen vaste hoogte. */
    @media (max-width: 1023.98px) {
      header { flex-wrap: wrap; height: auto; gap: 0 var(--space-3); padding: var(--space-3) var(--space-4) 0; }
      nav { order: 3; width: 100%; justify-content: center; }
      .who { display: none; }
      main { height: auto; min-height: calc(100dvh - 7rem); padding: var(--space-4); }
      main.full { min-height: 100dvh; }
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
