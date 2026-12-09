import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { Auth } from '../services/auth';
import { BadgeownerStore } from '../services/badgeowner-store';
import { BadgeownerFilter } from '../services/badgeowner-filter';
import { rowsThatFit } from '../services/page-rows';
import { BadgeownerStats } from '../components/badgeowner-stats';
import { BadgeownerTable } from '../components/badgeowner-table';

// De lijst met badgeowners: bovenaan de titel, daaronder de tegels met de aantallen per status
// en dan het kader met de filters, de tabel en de paginering, dat de pagina vult tot onderaan.
// Een pagina van de tabel heeft zoveel rijen als er op het scherm passen.
// De lijst wordt elke 5 seconden opnieuw opgehaald, zodat een nieuwe status vanzelf verschijnt.
@Component({
  selector: 'app-badgeowners',
  imports: [BadgeownerStats, BadgeownerTable, RouterOutlet],
  template: `
    <div class="page fill">
      <header class="page-head">
        <h1><span class="line-icon line-icon-users" aria-hidden="true"></span> Badgeowners</h1>
      </header>

      <app-badgeowner-stats />

      <app-badgeowner-table />
    </div>

    <!-- Het venster Bekijken of Nieuwe badgeowner opent hier, boven de lijst -->
    <router-outlet />
  `,
  styles: [`
    /* Het component met het kader van de lijst neemt de rest van de hoogte, het kader erin vult die helemaal */
    app-badgeowner-table { display: flex; flex-direction: column; flex: 1; min-height: 0; }
  `]
})
export class Badgeowners implements OnInit, OnDestroy {
  private auth = inject(Auth);
  private store = inject(BadgeownerStore);
  private filter = inject(BadgeownerFilter);
  private router = inject(Router);

  private timer: ReturnType<typeof setInterval> | undefined;
  private refreshing = false;   // true: er loopt al een vraag naar de server, een nieuwe slaan we over
  private destroyed = false;    // true: de pagina is gesloten, een laat antwoord verandert niets meer

  // Een pijlfunctie als veld, zodat removeEventListener dezelfde functie terugvindt
  private onVisible = () => {
    if (document.visibilityState === 'visible') {
      this.refresh();
    }
  };

  // Verandert het venster van grootte, dan passen er meer of minder rijen op het scherm.
  // We meten pas na het tekenen, want rowsThatFit meet het vak rond de tabel.
  private onResize = () => {
    setTimeout(() => this.filter.fitSize.set(rowsThatFit()));
  };

  ngOnInit() {
    this.filter.errorMessage.set('');
    setTimeout(() => this.filter.fitSize.set(rowsThatFit()));
    window.addEventListener('resize', this.onResize);
    this.refresh();
    this.timer = setInterval(() => this.refresh(), 5000);
    document.addEventListener('visibilitychange', this.onVisible);
  }

  ngOnDestroy() {
    this.destroyed = true;
    clearInterval(this.timer);
    document.removeEventListener('visibilitychange', this.onVisible);
    window.removeEventListener('resize', this.onResize);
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
        this.filter.errorMessage.set('');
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
    this.filter.errorMessage.set(error.message);
  }
}
