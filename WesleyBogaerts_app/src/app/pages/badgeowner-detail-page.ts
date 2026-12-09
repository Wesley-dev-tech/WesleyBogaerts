import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faBuilding, faCircleExclamation, faXmark } from '@fortawesome/free-solid-svg-icons';
import { Auth } from '../services/auth';
import { BadgeownerStore } from '../services/badgeowner-store';
import { BadgeownerEdit } from '../services/badgeowner-edit';
import { statusIcon } from '../services/badge-format';
import { BadgeownerPersonForm } from '../components/badgeowner-person-form';
import { BadgeownerBadgeForm } from '../components/badgeowner-badge-form';
import { BadgeownerRooms } from '../components/badgeowner-rooms';
import { BadgeownerFoot } from '../components/badgeowner-foot';

// Het venster "Bekijken" van 1 badgeowner, boven de lijst: in de kop de naam, de company en de status, in het
// midden de delen Persoon, Badge en Serverruimtes en onderaan de voet met de melding en de knoppen.
// NOC en superadmin kunnen alles aanpassen; security en client lezen enkel en krijgen geen voet.
// Sluiten kan met de knop of met Escape. Het detail wordt elke 5 seconden opnieuw opgehaald.
@Component({
  selector: 'app-badgeowner-detail-page',
  imports: [FaIconComponent, BadgeownerPersonForm, BadgeownerBadgeForm, BadgeownerRooms, BadgeownerFoot],
  template: `
    <div class="overlay">
      @if (store.detail(); as detail) {
        <section class="dialog" role="dialog" aria-modal="true" aria-labelledby="dialog-title">
          <header class="dialog-head">
            <h2 id="dialog-title">{{ detail.firstName }} {{ detail.lastName }}</h2>
            <span class="info">
              <span><fa-icon [icon]="faBuilding" /> {{ detail.companyName }}</span>
              <span><fa-icon [icon]="statusIcon(detail.status)" /> {{ detail.status }}</span>
            </span>
            <button type="button" class="btn btn-outline" (click)="close()"><fa-icon [icon]="faXmark" /> Sluiten</button>
          </header>
          <div class="dialog-body">
            <app-badgeowner-person-form />
            <app-badgeowner-badge-form />
            <app-badgeowner-rooms />
          </div>
          @if (canManage()) { <app-badgeowner-foot /> }
        </section>
      } @else if (errorMessage()) {
        <!-- De badgeowner bestaat niet (meer) of mag niet bekeken worden: een klein venster met de fout -->
        <section class="dialog small" role="dialog" aria-modal="true" aria-labelledby="dialog-title">
          <header class="dialog-head">
            <h2 id="dialog-title">Badgeowner</h2>
            <button type="button" class="btn btn-outline" (click)="close()"><fa-icon [icon]="faXmark" /> Sluiten</button>
          </header>
          <p class="dialog-body missing"><span><fa-icon [icon]="faCircleExclamation" /> {{ errorMessage() }}</span></p>
        </section>
      }
    </div>
  `,
  styles: [`
    /* De titel in de marineblauwe kop is licht (de globale kleur van een titel is marineblauw) */
    .dialog-head h2 { color: var(--color-surface); }
    /* De company en de status naast elkaar in de kop, elk met hun icoon */
    .info { display: flex; align-items: center; gap: var(--space-4); }
    .missing { margin: 0; color: var(--color-danger); white-space: nowrap; }
    /* Gsm: de naam en de knop Sluiten op de eerste regel, de company en de status eronder */
    @media (max-width: 767.98px) {
      .dialog-head { flex-wrap: wrap; row-gap: var(--space-2); padding-block: var(--space-2); }
      .dialog-head .btn { margin-left: auto; }
      .info { order: 1; flex-basis: 100%; margin-left: 0; }
    }
  `]
})
export class BadgeownerDetailPage implements OnInit, OnDestroy {
  private router = inject(Router);
  private auth = inject(Auth);
  private edit = inject(BadgeownerEdit);
  store = inject(BadgeownerStore);
  faBuilding = faBuilding;
  faCircleExclamation = faCircleExclamation;
  faXmark = faXmark;
  statusIcon = statusIcon;   // de gedeelde functie uit badge-format.ts, zodat de template ze kan gebruiken
  private id = Number(inject(ActivatedRoute).snapshot.params['id']);   // het id uit de URL
  canManage = this.auth.canManageBadgeowners;              // enkel NOC en superadmin mogen wijzigen
  errorMessage = signal('');                               // de fout als de badgeowner niet geladen kan worden
  private timer: ReturnType<typeof setInterval> | undefined;
  private refreshing = false;   // true: er loopt al een vraag naar de server, een nieuwe slaan we over
  private destroyed = false;    // true: het venster is gesloten, een laat antwoord mag niets meer zetten

  // Pijlfuncties als veld, zodat removeEventListener dezelfde functie terugvindt
  private onVisible = () => {
    if (document.visibilityState === 'visible') {
      this.refresh();
    }
  };
  // Escape sluit het venster, behalve als er nog een kalender of keuzelijst open staat: die sluit dan eerst
  private onKey = (event: KeyboardEvent) => {
    if (event.key === 'Escape' && document.querySelector(':popover-open') === null) {
      this.close();
    }
  };

  ngOnInit() {
    // Toon nooit de gegevens van de vorige badgeowner terwijl deze nog laadt (fill wist ook de oude melding)
    this.store.detail.set(null);
    this.refresh();
    this.timer = setInterval(() => this.refresh(), 5000);
    document.addEventListener('visibilitychange', this.onVisible);
    document.addEventListener('keydown', this.onKey);
  }

  ngOnDestroy() {
    this.destroyed = true;
    clearInterval(this.timer);
    document.removeEventListener('visibilitychange', this.onVisible);
    document.removeEventListener('keydown', this.onKey);
  }

  // Het venster sluiten: terug naar de lijst erachter
  close() {
    this.router.navigate(['/badgeowners']);
  }

  // Haalt de badgeowner opnieuw op. Het antwoord komt enkel in de store als het venster nog open is en de
  // gebruiker nog ingelogd is. De eerste keer vullen we ook het formulier.
  async refresh() {
    if (this.refreshing) {
      return;
    }
    this.refreshing = true;
    try {
      const detail = await this.store.fetchDetail(this.id);
      if (!this.destroyed && this.auth.isLoggedIn()) {
        if (this.store.detail() === null) {
          this.edit.fill(detail);
        }
        this.store.detail.set(detail);
        this.errorMessage.set('');
      }
    } catch (error) {
      await this.handleError(error as Error);
    }
    this.refreshing = false;
  }

  // Is de sessie verlopen, dan naar de loginpagina; anders de fout tonen (bv. 404: het kleine venster)
  private async handleError(error: Error) {
    await this.auth.loadMe();
    if (this.destroyed) {
      return;
    }
    if (this.auth.isLoggedIn()) {
      this.errorMessage.set(error.message);
    } else {
      this.router.navigate(['/login']);
    }
  }
}
