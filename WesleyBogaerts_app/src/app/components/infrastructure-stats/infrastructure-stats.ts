import { Component, inject } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faBuilding, faDoorOpen, faServer, faWarehouse } from '@fortawesome/free-solid-svg-icons';
import { InfrastructureStore } from '../../services/infrastructure-store';
import { InfrastructureView } from '../../services/infrastructure-view';
import { InfrastructureTab } from '../../models/infrastructure-row';

// De 4 tabbladen van Infrastructuur: Datacenters, Zalen, Serverruimtes en Companies, elk met het aantal.
// Een tabblad is een knop: je kiest ermee welke lijst het kader eronder toont. Het gekozen tabblad hangt vast
// aan dat kader (de stijl staat in styles.css bij .tabs).
@Component({
  selector: 'app-infrastructure-stats',
  imports: [FaIconComponent],
  template: `
    <!-- Gsm: de 4 lijsten in 1 keuzelijst, zoals de andere menu's op een klein scherm -->
    <select class="form-select tab-select" aria-label="Kies de lijst die je wil beheren" (change)="chooseFromList($event)">
      @for (item of view.tabs; track item.key) {
        <option [value]="item.key" [selected]="view.tab() === item.key">{{ item.title }} ({{ store.counts()[item.key] }})</option>
      }
    </select>

    <ul class="tabs" role="tablist">
      @for (item of view.tabs; track item.key) {
        <li>
          <button type="button" class="tab" role="tab" [attr.aria-selected]="view.tab() === item.key" (click)="view.choose(item.key)"
                  [title]="view.tab() === item.key ? 'Deze lijst staat hieronder' : 'De lijst ' + item.title + ' tonen'">
            <fa-icon [icon]="icons[item.key]" /> {{ item.title }} <span class="tab-count">{{ store.counts()[item.key] }}</span>
          </button>
        </li>
      }
    </ul>
  `
})
export class InfrastructureStats {
  store = inject(InfrastructureStore);
  view = inject(InfrastructureView);

  // Het icoon van elk tabblad
  icons = { datacenters: faWarehouse, halls: faDoorOpen, rooms: faServer, companies: faBuilding };

  // De keuzelijst op gsm: de gekozen waarde is de sleutel van een van de 4 lijsten
  chooseFromList(event: Event) {
    const select = event.target as HTMLSelectElement;
    this.view.choose(select.value as InfrastructureTab);
  }
}
