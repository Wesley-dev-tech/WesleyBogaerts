import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Auth } from '../../services/auth';
import { InfrastructureStore } from '../../services/infrastructure-store';
import { InfrastructureView } from '../../services/infrastructure-view';
import { InfrastructureDraft } from '../../services/infrastructure-draft';
import { rowsThatFit } from '../../services/page-rows';
import { InfrastructureStats } from '../../components/infrastructure-stats/infrastructure-stats';
import { InfrastructureTable } from '../../components/infrastructure-table/infrastructure-table';
import { InfrastructureDialog } from '../../components/infrastructure-dialog/infrastructure-dialog';

// Infrastructuur (enkel superadmin), zoals de lijsten Badgeowners en Clients: bovenaan de titel, daaronder 4 tabbladen
// waarmee je kiest wat je ziet (datacenters, zalen, serverruimtes of companies) en 1 kader met de lijst tot onderaan
// het scherm, met onderaan de paginering. Toevoegen gaat in een venster boven de lijst; de lijst verandert daarbij niet.
// De lijst wordt elke 5 seconden opnieuw opgehaald.
@Component({
  selector: 'app-infrastructure',
  imports: [InfrastructureStats, InfrastructureTable, InfrastructureDialog],
  template: `
    <div class="page fill">
      <!-- Het bovenste kader: de titel van de pagina -->
      <section class="panel page-top">
        <header class="page-head">
          <h1><span class="line-icon line-icon-datacenter" aria-hidden="true"></span> Infrastructuur</h1>
        </header>
      </section>

      <!-- De tabbladen hangen vast aan het kader met de lijst: samen nemen ze de rest van het scherm -->
      <div class="tabbed">
        <app-infrastructure-stats />
        <app-infrastructure-table />
      </div>
    </div>

    <!-- Het venster staat buiten de pagina: zo neemt het geen plaats in tussen de delen van de pagina -->
    @if (draft.kind() !== null) {
      <app-infrastructure-dialog />
    }
  `,
  styles: [`
    /* Het kader met de tabel neemt de rest van het scherm: het loopt tot onderaan */
    .tabbed { display: flex; flex-direction: column; flex: 1; min-height: 0; }
    app-infrastructure-stats { display: block; flex: none; }
    app-infrastructure-table { display: flex; flex-direction: column; flex: 1; min-height: 0; }
  `]
})
export class Infrastructure implements OnInit, OnDestroy {
  private auth = inject(Auth);
  private router = inject(Router);
  private store = inject(InfrastructureStore);
  private view = inject(InfrastructureView);
  draft = inject(InfrastructureDraft);

  private timer: ReturnType<typeof setInterval> | undefined;
  private refreshing = false;   // true: er loopt al een vraag naar de server, een nieuwe slaan we over

  // Een pijlfunctie als veld, zodat removeEventListener dezelfde functie terugvindt
  private onVisible = () => {
    if (document.visibilityState === 'visible') {
      this.refresh();
    }
  };

  // Zoveel rijen in de tabel als er op het scherm passen. rowsThatFit meet de tabel op het scherm:
  // daarom pas na het tekenen (setTimeout). Ook als het venster van de browser van grootte verandert.
  private onResize = () => {
    setTimeout(() => this.view.setFitSize(rowsThatFit()));
  };

  // Bij het openen: beginnen bij Datacenters zonder venster, de lijsten laden en elke 5 seconden verversen (polling)
  ngOnInit() {
    this.store.clearError();        // geen oude melding van een vorig bezoek
    this.view.choose('datacenters');
    this.draft.close();
    this.onResize();                // zoveel rijen als er op het scherm passen, gemeten na het tekenen
    window.addEventListener('resize', this.onResize);
    this.loadCompanies();
    this.refresh();
    this.timer = setInterval(() => this.refresh(), 5000);
    document.addEventListener('visibilitychange', this.onVisible);
  }

  // Bij het verlaten van de pagina: de polling en de listeners stoppen
  ngOnDestroy() {
    clearInterval(this.timer);
    document.removeEventListener('visibilitychange', this.onVisible);
    window.removeEventListener('resize', this.onResize);
  }

  // De companies voor het tabblad, de lijst Companies en de keuzelijst in het venster
  async loadCompanies() {
    try {
      await this.store.loadCompanies();
    } catch (error) {
      this.store.fail((error as Error).message);
    }
  }

  // Laat de store de datacenters opnieuw ophalen (polling). Het gekozen tabblad, de filters en het venster blijven zoals ze zijn.
  async refresh() {
    if (this.refreshing) {
      return;
    }
    this.refreshing = true;

    try {
      await this.store.load();
    } catch (error) {
      await this.handleError(error as Error);
    }

    this.refreshing = false;
  }

  // Is de sessie verlopen, dan naar de loginpagina; anders de fout tonen
  private async handleError(error: Error) {
    await this.auth.loadMe();
    if (!this.auth.isLoggedIn()) {
      this.router.navigate(['/login']);
      return;
    }
    this.store.fail(error.message);
  }
}
