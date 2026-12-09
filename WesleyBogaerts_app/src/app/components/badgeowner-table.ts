import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faChevronLeft, faChevronRight, faEye } from '@fortawesome/free-solid-svg-icons';
import { BadgeownerStore } from '../services/badgeowner-store';
import { formatDate, statusIcon, typeName } from '../services/badge-format';

const PER_PAGE = 10;

// De tabel met badgeowners, 10 per pagina. Onder 1200px wordt elke rij een blok met labels.
@Component({
  selector: 'app-badgeowner-table',
  imports: [RouterLink, FaIconComponent],
  template: `
    <section class="panel list">
      <h2 class="panel-title"><span class="line-icon line-icon-list" aria-hidden="true"></span> Overzicht</h2>

      <div class="rows">
        <table>
          <thead>
            <tr>
              <th>Badgenummer</th>
              <th>Naam</th>
              <th>Company</th>
              <th>Soort</th>
              <th>Geldig tot</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            @for (owner of visibleRows(); track owner.id) {
              <tr>
                <td data-label="Badgenummer">{{ owner.badgeNumber }}</td>
                <td data-label="Naam">{{ owner.firstName }} {{ owner.lastName }}</td>
                <td data-label="Company">{{ owner.companyName }}</td>
                <td data-label="Soort">{{ typeName(owner.type) }}</td>
                <td data-label="Geldig tot">{{ formatDate(owner.validUntil) }}</td>
                <td data-label="Status">
                  <span class="status" [class.blocked]="owner.status === 'Geblokkeerd'">
                    <fa-icon [icon]="statusIcon(owner.status)" /> {{ owner.status }}
                  </span>
                </td>
                <td class="action">
                  <a [routerLink]="['/badgeowners', owner.id]" class="btn btn-outline">
                    <fa-icon [icon]="faEye" /> Bekijken
                  </a>
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>

      <div class="pager">
        <button type="button" class="btn btn-outline" (click)="page.set(currentPage() - 1)"
                [disabled]="currentPage() === 1"
                [title]="currentPage() === 1 ? 'Je bent al op de eerste pagina' : 'Naar de vorige pagina'">
          <fa-icon [icon]="faChevronLeft" /> Vorige
        </button>
        <span>{{ currentPage() }} van {{ pageCount() }}</span>
        <button type="button" class="btn btn-outline" (click)="page.set(currentPage() + 1)"
                [disabled]="currentPage() === pageCount()"
                [title]="currentPage() === pageCount() ? 'Je bent al op de laatste pagina' : 'Naar de volgende pagina'">
          Volgende <fa-icon [icon]="faChevronRight" />
        </button>
      </div>
    </section>
  `,
  styles: [`
    /* Het kader vult de hoogte: titel bovenaan, paginering onderaan, de rijen schuiven ertussen */
    .list { display: flex; flex-direction: column; height: 100%; }
    .rows { flex: 1; min-height: 0; overflow: auto; }
    table { width: 100%; border-collapse: collapse; }
    th { font-weight: 700; text-align: left; border-bottom: 1px solid var(--color-line); }
    th, td { padding: var(--space-2) var(--space-3); white-space: nowrap; vertical-align: middle; }
    th:first-child, td:first-child { padding-left: 0; }
    th:last-child, td:last-child { padding-right: 0; }
    tbody tr + tr { border-top: 1px solid var(--color-line); }
    .action { text-align: right; }
    .status { display: inline-flex; align-items: center; gap: var(--space-2); }
    .blocked fa-icon { color: var(--color-danger); }
    .pager {
      display: flex; align-items: center; justify-content: flex-end; gap: var(--space-3);
      padding-top: var(--space-4); white-space: nowrap;
    }

    /* Onder 1200px: elke rij een blok met elke waarde achter zijn label, de blokken naast elkaar als het past */
    @media (max-width: 1199.98px) {
      thead { display: none; }
      table, tr, td { display: block; }
      tbody { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(16rem, 100%), 1fr)); column-gap: var(--space-6); }
      tbody tr + tr { border-top: 0; }
      tr { padding: var(--space-3) 0; border-top: 1px solid var(--color-line); }
      th, td { padding: var(--space-1) 0; }
      td { display: flex; align-items: center; gap: var(--space-2); }
      td[data-label]::before { content: attr(data-label) ':'; font-weight: 700; }
      .action { padding-top: var(--space-2); }
    }
    /* Gsm: knoppen in het midden */
    @media (max-width: 767.98px) {
      .action, .pager { justify-content: center; }
    }
  `]
})
export class BadgeownerTable {
  private store = inject(BadgeownerStore);

  page = signal(1);

  // Het aantal pagina's, minstens 1
  pageCount = computed(() => Math.max(1, Math.ceil(this.store.badgeowners().length / PER_PAGE)));

  // Wordt de lijst korter door het pollen, dan tonen we de laatste pagina die nog bestaat
  currentPage = computed(() => Math.min(this.page(), this.pageCount()));

  visibleRows = computed(() => {
    const start = (this.currentPage() - 1) * PER_PAGE;
    return this.store.badgeowners().slice(start, start + PER_PAGE);
  });

  faEye = faEye;
  faChevronLeft = faChevronLeft;
  faChevronRight = faChevronRight;

  // De gedeelde functies uit badge-format.ts, zodat de template ze kan gebruiken
  formatDate = formatDate;
  typeName = typeName;
  statusIcon = statusIcon;
}
