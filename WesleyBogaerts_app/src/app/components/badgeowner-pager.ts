import { Component, inject } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faChevronLeft, faChevronRight } from '@fortawesome/free-solid-svg-icons';
import { BadgeownerFilter } from '../services/badgeowner-filter';

// De paginering onderaan in het kader van de lijst (klasse pager uit styles.css): links het aantal rijen per pagina,
// in het midden de knoppen met de pagina's, rechts welke rijen je ziet.
@Component({
  selector: 'app-badgeowner-pager',
  imports: [FaIconComponent],
  template: `
    <div class="pager">
      <div class="page-size">
        <label class="form-label" for="badgeowner-page-size">Per pagina</label>
        <select #sizeSelect id="badgeowner-page-size" class="form-select" title="Kies hoeveel rijen je per pagina ziet"
                (change)="filter.setPageSize(sizeSelect.value)">
          <option value="0" [selected]="filter.chosenSize() === 0">Automatisch</option>
          @for (size of sizes; track size) {
            <option [value]="size" [selected]="filter.chosenSize() === size">{{ size }}</option>
          }
        </select>
      </div>
      <ul class="pager-nav">
        <li><button type="button" class="btn btn-outline btn-page" (click)="filter.page.set(filter.currentPage() - 1)"
                    [disabled]="filter.currentPage() === 1" aria-label="Vorige pagina"
                    [title]="filter.currentPage() === 1 ? 'Je bent al op de eerste pagina' : 'Vorige pagina'">
              <fa-icon [icon]="faChevronLeft" /></button></li>
        @for (page of filter.pages(); track page) {
          <li><button type="button" class="btn btn-outline btn-page" [class.current]="page === filter.currentPage()"
                      [attr.aria-current]="page === filter.currentPage() ? 'page' : null"
                      [title]="'Naar pagina ' + page" (click)="filter.page.set(page)">{{ page }}</button></li>
        }
        <li><button type="button" class="btn btn-outline btn-page" (click)="filter.page.set(filter.currentPage() + 1)"
                    [disabled]="filter.currentPage() === filter.pageCount()" aria-label="Volgende pagina"
                    [title]="filter.currentPage() === filter.pageCount() ? 'Je bent al op de laatste pagina' : 'Volgende pagina'">
              <fa-icon [icon]="faChevronRight" /></button></li>
      </ul>
      <span class="pager-info">{{ filter.from() }} - {{ filter.to() }} van {{ filter.filtered().length }} {{ filter.filtered().length === 1 ? 'badgeowner' : 'badgeowners' }}</span>
    </div>
  `
})
export class BadgeownerPager {
  filter = inject(BadgeownerFilter);

  // De keuzes bij Per pagina; Automatisch toont zoveel rijen als er op het scherm passen
  sizes = [10, 25, 50];

  faChevronLeft = faChevronLeft;
  faChevronRight = faChevronRight;
}
