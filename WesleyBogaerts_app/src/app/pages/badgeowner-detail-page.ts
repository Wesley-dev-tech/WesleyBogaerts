import { Component, OnDestroy, OnInit, computed, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Auth } from '../services/auth';
import { BadgeownerStore } from '../services/badgeowner-store';
import { BadgeownerMessage } from '../services/badgeowner-message';
import { WelcomePanel } from '../components/welcome-panel';
import { BadgeownerSummary } from '../components/badgeowner-summary';
import { BadgeownerPersonInfo } from '../components/badgeowner-person-info';
import { BadgeownerBadgeInfo } from '../components/badgeowner-badge-info';
import { BadgeownerPersonForm } from '../components/badgeowner-person-form';
import { BadgeownerBadgeForm } from '../components/badgeowner-badge-form';
import { BadgeownerRooms } from '../components/badgeowner-rooms';

// De detailpagina van 1 badgeowner, opgebouwd zoals elke pagina: de regel bovenaan met de naam en de begroeting,
// de werkbalk (company, badge, status en de knoppen), 1 rij met 2 even hoge kaders (Persoon en Badge) en daaronder
// het kader Serverruimtes over de volle breedte. Security en client lezen enkel; NOC en superadmin krijgen
// formulieren en kunnen blokkeren, verwijderen en serverruimtes toekennen of intrekken.
@Component({
  selector: 'app-badgeowner-detail-page',
  imports: [
    WelcomePanel, BadgeownerSummary, BadgeownerPersonInfo, BadgeownerBadgeInfo, BadgeownerPersonForm,
    BadgeownerBadgeForm, BadgeownerRooms
  ],
  template: `
    <div class="page fill">
      <header class="page-head">
        <h1><span class="line-icon line-icon-user" aria-hidden="true"></span> {{ name() }}</h1>
        <app-welcome-panel />
      </header>

      <!-- De werkbalk toont ook de fout als de badgeowner niet bestaat of niet bekeken mag worden -->
      <app-badgeowner-summary />
      @if (store.detail()) {
        <div class="pair">
          @if (canManage()) {
            <app-badgeowner-person-form />
            <app-badgeowner-badge-form />
          } @else {
            <app-badgeowner-person-info />
            <app-badgeowner-badge-info />
          }
        </div>
        <app-badgeowner-rooms class="fit-row" />
      }
    </div>
  `,
  styles: [`
    /* Persoon en Badge: 2 even brede en even hoge kaders op hun natuurlijke hoogte */
    .pair { flex: none; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--space-4); }
    .pair > * { display: block; }
    /* Serverruimtes loopt tot onderaan het scherm (zie .fit-row in styles.css). Is de lijst langer dan het scherm,
       dan krimpt het kader mee met de pagina en schuift de lijst binnen het kader. */
    .page.fill > .fit-row { display: flex; flex-direction: column; }
    /* Smaller dan 1200px: alles onder elkaar en de pagina mag langer zijn dan het scherm */
    @media (max-width: 1199.98px) {
      .pair { grid-template-columns: minmax(0, 1fr); }
    }
  `]
})
export class BadgeownerDetailPage implements OnInit, OnDestroy {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private auth = inject(Auth);
  private message = inject(BadgeownerMessage);
  store = inject(BadgeownerStore);

  private id = Number(this.route.snapshot.params['id']);   // het id uit de URL
  canManage = this.auth.canManageBadgeowners;              // enkel NOC en superadmin mogen wijzigen

  // De titel van de pagina: de naam van de badgeowner zodra hij geladen is
  name = computed(() => {
    const detail = this.store.detail();
    return detail === null ? 'Badgeowner' : detail.firstName + ' ' + detail.lastName;
  });

  private timer: ReturnType<typeof setInterval> | undefined;
  private refreshing = false;   // true: er loopt al een vraag naar de server, een nieuwe slaan we over
  private destroyed = false;    // true: de pagina is gesloten, een laat antwoord mag niets meer zetten
  private lastError = '';       // de laatste fout bij het ophalen, op de meldingsregel in de werkbalk

  // Een pijlfunctie als veld, zodat removeEventListener dezelfde functie terugvindt
  private onVisible = () => {
    if (document.visibilityState === 'visible') {
      this.refresh();
    }
  };

  ngOnInit() {
    // Toon nooit de gegevens of de melding van de vorige badgeowner terwijl deze nog laadt
    this.store.detail.set(null);
    this.message.text.set('');
    this.message.rooms.set('');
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
  // en de gebruiker nog ingelogd is. Een fout (bv. 404) komt op de meldingsregel in de werkbalk, de pagina crasht niet.
  async refresh() {
    if (this.refreshing) {
      return;
    }
    this.refreshing = true;

    try {
      const detail = await this.store.fetchDetail(this.id);
      if (!this.destroyed && this.auth.isLoggedIn()) {
        this.store.detail.set(detail);
        // Enkel onze eigen fout wissen, niet die van blokkeren of verwijderen
        if (this.lastError !== '' && this.message.text() === this.lastError) {
          this.message.text.set('');
        }
        this.lastError = '';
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
    this.lastError = error.message;
    this.message.text.set(error.message);
  }
}
