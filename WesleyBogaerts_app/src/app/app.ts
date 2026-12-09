import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faIdBadge, faRightFromBracket, faServer, faUser, faUserTie, faUsers } from '@fortawesome/free-solid-svg-icons';
import { Logo } from './brand/logo';
import { Auth } from './services/auth';
import { BadgeownerStore } from './services/badgeowner-store';
import { BadgeownerFilter } from './services/badgeowner-filter';
import { NewBadgeownerDraft } from './services/new-badgeowner-draft';
import { Lookups } from './services/lookups';
import { ClientStore } from './services/client-store';
import { ClientDraft } from './services/client-draft';
import { ClientFilter } from './services/client-filter';
import { InfrastructureStore } from './services/infrastructure-store';
import { ProfileDialogState } from './services/profile-dialog';
import { ProfileDialog } from './components/profile-dialog';

// De schil van de app: de kop met het menu en de gebruiker, daaronder de pagina die de router kiest
@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, FaIconComponent, Logo, ProfileDialog],
  template: `
    <!-- De kop staat er enkel als je ingelogd bent: de loginpagina vult zelf het hele scherm -->
    @if (auth.isLoggedIn()) {
      <header>
        <a routerLink="/" class="home" aria-label="AccessDesk, naar de startpagina"><app-logo /></a>

        <nav>
          @if (auth.canViewBadgeowners()) {
            <a routerLink="/badgeowners" routerLinkActive="active">
              <fa-icon [icon]="faUsers" /> Badgeowners
            </a>
          }
          @if (auth.canManageClients()) {
            <a routerLink="/clients" routerLinkActive="active">
              <fa-icon [icon]="faUserTie" /> Clients
            </a>
          }
          @if (auth.canManageInfrastructure()) {
            <a routerLink="/infrastructuur" routerLinkActive="active">
              <fa-icon [icon]="faServer" /> <span class="long">Infrastructuur</span><span class="short">Infra</span>
            </a>
          }
          @if (auth.hasRole('badgeowner')) {
            <a routerLink="/profile" routerLinkActive="active">
              <fa-icon [icon]="faIdBadge" /> Mijn badge
            </a>
          }
          <!-- Mijn profiel is geen pagina maar een venster boven de pagina waar je bent -->
          <button type="button" (click)="profileDialog.show()">
            <fa-icon [icon]="faUser" /> <span class="long">Mijn profiel</span><span class="short">Profiel</span>
          </button>
        </nav>

        <div class="user">
          <span class="who">
            <span class="line-icon line-icon-user" aria-hidden="true"></span>
            <span class="name">{{ auth.fullName() }}</span>
            <span class="role">{{ auth.roleName() }}</span>
          </span>
          <button type="button" class="btn btn-outline" (click)="logout()">
            <fa-icon [icon]="faRightFromBracket" /> Uitloggen
          </button>
        </div>
      </header>

      @if (profileDialog.open()) {
        <app-profile-dialog />
      }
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
      position: relative; z-index: 1; border-bottom: 1px solid var(--color-line);
    }
    .home, .home app-logo { display: flex; }
    .home { color: var(--color-surface); text-decoration: none; }
    nav { display: flex; align-items: center; gap: var(--space-5); }
    /* Een link met een koraalkleurige streep op een kleine afstand onder de tekst als hij actief is */
    nav a, nav button {
      display: inline-flex; align-items: center; gap: var(--space-2);
      padding-block: var(--space-2); border-bottom: 3px solid transparent;
      color: var(--color-surface); font-weight: 600; text-decoration: none; white-space: nowrap;
    }
    /* De knop Mijn profiel ziet er exact uit als een link: geen vlak, geen rand, hetzelfde lettertype */
    /* Een lang woord heeft een korte vorm voor de balk op een gsm */
    nav .short { display: none; }
    nav button { padding-inline: 0; border-width: 0 0 3px; background: none; font: inherit; font-weight: 600; cursor: pointer; }
    nav a.active { border-bottom-color: var(--color-accent); }
    .user { display: flex; align-items: center; gap: var(--space-4); margin-left: auto; }
    /* Wie er ingelogd is: icoon, naam in het vet en de rol in lichtblauw achter een dunne lijn,
       even hoog als de knop ernaast en verticaal in het midden */
    .who {
      display: inline-flex; align-items: center; gap: var(--space-2);
      height: var(--button-height); font-size: var(--button-font-size); white-space: nowrap;
    }
    .who .line-icon { width: 1.25rem; height: 1.25rem; color: var(--color-line); }
    .who .name { font-weight: 600; }
    .who .role { padding-left: var(--space-2); border-left: 1px solid var(--color-line); color: var(--color-line); }
    /* Uitloggen: dezelfde marineblauwe knop, met een lichte rand zodat hij zichtbaar is op de marineblauwe kop */
    .user .btn-outline {
      --bs-btn-border-color: var(--color-surface);
    }

    /* De inhoud vult de rest van het scherm; is een pagina langer, dan schuift ze onder de kop */
    main { position: relative; z-index: 1; height: calc(100dvh - var(--header-height)); padding: var(--space-4) clamp(1.5rem, 4vw, 5rem); overflow: auto; }
    main.full { height: 100dvh; padding: 0; }

    /* Gsm en tablet: logo en uitloggen op de eerste rij, de links op een eigen rij eronder.
       De pagina mag hier langer zijn dan het scherm, dus geen vaste hoogte. */
    @media (max-width: 1099.98px) {
      header { flex-wrap: wrap; height: auto; gap: 0 var(--space-3); padding: var(--space-3) var(--space-4) 0; }
      /* Passen niet alle links op 1 rij (superadmin op een gsm), dan lopen ze door op een tweede rij */
      nav { order: 3; width: 100%; justify-content: center; flex-wrap: wrap; column-gap: var(--space-5); row-gap: 0; }
      .who { display: none; }
      main { height: auto; min-height: calc(100dvh - 7rem); padding: var(--space-4); }
      main.full { min-height: 100dvh; }
    }

    /* Gsm: de links staan in een vaste balk onderaan het scherm, naast elkaar en even breed, het icoon boven
       een kort woord. De kop houdt enkel het logo en Uitloggen. De balk ligt boven de pagina maar onder een
       venster (.overlay heeft z-index 30); kop en main maken daarom hier geen eigen laag. */
    @media (max-width: 767.98px) {
      header { padding-bottom: var(--space-3); z-index: auto; }
      nav {
        position: fixed; left: 0; right: 0; bottom: 0; z-index: 20; width: auto; height: 3.5rem;
        display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); align-items: stretch; gap: 0;
        background: var(--color-header); border-top: 1px solid var(--color-line);
      }
      nav a, nav button {
        flex-direction: column; justify-content: center; gap: var(--space-1); padding: 0;
        border-bottom: 0; border-top: 3px solid transparent; font-size: 0.75rem;
      }
      nav a.active { border-top-color: var(--color-accent); }
      nav .long { display: none; }
      nav .short { display: inline; }
      /* Onderaan ruimte zo hoog als de balk, zodat de balk nooit inhoud bedekt */
      main { z-index: auto; padding-bottom: calc(3.5rem + var(--space-4)); }
      main.full { padding-bottom: 0; }
    }
  `]
})
export class App {
  auth = inject(Auth);
  private router = inject(Router);
  private badgeownerStore = inject(BadgeownerStore);
  private badgeownerFilter = inject(BadgeownerFilter);
  private draft = inject(NewBadgeownerDraft);
  private lookups = inject(Lookups);
  private clientStore = inject(ClientStore);
  private clientDraft = inject(ClientDraft);
  private clientFilter = inject(ClientFilter);
  private infrastructureStore = inject(InfrastructureStore);
  profileDialog = inject(ProfileDialogState);

  faIdBadge = faIdBadge;
  faRightFromBracket = faRightFromBracket;
  faUser = faUser;
  faUsers = faUsers;
  faUserTie = faUserTie;
  faServer = faServer;

  // Uitloggen op de server, alles van deze gebruiker wissen en naar de loginpagina gaan
  async logout() {
    await this.auth.logout();
    this.profileDialog.close();
    // De volgende gebruiker mag niets meer zien van de vorige: alle stores leegmaken
    this.badgeownerStore.clear();
    this.badgeownerFilter.clear();
    this.draft.reset();
    this.lookups.clear();
    this.clientStore.clear();
    this.clientDraft.startNew();
    this.clientFilter.clear();
    this.infrastructureStore.clear();
    this.router.navigate(['/login']);
  }
}
