import { Component, computed, inject } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faXmark } from '@fortawesome/free-solid-svg-icons';
import { BadgeownerFilter } from '../services/badgeowner-filter';

// De rij met de filters in het kader van de lijst: zoeken op naam, badgenummer en company,
// kiezen op status en (als je er meer dan 1 ziet) op company, en de knop om alle filters te wissen.
@Component({
  selector: 'app-badgeowner-filter-row',
  imports: [FaIconComponent],
  template: `
    <div class="filter-row">
      <div class="field search">
        <label class="form-label" for="filter-search">Zoeken</label>
        <input #search id="filter-search" type="search" class="form-control" autocomplete="off"
               [value]="filter.search()" (input)="filter.setSearch(search.value)">
      </div>
      <div class="field">
        <label class="form-label" for="filter-status">Status</label>
        <select #statusSelect id="filter-status" class="form-select" (change)="filter.setStatus(statusSelect.value)">
          <option value="" [selected]="filter.status() === ''">Alle statussen</option>
          @for (status of statuses; track status) {
            <option [value]="status" [selected]="filter.status() === status">{{ status }}</option>
          }
        </select>
      </div>
      @if (filter.companies().length > 1) {
        <div class="field">
          <label class="form-label" for="filter-company">Company</label>
          <select #companySelect id="filter-company" class="form-select" (change)="filter.setCompany(companySelect.value)">
            <option value="" [selected]="filter.company() === ''">Alle companies</option>
            @for (company of filter.companies(); track company) {
              <option [value]="company" [selected]="filter.company() === company">{{ company }}</option>
            }
          </select>
        </div>
      }
      <button type="button" class="btn btn-outline" (click)="filter.clear()" [disabled]="!active()"
              [title]="active() ? 'Alle filters wissen' : 'Er staan geen filters aan'">
        <fa-icon [icon]="faXmark" /> Filters wissen
      </button>
    </div>
  `,
  styles: [`
    .form-label { white-space: nowrap; }
    /* Tablet: Zoeken op een eigen regel, zodat de keuzelijsten breed genoeg blijven voor hun langste keuze */
    @media (min-width: 768px) and (max-width: 1023.98px) {
      .filter-row { flex-wrap: wrap; }
      .filter-row .field.search { flex: 1 1 100%; }
    }
  `]
})
export class BadgeownerFilterRow {
  filter = inject(BadgeownerFilter);

  statuses = ['Actief', 'Nog niet geldig', 'Verlopen', 'Geblokkeerd'];
  faXmark = faXmark;

  // true: er staat minstens 1 filter aan
  active = computed(() => this.filter.search() !== '' || this.filter.status() !== '' || this.filter.company() !== '');
}
