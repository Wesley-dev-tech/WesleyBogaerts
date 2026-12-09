import { Component, OnInit, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Auth } from '../services/auth';
import { BadgeownerStore } from '../services/badgeowner-store';
import { NewBadgeownerDraft } from '../services/new-badgeowner-draft';
import { WelcomePanel } from '../components/welcome-panel';
import { NewBadgeownerToolbar } from '../components/new-badgeowner-toolbar';
import { NewPersonPanel } from '../components/new-person-panel';
import { NewBadgePanel } from '../components/new-badge-panel';
import { NewRoomsPanel } from '../components/new-rooms-panel';

// Nieuwe badgeowner (superadmin, NOC en client), opgebouwd zoals de detailpagina: de regel bovenaan met de titel
// en de begroeting, de werkbalk met de foutmelding en de knoppen, 1 rij met 2 even hoge kaders (Persoon en Badge)
// en daaronder het kader Serverruimtes over de volle breedte. De kaders delen hun gegevens via NewBadgeownerDraft.
@Component({
  selector: 'app-badgeowner-new',
  imports: [WelcomePanel, NewBadgeownerToolbar, NewPersonPanel, NewBadgePanel, NewRoomsPanel],
  template: `
    <form class="page fill" (submit)="save($event)" novalidate>
      <header class="page-head">
        <h1><span class="line-icon line-icon-plus-user" aria-hidden="true"></span> Nieuwe badgeowner</h1>
        <app-welcome-panel />
      </header>
      <app-new-badgeowner-toolbar />
      <div class="pair">
        <app-new-person-panel />
        <app-new-badge-panel />
      </div>
      <app-new-rooms-panel class="fit-row" />
    </form>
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
export class BadgeownerNew implements OnInit {
  private auth = inject(Auth);
  private store = inject(BadgeownerStore);
  private router = inject(Router);
  private draft = inject(NewBadgeownerDraft);

  // Leeg beginnen. Een client heeft geen company te kiezen: zijn ruimtes laden we meteen.
  async ngOnInit() {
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
      const created = await this.store.create({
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
      this.router.navigate(['/badgeowners', created.id]);
    } catch (error) {
      this.draft.errorMessage.set((error as Error).message);   // bv. "Dit badgenummer is al in gebruik"
    }

    this.draft.sending.set(false);
  }
}
