import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { Router } from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faCircleExclamation, faUserPlus, faXmark } from '@fortawesome/free-solid-svg-icons';
import { Auth } from '../services/auth';
import { BadgeownerStore } from '../services/badgeowner-store';
import { NewBadgeownerDraft } from '../services/new-badgeowner-draft';
import { NewPersonPanel } from '../components/new-person-panel';
import { NewBadgePanel } from '../components/new-badge-panel';
import { NewRoomsPanel } from '../components/new-rooms-panel';

// Het venster "Nieuwe badgeowner" (superadmin, NOC en client), boven de lijst: de delen Persoon, Badge en
// Serverruimtes en onderaan de voet met de foutmelding en de knoppen. De delen delen hun gegevens via
// NewBadgeownerDraft. Sluiten kan met de knoppen Sluiten en Annuleren of met Escape.
@Component({
  selector: 'app-badgeowner-new',
  imports: [FaIconComponent, NewPersonPanel, NewBadgePanel, NewRoomsPanel],
  template: `
    <div class="overlay">
      <form class="dialog" role="dialog" aria-modal="true" aria-labelledby="dialog-title" (submit)="save($event)" novalidate>
        <header class="dialog-head">
          <h2 id="dialog-title">Nieuwe badgeowner</h2>
          <button type="button" class="btn btn-outline" (click)="close()"><fa-icon [icon]="faXmark" /> Sluiten</button>
        </header>
        <div class="dialog-body">
          <app-new-person-panel />
          <app-new-badge-panel />
          <app-new-rooms-panel />
        </div>
        <footer class="dialog-foot">
          <p class="message" role="status">
            @if (draft.errorMessage()) {
              <fa-icon [icon]="faCircleExclamation" /> {{ draft.errorMessage() }}
            }
          </p>
          <button type="button" class="btn btn-outline" (click)="close()"><fa-icon [icon]="faXmark" /> Annuleren</button>
          <button type="submit" class="btn btn-primary" [disabled]="draft.invalid() || draft.sending()"
                  [title]="draft.sending() ? 'Bezig met aanmaken' : draft.invalid() ? 'Vul alle velden van Persoon en Badge correct in' : 'De badgeowner aanmaken'">
            <fa-icon [icon]="faUserPlus" /> Aanmaken
          </button>
        </footer>
      </form>
    </div>
  `,
  styles: [`
    /* De titel in de marineblauwe kop is licht (de globale kleur van een titel is marineblauw) */
    .dialog-head h2 { color: var(--color-surface); }
    /* De foutmelding heeft een vaste plaats en een vaste hoogte: de voet wordt nooit groter als ze verschijnt */
    .dialog-foot .message {
      display: flex; align-items: center; gap: var(--space-2); min-height: var(--space-5); margin: 0 auto 0 0;
      color: var(--color-danger);
    }
    /* Gsm: de melding op een eigen regel in het midden, boven de knoppen */
    @media (max-width: 767.98px) {
      .dialog-foot .message { justify-content: center; margin: 0; }
    }
  `]
})
export class BadgeownerNew implements OnInit, OnDestroy {
  private auth = inject(Auth);
  private store = inject(BadgeownerStore);
  private router = inject(Router);
  draft = inject(NewBadgeownerDraft);

  faCircleExclamation = faCircleExclamation;
  faUserPlus = faUserPlus;
  faXmark = faXmark;

  // Escape sluit het venster, behalve als er nog een kalender of keuzelijst open staat: die sluit dan eerst.
  // Een pijlfunctie als veld, zodat removeEventListener dezelfde functie terugvindt.
  private onKey = (event: KeyboardEvent) => {
    if (event.key === 'Escape' && document.querySelector(':popover-open') === null) {
      this.close();
    }
  };

  // Leeg beginnen. Een client heeft geen company te kiezen: zijn ruimtes laden we meteen.
  async ngOnInit() {
    document.addEventListener('keydown', this.onKey);
    this.draft.reset();
    if (!this.auth.hasRole('client')) {
      return;
    }
    try {
      await this.draft.loadRooms();
    } catch (error) {
      this.draft.errorMessage.set((error as Error).message);
    }
  }

  // De nieuwe badgeowner aanmaken en dan naar zijn detailpagina; weigert de server, dan blijft het formulier staan met de fout
  ngOnDestroy() {
    document.removeEventListener('keydown', this.onKey);
  }

  // Het venster sluiten: terug naar de lijst erachter
  close() {
    this.router.navigate(['/badgeowners']);
  }

  // De badgeowner aanmaken; daarna sluit het venster en staat hij in de lijst (de store voegt hem toe)
  async save(event: Event) {
    event.preventDefault();

    if (this.draft.invalid()) {
      return;
    }

    const data = this.draft.model();
    const isTemporary = data.type === 'temporary';
    this.draft.sending.set(true);
    this.draft.errorMessage.set('');

    try {
      await this.store.create({
        email: data.email.trim(),
        password: data.password,
        firstName: data.firstName.trim(),
        lastName: data.lastName.trim(),
        phone: data.phone.trim(),
        companyId: this.auth.hasRole('client') ? null : Number(data.companyId),
        badgeNumber: Number(data.badgeNumber),
        type: data.type,
        validFrom: data.validFrom,
        validUntil: isTemporary ? data.validUntil : null,
        serverRoomIds: this.draft.selectedRoomIds(),
      });
      this.draft.reset();   // de volgende keer begint het formulier weer leeg
      this.close();
    } catch (error) {
      this.draft.errorMessage.set((error as Error).message);   // bv. "Dit badgenummer is al in gebruik"
    }

    this.draft.sending.set(false);
  }
}
