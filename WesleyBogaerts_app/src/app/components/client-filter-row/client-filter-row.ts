import { Component, computed, inject, signal } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faFilter, faXmark } from '@fortawesome/free-solid-svg-icons';
import { ClientFilter } from '../../services/client-filter';

// De rij met de filters boven de tabel met clients: zoeken op naam, e-mail of company, kiezen uit 1 company
// en de knop Filters wissen. Op een gsm klappen de filters open en dicht met de knop Filters (uitklapmenu),
// op een groter scherm staan ze altijd open en is die knop er niet (zie styles.css).
@Component({
  selector: 'app-client-filter-row',
  imports: [FaIconComponent],
  template: `
    <button type="button" class="btn btn-outline filter-toggle" (click)="toggleFilters()"
            [attr.aria-expanded]="filtersOpen()" aria-controls="client-filters">
      <fa-icon [icon]="faFilter" /> {{ toggleText() }}
    </button>

    <div class="filter-row" id="client-filters" [class.open]="filtersOpen()">
      <div class="field search">
        <label class="form-label" for="client-search">Zoeken</label>
        <input #search id="client-search" type="search" class="form-control" autocomplete="off"
               [value]="filter.search()" (input)="filter.setSearch(search.value)">
      </div>
      <div class="field">
        <label class="form-label" for="client-filter-company">Company</label>
        <select #company id="client-filter-company" class="form-select" (change)="filter.setCompany(company.value)">
          <option value="" [selected]="filter.companyId() === ''">Alle companies</option>
          @for (item of filter.companies(); track item.id) {
            <option [value]="item.id" [selected]="filter.companyId() === '' + item.id">{{ item.name }}</option>
          }
        </select>
      </div>
      <button type="button" class="btn btn-outline" (click)="filter.clear()" [disabled]="!active()"
              [title]="active() ? 'Alle filters wissen' : 'Er staan geen filters aan'">
        <fa-icon [icon]="faXmark" /> Filters wissen
      </button>
    </div>
  `
})
export class ClientFilterRow {
  filter = inject(ClientFilter);

  faFilter = faFilter;
  faXmark = faXmark;

  filtersOpen = signal(false);   // true: op een gsm staan de filters opengeklapt

  // Het aantal filters dat aan staat: een zoekterm en een company tellen elk voor 1
  activeCount = computed(() => (this.filter.search() !== '' ? 1 : 0) + (this.filter.companyId() !== '' ? 1 : 0));

  // true: er staat een zoekterm of een company in het filter
  active = computed(() => this.activeCount() > 0);

  // De tekst op de knop Filters: met het aantal filters erbij als er aan staan, bv. "Filters (1)"
  toggleText = computed(() => this.active() ? 'Filters (' + this.activeCount() + ')' : 'Filters');

  // De knop Filters op een gsm: de filters openklappen of weer dichtklappen
  toggleFilters() {
    this.filtersOpen.update(value => !value);
  }
}
