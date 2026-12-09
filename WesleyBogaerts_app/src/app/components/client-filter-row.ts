import { Component, computed, inject } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faXmark } from '@fortawesome/free-solid-svg-icons';
import { ClientFilter } from '../services/client-filter';

// De rij met de filters boven de tabel met clients: zoeken op naam, e-mail of company, kiezen uit 1 company
// en de knop Filters wissen
@Component({
  selector: 'app-client-filter-row',
  imports: [FaIconComponent],
  template: `
    <div class="filter-row">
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

  faXmark = faXmark;

  // true: er staat een zoekterm of een company in het filter
  active = computed(() => this.filter.search() !== '' || this.filter.companyId() !== '');
}
