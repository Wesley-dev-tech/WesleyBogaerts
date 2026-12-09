import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Auth } from '../../services/auth';
import { BadgeownerStore } from '../../services/badgeowner-store';
import { BadgeownerFilter } from '../../services/badgeowner-filter';
import { rowsThatFit } from '../../services/page-rows';
import { BadgeownerStats } from '../../components/badgeowner-stats/badgeowner-stats';
import { BadgeownerTable } from '../../components/badgeowner-table/badgeowner-table';
import { BadgeownerDialog } from '../../components/badgeowner-dialog/badgeowner-dialog';
import { NewBadgeownerDialog } from '../../components/new-badgeowner-dialog/new-badgeowner-dialog';

// De lijst met badgeowners: bovenaan het kader met de titel en de tegels met de aantallen per status,
// daaronder het kader met de filters, de tabel en de paginering, dat de pagina vult tot onderaan.
// Een pagina van de tabel heeft zoveel rijen als er op het scherm passen.
// De lijst wordt elke 5 seconden opnieuw opgehaald, zodat een nieuwe status vanzelf verschijnt.
// De routes badgeowners/new en badgeowners/:id tonen dezelfde pagina met een venster erboven.
@Component({
  selector: 'app-badgeowners',
  imports: [BadgeownerStats, BadgeownerTable, BadgeownerDialog, NewBadgeownerDialog],
  template: `
    <div class="page fill">
      <section class="panel page-top">
        <header class="page-head">
          <h1><span class="line-icon line-icon-users" aria-hidden="true"></span> Badgeowners</h1>
        </header>

        <app-badgeowner-stats />
      </section>

      <app-badgeowner-table />
    </div>

    <!-- Het venster Nieuwe badgeowner of Bekijken ligt boven de lijst -->
    @if (showNew) {
      <app-new-badgeowner-dialog />
    }
    @if (detailId) {
      <app-badgeowner-dialog />
    }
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
  private route = inject(ActivatedRoute);

  showNew = false;   // true: de URL is badgeowners/new, het venster Nieuwe badgeowner staat open
  detailId = '';     // het id uit de URL badgeowners/:id (leeg: het venster Bekijken is dicht)

  private timer: ReturnType<typeof setInterval> | undefined;
  private refreshing = false;   // true: er loopt al een vraag naar de server, een nieuwe slaan we over
  private destroyed = false;    // true: de pagina is gesloten, een late fout verandert niets meer

  // Een pijlfunctie als veld, zodat removeEventListener dezelfde functie terugvindt
  private onVisible = () => {
    if (document.visibilityState === 'visible') {
      this.refresh();
    }
  };

  // Verandert het venster van grootte, dan passen er meer of minder rijen op het scherm.
  // We meten pas na het tekenen, want rowsThatFit meet het vak rond de tabel.
  private onResize = () => {
    setTimeout(() => this.filter.setFitSize(rowsThatFit()));
  };

  // Welk venster open staat, lezen we uit de URL; daarna de lijst laden en het pollen starten
  ngOnInit() {
    this.showNew = this.router.url.endsWith('/new');
    this.detailId = this.route.snapshot.params['id'] ?? '';
    this.filter.clearError();
    setTimeout(() => this.filter.setFitSize(rowsThatFit()));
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

  // Haalt de lijst op: de store zet ze in haar signal, de pagina ververst niet
  async refresh() {
    if (this.refreshing) {
      return;
    }
    this.refreshing = true;

    try {
      await this.store.load();
      if (!this.destroyed) {
        this.filter.clearError();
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
    this.filter.fail(error.message);
  }
}
