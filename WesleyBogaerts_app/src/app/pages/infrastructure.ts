import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Auth } from '../services/auth';
import { InfrastructureStore } from '../services/infrastructure-store';
import { InfrastructureStats } from '../components/infrastructure-stats';
import { CompanyPanel } from '../components/company-panel';
import { DatacenterPanel } from '../components/datacenter-panel';
import { HallPanel } from '../components/hall-panel';
import { ServerRoomPanel } from '../components/server-room-panel';

// Infrastructuur (enkel superadmin): de titel, de tegels met de aantallen, en daaronder de weg
// van groot naar klein in 3 even brede kaders: 1. Datacenters, 2. Zalen van het gekozen datacenter,
// 3. Serverruimtes van de gekozen zaal. Die 3 kaders vullen de rest van het scherm, hun lijsten schuiven binnen het kader.
// Helemaal onderaan staat het kader Companies over de volle breedte.
// Een melding van de API staat in de kop van het kader waar ze bij hoort. De lijst wordt elke 5 seconden opnieuw opgehaald.
@Component({
  selector: 'app-infrastructure',
  imports: [InfrastructureStats, CompanyPanel, DatacenterPanel, HallPanel, ServerRoomPanel],
  template: `
    <div class="page fill">
      <header class="page-head">
        <h1><span class="line-icon line-icon-datacenter" aria-hidden="true"></span> Infrastructuur</h1>
      </header>

      <app-infrastructure-stats />

      <div class="frames fill-row">
        <app-datacenter-panel />
        <app-hall-panel />
        <app-server-room-panel />
      </div>

      <app-company-panel />
    </div>
  `,
  styles: [`
    app-infrastructure-stats, app-company-panel { display: block; flex: none; }
    /* De 3 kaders naast elkaar, even breed en even hoog: samen vullen ze de rest van het scherm */
    .frames { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); grid-template-rows: minmax(18rem, 1fr); gap: var(--space-4); }
    .frames > * { display: block; min-width: 0; min-height: 0; }
    /* Tablet en gsm: de kaders onder elkaar in de volgorde 1, 2, 3, elk zo hoog als zijn inhoud */
    @media (max-width: 1199.98px) {
      .frames { grid-template-columns: minmax(0, 1fr); grid-template-rows: none; }
    }
  `]
})
export class Infrastructure implements OnInit, OnDestroy {
  private auth = inject(Auth);
  private router = inject(Router);
  private store = inject(InfrastructureStore);

  private timer: ReturnType<typeof setInterval> | undefined;
  private refreshing = false;   // true: er loopt al een vraag naar de server, een nieuwe slaan we over

  // Een pijlfunctie als veld, zodat removeEventListener dezelfde functie terugvindt
  private onVisible = () => {
    if (document.visibilityState === 'visible') {
      this.refresh();
    }
  };

  ngOnInit() {
    this.store.clearErrors();   // geen oude melding van een vorig bezoek
    this.refresh();
    this.timer = setInterval(() => this.refresh(), 5000);
    document.addEventListener('visibilitychange', this.onVisible);
  }

  ngOnDestroy() {
    clearInterval(this.timer);
    document.removeEventListener('visibilitychange', this.onVisible);
  }

  // Haalt de datacenters op en past enkel de signal aan. Wat open staat en de formulieren blijven zoals ze zijn.
  // Het antwoord komt enkel in de store als de gebruiker nog ingelogd is.
  async refresh() {
    if (this.refreshing) {
      return;
    }
    this.refreshing = true;

    try {
      const datacenters = await this.store.fetchAll();
      if (this.auth.isLoggedIn()) {
        this.store.datacenters.set(datacenters);
        this.store.loadError.set('');
      }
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
    this.store.loadError.set(error.message);
  }
}
