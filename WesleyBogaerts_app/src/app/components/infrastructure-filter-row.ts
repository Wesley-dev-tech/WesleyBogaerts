import { Component, inject } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faXmark } from '@fortawesome/free-solid-svg-icons';
import { InfrastructureStore } from '../services/infrastructure-store';
import { InfrastructureView } from '../services/infrastructure-view';

// De rij met filters boven de tabel van Infrastructuur: zoeken in alle tekst van een rij, en bij zalen en
// serverruimtes ook kiezen van welk datacenter je ze wil zien. Filters wissen zet alles terug.
@Component({
  selector: 'app-infrastructure-filter-row',
  imports: [FaIconComponent],
  template: `
    <div class="filter-row">
      <div class="field search">
        <label class="form-label" for="infrastructure-search">Zoeken</label>
        <input #search id="infrastructure-search" type="search" class="form-control" autocomplete="off"
               [value]="view.search()" (input)="view.setSearch(search.value)">
      </div>
      @if (view.hasDatacenterFilter()) {
        <div class="field">
          <label class="form-label" for="infrastructure-filter-datacenter">Datacenter</label>
          <select #datacenter id="infrastructure-filter-datacenter" class="form-select" (change)="view.setDatacenter(datacenter.value)">
            <option value="" [selected]="view.datacenterId() === ''">Alle datacenters</option>
            @for (item of store.datacenters(); track item.id) {
              <option [value]="item.id" [selected]="view.datacenterId() === '' + item.id">{{ item.name }}</option>
            }
          </select>
        </div>
      }
      <button type="button" class="btn btn-outline" (click)="view.clearFilters()" [disabled]="!view.filterActive()"
              [title]="view.filterActive() ? 'Alle filters wissen' : 'Er staan geen filters aan'">
        <fa-icon [icon]="faXmark" /> Filters wissen
      </button>
    </div>
  `
})
export class InfrastructureFilterRow {
  store = inject(InfrastructureStore);
  view = inject(InfrastructureView);

  faXmark = faXmark;
}
