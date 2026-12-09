import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faCircleExclamation, faUserPlus } from '@fortawesome/free-solid-svg-icons';
import { Auth } from '../services/auth';
import { BadgeownerStore } from '../services/badgeowner-store';
import { BadgeownerTable } from '../components/badgeowner-table';

// De lijst met badgeowners: titel, knop voor een nieuwe badgeowner en de tabel die de rest van de hoogte vult.
// De lijst wordt elke 5 seconden opnieuw opgehaald, zodat een nieuwe status vanzelf verschijnt.
@Component({
  selector: 'app-badgeowners',
  imports: [RouterLink, FaIconComponent, BadgeownerTable],
  template: `
    <div class="screen">
      <div class="title">
        <h1>Badgeowners</h1>
        @if (canCreate()) {
          <a routerLink="/badgeowners/new" class="btn btn-primary">
            <fa-icon [icon]="faUserPlus" /> Nieuwe badgeowner
          </a>
        }
      </div>

      @if (errorMessage()) {
        <div class="panel error">
          <p class="form-error"><fa-icon [icon]="faCircleExclamation" /> {{ errorMessage() }}</p>
        </div>
      }

      <app-badgeowner-table />
    </div>
  `,
  styles: [`
    /* Titel bovenaan, de tabel vult de rest van de hoogte onder de kop */
    .screen { display: flex; flex-direction: column; gap: var(--space-4); height: 100%; }
    .title { display: flex; align-items: center; justify-content: space-between; gap: var(--space-3); }
    h1 { margin: 0; white-space: nowrap; }
    .error { flex: none; padding: var(--space-4) var(--space-6); }
    .error p { margin: 0; }
    app-badgeowner-table { display: block; flex: 1; min-height: 0; }
    /* Gsm en tablet: de pagina mag langer zijn dan het scherm */
    @media (max-width: 1023.98px) {
      .screen { height: auto; }
    }
    /* Gsm: titel en knop onder elkaar in het midden */
    @media (max-width: 767.98px) {
      .title { flex-direction: column; }
    }
  `]
})
export class Badgeowners implements OnInit, OnDestroy {
  private auth = inject(Auth);
  private store = inject(BadgeownerStore);
  private router = inject(Router);

  // Enkel superadmin, NOC en client maken badgeowners aan
  canCreate = this.auth.canCreateBadgeowners;

  errorMessage = signal('');
  faUserPlus = faUserPlus;
  faCircleExclamation = faCircleExclamation;

  private timer: ReturnType<typeof setInterval> | undefined;
  private refreshing = false;   // true: er loopt al een vraag naar de server, een nieuwe slaan we over
  private destroyed = false;    // true: de pagina is gesloten, een laat antwoord verandert niets meer

  // Een pijlfunctie als veld, zodat removeEventListener dezelfde functie terugvindt
  private onVisible = () => {
    if (document.visibilityState === 'visible') {
      this.refresh();
    }
  };

  ngOnInit() {
    this.refresh();
    this.timer = setInterval(() => this.refresh(), 5000);
    document.addEventListener('visibilitychange', this.onVisible);
  }

  ngOnDestroy() {
    this.destroyed = true;
    clearInterval(this.timer);
    document.removeEventListener('visibilitychange', this.onVisible);
  }

  // Haalt de lijst op en past enkel de signals aan, de pagina ververst niet
  // Het antwoord komt enkel in de store als de gebruiker nog ingelogd is
  async refresh() {
    if (this.refreshing) {
      return;
    }
    this.refreshing = true;

    try {
      const badgeowners = await this.store.fetchAll();
      if (!this.destroyed && this.auth.isLoggedIn()) {
        this.store.badgeowners.set(badgeowners);
        this.errorMessage.set('');
      }
    } catch (error) {
      await this.handleError(error as Error);
    }

    this.refreshing = false;
  }

  // Is de sessie verlopen, dan naar de loginpagina; anders de fout tonen
  private async handleError(error: Error) {
    await this.auth.loadMe();
    if (this.destroyed) {
      return;
    }
    if (!this.auth.isLoggedIn()) {
      this.router.navigate(['/login']);
      return;
    }
    this.errorMessage.set(error.message);
  }
}
