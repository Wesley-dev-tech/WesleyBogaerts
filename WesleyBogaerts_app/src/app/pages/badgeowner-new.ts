import { Component, OnInit, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faList } from '@fortawesome/free-solid-svg-icons';
import { Auth } from '../services/auth';
import { BadgeownerStore } from '../services/badgeowner-store';
import { NewBadgeownerDraft } from '../services/new-badgeowner-draft';
import { NewPersonPanel } from '../components/new-person-panel';
import { NewBadgePanel } from '../components/new-badge-panel';
import { NewRoomsPanel } from '../components/new-rooms-panel';

// Nieuwe badgeowner (superadmin, NOC en client): bovenaan 2 kaders naast elkaar met elk 5 velden,
// daaronder de serverruimtes over de rest van de hoogte, met de knop. De 3 kaders delen hun gegevens via NewBadgeownerDraft.
@Component({
  selector: 'app-badgeowner-new',
  imports: [RouterLink, FaIconComponent, NewPersonPanel, NewBadgePanel, NewRoomsPanel],
  template: `
    <form class="screen" (submit)="save($event)" novalidate>
      <div class="title">
        <h1>Nieuwe badgeowner</h1>
        <a routerLink="/badgeowners" class="btn btn-outline"><fa-icon [icon]="faList" /> Terug naar de lijst</a>
      </div>

      <div class="content">
        <div class="forms">
          <app-new-person-panel />
          <app-new-badge-panel />
        </div>
        <app-new-rooms-panel />
      </div>
    </form>
  `,
  styles: [`
    /* Titel bovenaan, de kaders vullen de rest van de hoogte onder de kop */
    .screen { display: flex; flex-direction: column; gap: var(--space-4); height: 100%; }
    .title { display: flex; align-items: center; justify-content: space-between; gap: var(--space-3); }
    h1 { margin: 0; white-space: nowrap; }
    .content { flex: 1; min-height: 0; display: grid; grid-template-rows: auto minmax(0, 1fr); gap: var(--space-5); }
    .forms { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--space-5); }
    .forms > *, app-new-rooms-panel { display: block; min-height: 0; }
    /* Gsm en tablet: de pagina mag langer zijn dan het scherm */
    @media (max-width: 1023.98px) {
      .screen { height: auto; }
      .content { grid-template-rows: auto auto; }
    }
    /* Gsm: alles onder elkaar, titel en knop in het midden */
    @media (max-width: 767.98px) {
      .title { flex-direction: column; }
      .forms { grid-template-columns: minmax(0, 1fr); }
    }
  `]
})
export class BadgeownerNew implements OnInit {
  private auth = inject(Auth);
  private store = inject(BadgeownerStore);
  private router = inject(Router);
  private draft = inject(NewBadgeownerDraft);

  faList = faList;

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
