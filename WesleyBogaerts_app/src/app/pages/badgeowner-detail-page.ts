import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faCircleExclamation, faList } from '@fortawesome/free-solid-svg-icons';
import { AccessDoor } from '../brand/access-door';
import { Auth } from '../services/auth';
import { BadgeownerStore } from '../services/badgeowner-store';
import { BadgeownerSummary } from '../components/badgeowner-summary';
import { BadgeownerPersonInfo } from '../components/badgeowner-person-info';
import { BadgeownerBadgeInfo } from '../components/badgeowner-badge-info';
import { BadgeownerPersonForm } from '../components/badgeowner-person-form';
import { BadgeownerBadgeForm } from '../components/badgeowner-badge-form';
import { BadgeownerRooms } from '../components/badgeowner-rooms';

// De detailpagina van 1 badgeowner. Bovenaan een band met het beeld en daarop het kader met naam, company en status.
// Daaronder 3 even hoge kaders: Persoon, Badge en Serverruimtes. Security en client lezen enkel;
// NOC en superadmin krijgen formulieren en kunnen blokkeren, verwijderen en toegang geven.
@Component({
  selector: 'app-badgeowner-detail-page',
  imports: [
    RouterLink, FaIconComponent, AccessDoor, BadgeownerSummary, BadgeownerPersonInfo, BadgeownerBadgeInfo,
    BadgeownerPersonForm, BadgeownerBadgeForm, BadgeownerRooms
  ],
  template: `
    <div class="detail">
      <div class="banner">
        <app-access-door class="art" />
        <div class="cards">
          <app-badgeowner-summary />
          @if (errorMessage()) {
            <section class="panel error">
              <p class="form-error"><fa-icon [icon]="faCircleExclamation" /> {{ errorMessage() }}</p>
              @if (!store.detail()) {
                <a class="btn btn-outline" routerLink="/badgeowners"><fa-icon [icon]="faList" /> Terug naar de lijst</a>
              }
            </section>
          }
        </div>
      </div>

      @if (store.detail()) {
        <div class="row">
          @if (canManage()) {
            <app-badgeowner-person-form />
            <app-badgeowner-badge-form />
          } @else {
            <app-badgeowner-person-info />
            <app-badgeowner-badge-info />
          }
          <div class="fixed"><app-badgeowner-rooms /></div>
        </div>
      }
    </div>
  `,
  styles: [`
    /* De band neemt de hoogte die over is, de rij kaders zo veel als de formulieren nodig hebben */
    .detail { display: grid; grid-template-rows: minmax(0, 1fr) auto; gap: var(--space-5); height: 100%; }
    .banner {
      position: relative; min-height: 0; overflow: hidden; border-radius: var(--radius-md);
      display: flex; align-items: center; padding: var(--space-6);
    }
    .art { position: absolute; inset: 0; display: block; }
    .cards { position: relative; display: flex; flex-direction: column; gap: var(--space-4); max-width: 100%; }
    .error { padding: var(--space-4) var(--space-6); display: flex; align-items: center; gap: var(--space-4); }
    .error p { margin: 0; white-space: nowrap; }
    .row { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--space-5); }
    .row > * { display: block; }
    /* Serverruimtes bepaalt de hoogte van de rij niet: even hoog als de kaders ernaast, de lijst schuift erin */
    .fixed { contain: size; }
    .fixed > * { display: block; height: 100%; }
    /* Gsm en tablet: alles onder elkaar, de band zo hoog als het kader erop */
    @media (max-width: 1023.98px) {
      .detail { grid-template-rows: auto auto; height: auto; }
      .banner { min-height: 12rem; padding: var(--space-4); }
      .cards { width: 100%; }
      .error { flex-direction: column; }
      .row { grid-template-columns: minmax(0, 1fr); }
      .fixed { contain: none; }
    }
  `]
})
export class BadgeownerDetailPage implements OnInit, OnDestroy {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private auth = inject(Auth);
  store = inject(BadgeownerStore);

  faList = faList;
  faCircleExclamation = faCircleExclamation;

  // Het id uit de URL
  id = Number(this.route.snapshot.params['id']);

  // Enkel NOC en superadmin mogen wijzigen
  canManage = this.auth.canManageBadgeowners;

  errorMessage = signal('');

  private timer: ReturnType<typeof setInterval> | undefined;
  private refreshing = false;   // true: er loopt al een vraag naar de server, een nieuwe slaan we over
  private destroyed = false;    // true: de pagina is gesloten, een laat antwoord mag niets meer zetten

  // Een pijlfunctie als veld, zodat removeEventListener dezelfde functie terugvindt
  private onVisible = () => {
    if (document.visibilityState === 'visible') {
      this.refresh();
    }
  };

  ngOnInit() {
    // Toon nooit de gegevens van de vorige badgeowner terwijl deze nog laadt
    this.store.detail.set(null);
    this.refresh();
    this.timer = setInterval(() => this.refresh(), 5000);
    document.addEventListener('visibilitychange', this.onVisible);
  }

  ngOnDestroy() {
    this.destroyed = true;
    clearInterval(this.timer);
    document.removeEventListener('visibilitychange', this.onVisible);
  }

  // Haalt de badgeowner opnieuw op. Het antwoord komt enkel in de store als de pagina nog open is
  // en de gebruiker nog ingelogd is. Een fout (bv. 404) komt in errorMessage, de pagina crasht niet.
  async refresh() {
    if (this.refreshing) {
      return;
    }
    this.refreshing = true;

    try {
      const detail = await this.store.fetchDetail(this.id);
      if (!this.destroyed && this.auth.isLoggedIn()) {
        this.store.detail.set(detail);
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
