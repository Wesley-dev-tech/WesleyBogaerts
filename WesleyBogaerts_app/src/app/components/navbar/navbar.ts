import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faBars, faRightFromBracket, faXmark } from '@fortawesome/free-solid-svg-icons';
import { Auth } from '../../services/auth';
import { Logout } from '../../services/logout';
import { NavLinks } from '../nav-links/nav-links';

// De navigatie in de kop. Vanaf 768px staan de links naast elkaar. Op een gsm staat er 1 knop Menu:
// die klapt een menu open onder de kop, met de links onder elkaar, de naam met de rol en Uitloggen.
// Het menu ligt over de pagina en sluit bij een klik op een link, bij Escape en bij Uitloggen.
@Component({
  selector: 'app-navbar',
  imports: [FaIconComponent, NavLinks],
  template: `
    <nav class="bar" aria-label="Hoofdmenu"><app-nav-links /></nav>

    <button type="button" class="btn btn-outline menu-button" [attr.aria-expanded]="menuOpen()"
            aria-controls="main-menu" (click)="toggleMenu()">
      <fa-icon [icon]="menuOpen() ? faXmark : faBars" /> Menu
    </button>

    @if (menuOpen()) {
      <div id="main-menu" class="menu">
        <nav aria-label="Hoofdmenu" (click)="closeMenu()"><app-nav-links /></nav>
        <div class="account">
          <span class="who">@if (auth.avatarUrl()) { <img class="avatar" [src]="auth.avatarUrl()" alt="" width="28" height="28" /> }<span class="name">{{ auth.fullName() }}</span><span class="role">{{ auth.roleName() }}</span></span>
          <button type="button" class="btn btn-outline" (click)="logout()">
            <fa-icon [icon]="faRightFromBracket" /> Uitloggen
          </button>
        </div>
      </div>
    }
  `,
  styles: [`
    /* Vanaf 768px: de links naast elkaar, de knop Menu en het uitklapmenu bestaan enkel op een gsm */
    .bar app-nav-links { display: flex; align-items: center; gap: var(--space-5); }
    .menu-button, .menu { display: none; }
    /* Op de marineblauwe kop heeft een knop een lichte rand, zoals Uitloggen */
    .btn-outline { --bs-btn-border-color: var(--color-surface); }
    /* Tablet: de links staan op een eigen rij onder het logo, in het midden */
    @media (max-width: 1099.98px) {
      .bar app-nav-links { justify-content: center; }
    }
    @media (max-width: 767.98px) {
      .bar { display: none; }
      .menu-button { display: inline-flex; }
      /* Het uitklapmenu: onder de kop over de volle breedte, het ligt over de pagina (en onder een venster) */
      .menu {
        position: absolute; top: 100%; left: 0; right: 0; z-index: 20;
        display: flex; flex-direction: column; padding-block: var(--space-2);
        background: var(--color-header); border-bottom: 1px solid var(--color-line);
      }
      .menu app-nav-links { display: flex; flex-direction: column; }
      /* Onder de links een lijn, dan de naam met de rol en de knop Uitloggen in het midden */
      .account {
        display: flex; flex-direction: column; align-items: center; gap: var(--space-2);
        margin-top: var(--space-2); padding-top: var(--space-3); padding-bottom: var(--space-2);
        border-top: 1px solid var(--color-line);
      }
      .who { display: inline-flex; align-items: center; gap: var(--space-2); white-space: nowrap; }
      .who .name { font-weight: 600; }
      /* De profielfoto, klein en rond, links van de naam */
      .who .avatar { width: 1.75rem; height: 1.75rem; border-radius: 50%; object-fit: cover; }
      .who .role { padding-left: var(--space-2); border-left: 1px solid var(--color-line); color: var(--color-line); }
    }
  `]
})
export class Navbar implements OnInit, OnDestroy {
  auth = inject(Auth);
  private session = inject(Logout);

  faBars = faBars;
  faRightFromBracket = faRightFromBracket;
  faXmark = faXmark;

  // true: het uitklapmenu op een gsm staat open
  menuOpen = signal(false);

  // Een pijlfunctie als veld, zodat removeEventListener dezelfde functie terugvindt
  private onKeydown = (event: KeyboardEvent) => {
    if (event.key === 'Escape') {
      this.closeMenu();
    }
  };

  // Escape sluit het menu
  ngOnInit() {
    document.addEventListener('keydown', this.onKeydown);
  }

  ngOnDestroy() {
    document.removeEventListener('keydown', this.onKeydown);
  }

  // De knop Menu: het menu openen of weer sluiten
  toggleMenu() {
    this.menuOpen.update(value => !value);
  }

  // Het menu sluiten (na een klik op een link, bij Escape en bij Uitloggen)
  closeMenu() {
    this.menuOpen.set(false);
  }

  // Uitloggen vanuit het menu: eerst het menu sluiten
  async logout() {
    this.closeMenu();
    await this.session.run();
  }
}
