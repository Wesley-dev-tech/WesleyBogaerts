import { Component, inject, signal } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faTrash, faXmark } from '@fortawesome/free-solid-svg-icons';
import { InfrastructureView } from '../../services/infrastructure-view';
import { InfrastructureRow } from '../../models/infrastructure-row';
import { InfrastructureHead } from '../infrastructure-head/infrastructure-head';
import { InfrastructureFilterRow } from '../infrastructure-filter-row/infrastructure-filter-row';
import { InfrastructurePager } from '../infrastructure-pager/infrastructure-pager';

// Het kader met de lijst van het gekozen tabblad, zoals de lijsten Badgeowners en Clients: de kop, de filters,
// de tabel (zoveel rijen als er op het scherm passen) en de paginering. Elke rij zegt zelf waar ze bij hoort.
// Verwijderen vraagt eerst een bevestiging in de rij zelf. De API verwijdert alles eronder mee (de zalen en de
// serverruimtes). Weigert de API (409: de company heeft nog gebruikers of serverruimtes), dan staat haar melding in de
// kop van het kader (infrastructure-head.ts): het kader en de rijen veranderen niet van maat.
// Smaller dan 1200px maakt styles.css van elke rij een lijst "label: waarde" (via data-label).
@Component({
  selector: 'app-infrastructure-table',
  imports: [FaIconComponent, InfrastructureHead, InfrastructureFilterRow, InfrastructurePager],
  template: `
    <section class="panel table-panel fill-row">
      <app-infrastructure-head />
      <app-infrastructure-filter-row />

      <div class="table-scroll">
        <table class="data-table">
          <thead>
            <tr>
              @for (column of view.current().columns; track column) {
                <th>{{ column }}</th>
              }
              <th class="row-actions"></th>
            </tr>
          </thead>
          <tbody>
            @for (row of view.visible(); track row.id) {
              <tr>
                @for (cell of row.cells; track $index) {
                  <td [attr.data-label]="view.current().columns[$index]">{{ cell }}</td>
                }
                <td class="row-actions">
                  @if (view.confirmingId() === row.id) {
                    <button type="button" class="btn btn-outline" (click)="remove(row)"
                            [disabled]="removing()" [title]="removing() ? 'Bezig met verwijderen' : ''">
                      <fa-icon [icon]="faTrash" /> Ja, verwijderen
                    </button>
                    <button type="button" class="btn btn-outline" (click)="view.cancelConfirm()"
                            [disabled]="removing()" [title]="removing() ? 'Bezig met verwijderen' : ''">
                      <fa-icon [icon]="faXmark" /> Annuleren
                    </button>
                  } @else {
                    <button type="button" class="btn btn-outline" (click)="view.askConfirm(row)">
                      <fa-icon [icon]="faTrash" /> Verwijderen
                    </button>
                  }
                </td>
              </tr>
            } @empty {
              <tr><td class="empty" [attr.colspan]="view.current().columns.length + 1">Geen resultaten</td></tr>
            }
          </tbody>
        </table>
      </div>

      <app-infrastructure-pager />
    </section>
  `,
  styles: [`
    /* Het kader vult de hoogte van dit component (zie pages/infrastructure/infrastructure.ts), de tabel schuift binnen het kader */
    .fill-row { flex: 1; min-height: 0; }
    /* De filters en de paginering zijn zo hoog als hun inhoud: de tabel krijgt de rest */
    app-infrastructure-head, app-infrastructure-pager { display: block; flex: none; }
    /* Flexbox: op de gsm staat de knop Filters in het midden met de uitgeklapte filters eronder */
    app-infrastructure-filter-row { display: flex; flex-direction: column; gap: var(--space-3); flex: none; }
    /* De kolom met de knoppen is altijd even breed, ook als de 2 knoppen van de bevestiging er staan:
       zo verspringen de andere kolommen niet */
    .data-table .row-actions { width: 20rem; }
    @media (max-width: 1199.98px) {
      .data-table .row-actions { width: auto; }
    }
  `]
})
export class InfrastructureTable {
  view = inject(InfrastructureView);

  removing = signal(false);

  faTrash = faTrash;
  faXmark = faXmark;

  // De rij verwijderen na de bevestiging; weigert de API (bv. 409 bij een company), dan komt haar melding in de kop van het kader
  async remove(row: InfrastructureRow) {
    this.removing.set(true);
    this.view.clearMessage();

    try {
      await this.view.remove(row);
    } catch (error) {
      this.view.showMessage((error as Error).message);
    }

    this.view.cancelConfirm();
    this.removing.set(false);
  }
}
