import { Component, computed, inject, signal } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faFilter, faXmark } from '@fortawesome/free-solid-svg-icons';
import { InfrastructureStore } from '../../services/infrastructure-store';
import { InfrastructureView } from '../../services/infrastructure-view';

// De rij met filters boven de tabel van Infrastructuur: zoeken in alle tekst van een rij, en bij zalen en
// serverruimtes ook kiezen van welk datacenter je ze wil zien. Filters wissen zet alles terug.
// Op de gsm zitten de filters in een uitklapmenu: de knop Filters klapt ze open en dicht.
@Component({
  selector: 'app-infrastructure-filter-row',
  imports: [FaIconComponent],
  template: `
    <!-- Enkel op de gsm: de knop die de filters open- en dichtklapt (zie filter-toggle in styles.css) -->
    <button type="button" class="btn btn-outline filter-toggle" (click)="toggleFilters()"
            [attr.aria-expanded]="filtersOpen()" aria-controls="infrastructure-filters">
      <fa-icon [icon]="faFilter" /> {{ toggleText() }}
    </button>
    <div class="filter-row" id="infrastructure-filters" [class.open]="filtersOpen()">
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

  faFilter = faFilter;
  faXmark = faXmark;

  // true: de filters staan open op de gsm (op een groter scherm staan ze altijd open)
  filtersOpen = signal(false);

  // De tekst van de knop: "Filters", of "Filters (1)" met het aantal filters dat aan staat
  toggleText = computed(() => {
    const count = (this.view.search() !== '' ? 1 : 0) + (this.view.hasDatacenterFilter() && this.view.datacenterId() !== '' ? 1 : 0);
    return count === 0 ? 'Filters' : 'Filters (' + count + ')';
  });

  // De filters open- of dichtklappen
  toggleFilters() {
    this.filtersOpen.update(value => !value);
  }
}
