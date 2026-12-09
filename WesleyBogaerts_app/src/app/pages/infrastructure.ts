import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faCircleExclamation } from '@fortawesome/free-solid-svg-icons';
import { Auth } from '../services/auth';
import { InfrastructureStore } from '../services/infrastructure-store';
import { DatacenterPanel } from '../components/datacenter-panel';
import { HallPanel } from '../components/hall-panel';
import { ServerRoomPanel } from '../components/server-room-panel';

// Infrastructuur (enkel superadmin): 3 kaders naast elkaar over de hele hoogte, Datacenters, Zalen en Serverruimtes.
// Openen bij een datacenter toont zijn zalen, openen bij een zaal toont haar serverruimtes.
// Een melding van de API (bv. 409) staat in het kader boven de 3 kaders. De lijst wordt elke 5 seconden opnieuw opgehaald.
@Component({
  selector: 'app-infrastructure',
  imports: [FaIconComponent, DatacenterPanel, HallPanel, ServerRoomPanel],
  template: `
    <div class="page">
      <h1>Infrastructuur</h1>

      <div class="content">
        @if (errorMessage() || store.actionError()) {
          <div class="panel error">
            <p class="form-error"><fa-icon [icon]="faCircleExclamation" /> {{ errorMessage() || store.actionError() }}</p>
          </div>
        }
        <div class="columns">
          <app-datacenter-panel />
          <app-hall-panel />
          <app-server-room-panel />
        </div>
      </div>
    </div>
  `,
  styles: [`
    /* De 3 kaders vullen de hoogte onder de titel; een melding schuift ze een beetje naar onder */
    h1 { white-space: nowrap; }
    .content { display: flex; flex-direction: column; gap: var(--space-5); min-height: 0; }
    .error { flex: none; padding: var(--space-4) var(--space-6); }
    .error p { margin: 0; }
    .columns { flex: 1; min-height: 0; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--space-5); }
    .columns > * { display: block; min-height: 0; }
    /* Gsm en tablet: de kaders onder elkaar, elk even hoog, de lijst schuift erin */
    @media (max-width: 1023.98px) {
      .columns { grid-template-columns: minmax(0, 1fr); }
      .columns > * { height: 34rem; }
    }
    /* Gsm: titel in het midden */
    @media (max-width: 767.98px) {
      h1 { text-align: center; }
    }
  `]
})
export class Infrastructure implements OnInit, OnDestroy {
  private auth = inject(Auth);
  private router = inject(Router);
  store = inject(InfrastructureStore);

  errorMessage = signal('');
  faCircleExclamation = faCircleExclamation;

  private timer: ReturnType<typeof setInterval> | undefined;
  private refreshing = false;   // true: er loopt al een vraag naar de server, een nieuwe slaan we over

  // Een pijlfunctie als veld, zodat removeEventListener dezelfde functie terugvindt
  private onVisible = () => {
    if (document.visibilityState === 'visible') {
      this.refresh();
    }
  };

  ngOnInit() {
    this.store.actionError.set('');   // geen oude melding van een vorig bezoek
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
    if (!this.auth.isLoggedIn()) {
      this.router.navigate(['/login']);
      return;
    }
    this.errorMessage.set(error.message);
  }
}
