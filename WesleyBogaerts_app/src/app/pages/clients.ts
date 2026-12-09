import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Auth } from '../services/auth';
import { ClientStore } from '../services/client-store';
import { ClientDraft } from '../services/client-draft';
import { ClientFilter } from '../services/client-filter';
import { rowsThatFit } from '../services/page-rows';
import { Lookups } from '../services/lookups';
import { ClientForm } from '../components/client-form';
import { ClientTable } from '../components/client-table';

// Clients beheren (NOC en superadmin), zoals de lijst met badgeowners: bovenaan de titel,
// daaronder 1 kader met de kop, de filters, de tabel en de paginering.
// Het formulier (nieuwe client of aanpassen) opent als een venster boven de lijst; de lijst verandert daarbij niet.
// De lijst wordt elke 5 seconden opnieuw opgehaald.
@Component({
  selector: 'app-clients',
  imports: [ClientForm, ClientTable],
  template: `
    <div class="page fill">
      <header class="page-head">
        <h1><span class="line-icon line-icon-users" aria-hidden="true"></span> Clients</h1>
      </header>

      <app-client-table />
    </div>

    <!-- Het venster staat buiten de pagina: zo neemt het geen plaats in tussen de delen van de pagina -->
    @if (draft.open()) {
      <app-client-form />
    }
  `,
  styles: [`
    /* Het kader met de tabel neemt de rest van het scherm: het loopt tot onderaan, de paginering staat onderaan in het kader */
    app-client-table { display: flex; flex-direction: column; flex: 1; min-height: 0; }
  `]
})
export class Clients implements OnInit, OnDestroy {
  private auth = inject(Auth);
  private store = inject(ClientStore);
  draft = inject(ClientDraft);
  private filter = inject(ClientFilter);
  private lookups = inject(Lookups);
  private router = inject(Router);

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
    setTimeout(() => this.filter.fitSize.set(rowsThatFit()));
  };

  // Bij het openen: zonder formulier beginnen, de lijst laden en ze elke 5 seconden verversen (polling)
  async ngOnInit() {
    this.draft.startNew();   // de pagina begint zonder formulier
    this.onResize();         // zoveel rijen als er op het scherm passen, gemeten na het tekenen
    window.addEventListener('resize', this.onResize);
    this.refresh();
    this.timer = setInterval(() => this.refresh(), 5000);
    document.addEventListener('visibilitychange', this.onVisible);

    // De companies voor de keuzelijst in het formulier
    try {
      await this.lookups.loadCompanies();
    } catch (error) {
      this.store.loadError.set((error as Error).message);
    }
  }

  ngOnDestroy() {
    clearInterval(this.timer);
    document.removeEventListener('visibilitychange', this.onVisible);
    window.removeEventListener('resize', this.onResize);
  }

  // Haalt de lijst op en past enkel de signal aan. Het formulier blijft zoals het is.
  // Het antwoord komt enkel in de store als de gebruiker nog ingelogd is.
  async refresh() {
    if (this.refreshing) {
      return;
    }
    this.refreshing = true;

    try {
      const clients = await this.store.fetchAll();
      if (this.auth.isLoggedIn()) {
        this.store.clients.set(clients);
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
