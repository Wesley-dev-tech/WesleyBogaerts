import { Component, inject } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faBuilding, faDoorOpen, faServer, faWarehouse } from '@fortawesome/free-solid-svg-icons';
import { InfrastructureStore } from '../services/infrastructure-store';
import { InfrastructureView } from '../services/infrastructure-view';

// De 4 tegels bovenaan Infrastructuur: Datacenters, Zalen, Serverruimtes en Companies, elk met het aantal.
// Een tegel is een knop: je kiest ermee welke lijst het kader eronder toont. De gekozen tegel is marineblauw
// (de stijl van een tegel die een knop is, staat in styles.css).
@Component({
  selector: 'app-infrastructure-stats',
  imports: [FaIconComponent],
  template: `
    <p class="stats-hint">Kies de lijst die je wil beheren:</p>
    <ul class="stats">
      @for (item of view.tabs; track item.key) {
        <li>
          <button type="button" class="stat" [attr.aria-pressed]="view.tab() === item.key" (click)="view.choose(item.key)"
                  [title]="view.tab() === item.key ? 'Deze lijst staat hieronder' : 'De lijst ' + item.title + ' tonen'">
            <fa-icon [icon]="icons[item.key]" /> {{ item.title }} <span class="stat-value">{{ store.counts()[item.key] }}</span>
          </button>
        </li>
      }
    </ul>
  `
})
export class InfrastructureStats {
  store = inject(InfrastructureStore);
  view = inject(InfrastructureView);

  // Het icoon van elke tegel
  icons = { datacenters: faWarehouse, halls: faDoorOpen, rooms: faServer, companies: faBuilding };
}
