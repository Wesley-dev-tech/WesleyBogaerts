import { Service, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Auth } from './auth';
import { BadgeownerStore } from './badgeowner-store';
import { BadgeownerFilter } from './badgeowner-filter';
import { NewBadgeownerDraft } from './new-badgeowner-draft';
import { Lookups } from './lookups';
import { ClientStore } from './client-store';
import { ClientDraft } from './client-draft';
import { ClientFilter } from './client-filter';
import { InfrastructureStore } from './infrastructure-store';

// Uitloggen: de kop van de app en het menu op een gsm gebruiken allebei deze service
@Service()
export class Logout {
  private auth = inject(Auth);
  private router = inject(Router);
  private badgeownerStore = inject(BadgeownerStore);
  private badgeownerFilter = inject(BadgeownerFilter);
  private draft = inject(NewBadgeownerDraft);
  private lookups = inject(Lookups);
  private clientStore = inject(ClientStore);
  private clientDraft = inject(ClientDraft);
  private clientFilter = inject(ClientFilter);
  private infrastructureStore = inject(InfrastructureStore);

  // Uitloggen op de server, alles van deze gebruiker wissen en naar de loginpagina gaan
  async run() {
    await this.auth.logout();
    // De volgende gebruiker mag niets meer zien van de vorige: alle stores leegmaken
    this.badgeownerStore.clear();
    this.badgeownerFilter.clear();
    this.draft.reset();
    this.lookups.clear();
    this.clientStore.clear();
    this.clientDraft.startNew();
    this.clientFilter.clear();
    this.infrastructureStore.clear();
    this.router.navigate(['/login']);
  }
}
