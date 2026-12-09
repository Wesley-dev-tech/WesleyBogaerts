import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faCircleExclamation } from '@fortawesome/free-solid-svg-icons';
import { Auth } from '../../services/auth';
import { BadgeownerStore } from '../../services/badgeowner-store';
import { BadgeownerEdit } from '../../services/badgeowner-edit';
import { BadgeownerHead } from '../badgeowner-head/badgeowner-head';
import { BadgeownerPersonForm } from '../badgeowner-person-form/badgeowner-person-form';
import { BadgeownerBadgeForm } from '../badgeowner-badge-form/badgeowner-badge-form';
import { BadgeownerRooms } from '../badgeowner-rooms/badgeowner-rooms';
import { BadgeownerFoot } from '../badgeowner-foot/badgeowner-foot';

// Het venster "Bekijken" van 1 badgeowner, boven de lijst: de kop met de naam, de company en de status, in het
// midden de delen Persoon, Badge en Serverruimtes en onderaan de voet met de melding en de knoppen.
// Het venster is 1 formulier: de knop Opslaan in de voet verstuurt het. NOC en superadmin kunnen alles aanpassen;
// security en client lezen enkel en krijgen geen voet. Sluiten kan met de knop of met Escape.
// Het detail wordt elke 5 seconden opnieuw opgehaald.
@Component({
  selector: 'app-badgeowner-dialog',
  imports: [FaIconComponent, BadgeownerHead, BadgeownerPersonForm, BadgeownerBadgeForm, BadgeownerRooms, BadgeownerFoot],
  template: `
    <div class="overlay">
      @if (store.detail()) {
        <form class="dialog" role="dialog" aria-modal="true" aria-labelledby="dialog-title" (submit)="save($event)" novalidate>
          <app-badgeowner-head />
          <div class="dialog-body">
            <app-badgeowner-person-form />
            <app-badgeowner-badge-form />
            <app-badgeowner-rooms />
          </div>
          @if (auth.canManageBadgeowners()) {
            <app-badgeowner-foot />
          }
        </form>
      } @else if (errorMessage()) {
        <!-- De badgeowner bestaat niet (meer) of mag niet bekeken worden: een klein venster met de fout -->
        <section class="dialog small" role="dialog" aria-modal="true" aria-labelledby="dialog-title">
          <app-badgeowner-head />
          <p class="dialog-body missing"><span><fa-icon [icon]="faCircleExclamation" /> {{ errorMessage() }}</span></p>
        </section>
      }
    </div>
  `,
  styles: [`
    .missing { margin: 0; color: var(--color-danger); white-space: nowrap; }
  `]
})
export class BadgeownerDialog implements OnInit, OnDestroy {
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private edit = inject(BadgeownerEdit);
  auth = inject(Auth);
  store = inject(BadgeownerStore);
  faCircleExclamation = faCircleExclamation;

  private id = 0;                 // het id uit de URL
  errorMessage = signal('');      // de fout als de badgeowner niet geladen kan worden
  private timer: ReturnType<typeof setInterval> | undefined;
  private refreshing = false;     // true: er loopt al een vraag naar de server, een nieuwe slaan we over
  private destroyed = false;      // true: het venster is gesloten, een late fout verandert niets meer

  // Pijlfuncties als veld, zodat removeEventListener dezelfde functie terugvindt
  private onVisible = () => {
    if (document.visibilityState === 'visible') {
      this.refresh();
    }
  };
  // Escape sluit het venster, behalve als er nog een kalender of keuzelijst open staat: die sluit dan eerst
  private onKey = (event: KeyboardEvent) => {
    if (event.key === 'Escape' && document.querySelector(':popover-open') === null) {
      this.router.navigate(['/badgeowners']);
    }
  };

  // Het id uit de URL lezen. open maakt het detail leeg: zo zie je nooit de vorige badgeowner terwijl deze nog laadt.
  ngOnInit() {
    this.id = Number(this.route.snapshot.params['id']);
    this.store.open(this.id);
    this.refresh();
    this.timer = setInterval(() => this.refresh(), 5000);
    document.addEventListener('visibilitychange', this.onVisible);
    document.addEventListener('keydown', this.onKey);
  }

  ngOnDestroy() {
    this.destroyed = true;
    this.store.close();
    clearInterval(this.timer);
    document.removeEventListener('visibilitychange', this.onVisible);
    document.removeEventListener('keydown', this.onKey);
  }

  // Haalt de badgeowner opnieuw op: de store zet hem in haar signal. De eerste keer vullen we ook het formulier.
  async refresh() {
    if (this.refreshing) {
      return;
    }
    this.refreshing = true;
    const first = this.store.detail() === null;
    try {
      await this.store.loadOne(this.id);
      const detail = this.store.detail();
      if (first && detail !== null) {
        this.edit.fill(detail);
      }
      this.errorMessage.set('');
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

  // Persoon en Badge samen opslaan: de knop Opslaan in de voet verstuurt dit formulier.
  // De API wil altijd alles: geblokkeerd blijft zoals het nu op de server staat.
  async save(event: Event) {
    event.preventDefault();
    const detail = this.store.detail();
    if (detail === null || !this.auth.canManageBadgeowners() || this.edit.invalid() || this.edit.sending()) {
      return;
    }
    const values = this.edit.model();
    this.edit.startSending();
    try {
      await this.store.update(detail.id, {
        email: values.email.trim(), firstName: values.firstName.trim(), lastName: values.lastName.trim(),
        phone: values.phone.trim(), badgeNumber: values.badgeNumber.trim(), type: values.type,
        validFrom: values.validFrom, validUntil: values.type === 'temporary' ? values.validUntil : null,
        blocked: detail.blocked === 1
      });
      this.edit.say('Opgeslagen');
    } catch (error) {
      this.edit.fail((error as Error).message);   // bv. "Dit badgenummer is al in gebruik"
    }
    this.edit.stopSending();
  }
}
