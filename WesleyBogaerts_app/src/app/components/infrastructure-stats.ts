import { Component, inject } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faBuilding, faDoorOpen, faServer, faWarehouse } from '@fortawesome/free-solid-svg-icons';
import { InfrastructureStore } from '../services/infrastructure-store';
import { Lookups } from '../services/lookups';

// De tegels bovenaan Infrastructuur: het aantal companies, datacenters, zalen en serverruimtes in totaal
@Component({
  selector: 'app-infrastructure-stats',
  imports: [FaIconComponent],
  template: `
    <ul class="stats">
      <li class="stat"><fa-icon [icon]="faBuilding" /> Companies <span class="stat-value">{{ lookups.companies().length }}</span></li>
      <li class="stat"><fa-icon [icon]="faWarehouse" /> Datacenters <span class="stat-value">{{ store.counts().datacenters }}</span></li>
      <li class="stat"><fa-icon [icon]="faDoorOpen" /> Zalen <span class="stat-value">{{ store.counts().halls }}</span></li>
      <li class="stat"><fa-icon [icon]="faServer" /> Serverruimtes <span class="stat-value">{{ store.counts().rooms }}</span></li>
    </ul>
  `,
  styles: [`
    /* Kleine gsm: 2 tegels naast elkaar zijn te smal voor het woord en het getal, dus 1 kolom */
    @media (max-width: 359.98px) {
      .stats { grid-template-columns: minmax(0, 1fr); }
    }
  `]
})
export class InfrastructureStats {
  store = inject(InfrastructureStore);
  lookups = inject(Lookups);

  faBuilding = faBuilding;
  faWarehouse = faWarehouse;
  faDoorOpen = faDoorOpen;
  faServer = faServer;
}
