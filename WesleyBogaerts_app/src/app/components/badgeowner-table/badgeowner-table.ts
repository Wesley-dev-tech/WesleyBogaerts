import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faCircleExclamation, faEye, faFileExport, faUserPlus } from '@fortawesome/free-solid-svg-icons';
import { Auth } from '../../services/auth';
import { BadgeownerFilter } from '../../services/badgeowner-filter';
import { formatDate, statusIcon, typeName } from '../../services/badge-format';
import { downloadSheet } from '../../services/spreadsheet-export';
import { BadgeownerFilterRow } from '../badgeowner-filter-row/badgeowner-filter-row';
import { BadgeownerPager } from '../badgeowner-pager/badgeowner-pager';

// Het kader van de lijst, dat de pagina vult tot onderaan: de kop met de knoppen, de filters,
// de tabel met de gefilterde badgeowners en onderaan de paginering.
// Smaller dan 1200px maakt styles.css van elke rij een lijst "label: waarde" (via data-label).
@Component({
  selector: 'app-badgeowner-table',
  imports: [RouterLink, FaIconComponent, BadgeownerFilterRow, BadgeownerPager],
  template: `
    <section class="panel table-panel fill-row">
      <div class="panel-head">
        <h2>Badgeowners</h2>
        <!-- De foutmelding van het laden staat naast de titel, zo groeit het kader nooit. Het aantal staat onderaan bij de paginering. -->
        @if (filter.errorMessage()) {
          <span class="count error"><fa-icon [icon]="faCircleExclamation" /> {{ filter.errorMessage() }}</span>
        }
        <div class="actions">
          <button type="button" class="btn btn-outline" (click)="exportSheet()" [disabled]="filter.filtered().length === 0"
                  [title]="filter.filtered().length === 0 ? 'Er zijn geen badgeowners om te exporteren' : 'De gefilterde badgeowners downloaden als spreadsheet (Excel of Google Spreadsheets)'">
            <fa-icon [icon]="faFileExport" /> Exporteren
          </button>
          @if (auth.canCreateBadgeowners()) {
            <a routerLink="/badgeowners/new" class="btn btn-primary"><fa-icon [icon]="faUserPlus" /> Nieuwe badgeowner</a>
          }
        </div>
      </div>

      <app-badgeowner-filter-row />

      <div class="table-scroll">
        <table class="data-table">
          <thead>
            <tr><th>Naam</th><th>Company</th><th>Badge</th><th>Soort</th><th>Geldig tot</th><th>Status</th><th></th></tr>
          </thead>
          <tbody>
            @for (owner of filter.visible(); track owner.id) {
              <tr>
                <td data-label="Naam">{{ owner.firstName }} {{ owner.lastName }}</td>
                <td data-label="Company">{{ owner.companyName }}</td>
                <td data-label="Badge">{{ owner.badgeNumber }}</td>
                <td data-label="Soort">{{ typeName(owner.type) }}</td>
                <td data-label="Geldig tot">{{ formatDate(owner.validUntil) }}</td>
                <td data-label="Status">
                  <span class="status" [class.blocked]="owner.status === 'Geblokkeerd'"><fa-icon [icon]="statusIcon(owner.status)" /> {{ owner.status }}</span>
                </td>
                <td class="row-actions">
                  <a [routerLink]="['/badgeowners', owner.id]" class="btn btn-primary"><fa-icon [icon]="faEye" /> Bekijken</a>
                </td>
              </tr>
            } @empty {
              <tr><td class="empty" colspan="7">Geen badgeowners gevonden</td></tr>
            }
          </tbody>
        </table>
      </div>

      <app-badgeowner-pager />
    </section>
  `,
  styles: [`
    /* Het kader vult de hoogte van dit component (zie pages/badgeowners/badgeowners.ts) */
    .fill-row { flex: 1; min-height: 0; }
    /* De foutmelding naast de titel: het icoon en de tekst naast elkaar */
    .count.error { display: inline-flex; align-items: center; gap: var(--space-2); color: var(--color-danger); }
    /* Het icoon en het woord van de status naast elkaar op 1 regel */
    .status { display: inline-flex; align-items: center; gap: var(--space-2); }
    .blocked fa-icon { color: var(--color-danger); }
    /* Gsm: de knop Filters en de filters die eronder openklappen staan onder elkaar (flexbox), met dezelfde afstand
       als tussen de andere delen van het kader. styles.css zet de knop in het midden.
       Een laadfout komt er op de plaats van de titel van het kader (even hoog), zo verschuift er niets. */
    @media (max-width: 767.98px) {
      .panel-head:has(.count.error) h2 { display: none; }
      .count.error { min-height: calc(1.2 * var(--text-panel-title)); }
      app-badgeowner-filter-row { display: flex; flex-direction: column; gap: var(--space-3); }
    }
  `]
})
export class BadgeownerTable {
  auth = inject(Auth);
  filter = inject(BadgeownerFilter);

  faEye = faEye;
  faFileExport = faFileExport;
  faUserPlus = faUserPlus;
  faCircleExclamation = faCircleExclamation;

  // De gedeelde functies uit badge-format.ts, zodat de template ze kan gebruiken
  formatDate = formatDate;
  typeName = typeName;
  statusIcon = statusIcon;

  // Downloadt alle gefilterde badgeowners (niet enkel deze pagina) als Excel-bestand: dezelfde kolommen en
  // dezelfde tekst als in de tabel op het scherm
  exportSheet() {
    const rows = this.filter.filtered().map(owner => ({
      Naam: owner.firstName + ' ' + owner.lastName,
      Company: owner.companyName,
      Badge: owner.badgeNumber,
      Soort: typeName(owner.type),
      'Geldig tot': formatDate(owner.validUntil),
      Status: owner.status
    }));
    downloadSheet('badgeowners.xlsx', 'Badgeowners', rows);
  }
}
