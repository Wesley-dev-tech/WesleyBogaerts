import { Component, inject } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faChevronLeft, faChevronRight } from '@fortawesome/free-solid-svg-icons';
import { ClientFilter } from '../services/client-filter';

// De paginering onderaan in het kader van de tabel (klasse pager uit styles.css): links kies je het aantal rijen
// per pagina, in het midden staan de knoppen met de pagina's, rechts staat welke rijen je ziet
@Component({
  selector: 'app-client-pager',
  imports: [FaIconComponent],
  template: `
    <div class="pager">
      <div class="page-size">
        <label class="form-label" for="client-page-size">Per pagina</label>
        <select #sizeSelect id="client-page-size" class="form-select" title="Kies hoeveel rijen je per pagina ziet"
                (change)="filter.setPageSize(sizeSelect.value)">
          <option value="0" [selected]="filter.chosenSize() === 0">Automatisch</option>
          @for (size of sizes; track size) {
            <option [value]="size" [selected]="filter.chosenSize() === size">{{ size }}</option>
          }
        </select>
      </div>
      <ul class="pager-nav">
        <li><button type="button" class="btn btn-outline btn-page" (click)="filter.page.set(filter.currentPage() - 1)"
                    [disabled]="filter.currentPage() === 1" title="Vorige pagina" aria-label="Vorige pagina">
              <fa-icon [icon]="faChevronLeft" /></button></li>
        @for (page of filter.pages(); track page) {
          <li><button type="button" class="btn btn-outline btn-page" [class.current]="page === filter.currentPage()"
                      [attr.aria-current]="page === filter.currentPage() ? 'page' : null"
                      [title]="'Naar pagina ' + page" (click)="filter.page.set(page)">{{ page }}</button></li>
        }
        <li><button type="button" class="btn btn-outline btn-page" (click)="filter.page.set(filter.currentPage() + 1)"
                    [disabled]="filter.currentPage() === filter.pageCount()" title="Volgende pagina" aria-label="Volgende pagina">
              <fa-icon [icon]="faChevronRight" /></button></li>
      </ul>
      <span class="pager-info">{{ filter.from() }} - {{ filter.to() }} van {{ filter.filtered().length }} clients</span>
    </div>
  `
})
export class ClientPager {
  filter = inject(ClientFilter);

  // De keuzes bij Per pagina; Automatisch toont zoveel rijen als er op het scherm passen
  sizes = [10, 25, 50];

  faChevronLeft = faChevronLeft;
  faChevronRight = faChevronRight;
}
