import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faCircleExclamation, faUserPlus } from '@fortawesome/free-solid-svg-icons';
import { Auth } from '../services/auth';
import { ClientStore } from '../services/client-store';
import { ClientDraft } from '../services/client-draft';
import { ClientForm } from '../components/client-form';
import { ClientTable } from '../components/client-table';

// Clients beheren (NOC en superadmin): bovenaan het formulier voor een nieuwe of gekozen client,
// daaronder de tabel die de rest van de hoogte vult. De lijst wordt elke 5 seconden opnieuw opgehaald.
@Component({
  selector: 'app-clients',
  imports: [FaIconComponent, ClientForm, ClientTable],
  template: `
    <div class="page">
      <div class="title">
        <h1>Clients</h1>
        <button type="button" class="btn btn-primary" (click)="draft.startNew()" [disabled]="draft.editing() === null"
                [title]="draft.editing() === null ? 'Het formulier staat al klaar voor een nieuwe client' : ''">
          <fa-icon [icon]="faUserPlus" /> Nieuwe client
        </button>
      </div>

      <div class="content">
        @if (errorMessage()) {
          <div class="panel error">
            <p class="form-error"><fa-icon [icon]="faCircleExclamation" /> {{ errorMessage() }}</p>
          </div>
        }
        <app-client-form />
        <app-client-table />
      </div>
    </div>
  `,
  styles: [`
    /* Titel bovenaan, het formulier zo hoog als het nodig heeft, de tabel vult de rest van de hoogte */
    .title { display: flex; align-items: center; justify-content: space-between; gap: var(--space-3); }
    h1 { white-space: nowrap; }
    .content { display: flex; flex-direction: column; gap: var(--space-5); min-height: 0; }
    .error { flex: none; padding: var(--space-4) var(--space-6); }
    .error p { margin: 0; }
    app-client-form { display: block; flex: none; }
    app-client-table { display: block; flex: 1; min-height: 0; }
    /* Gsm: titel en knop onder elkaar in het midden */
    @media (max-width: 767.98px) {
      .title { flex-direction: column; }
    }
  `]
})
export class Clients implements OnInit, OnDestroy {
  private auth = inject(Auth);
  private store = inject(ClientStore);
  private router = inject(Router);
  draft = inject(ClientDraft);

  errorMessage = signal('');
  faCircleExclamation = faCircleExclamation;
  faUserPlus = faUserPlus;

  private timer: ReturnType<typeof setInterval> | undefined;
  private refreshing = false;   // true: er loopt al een vraag naar de server, een nieuwe slaan we over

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
    clearInterval(this.timer);
    document.removeEventListener('visibilitychange', this.onVisible);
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
