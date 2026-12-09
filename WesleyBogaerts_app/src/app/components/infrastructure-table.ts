import { Component, inject, signal } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faCircleExclamation, faPlus, faTrash, faXmark } from '@fortawesome/free-solid-svg-icons';
import { InfrastructureStore } from '../services/infrastructure-store';
import { InfrastructureView } from '../services/infrastructure-view';
import { InfrastructureDraft } from '../services/infrastructure-draft';
import { firstSentence } from '../services/infrastructure-rules';
import { InfrastructureRow } from '../models/infrastructure-row';
import { InfrastructureFilterRow } from './infrastructure-filter-row';
import { InfrastructurePager } from './infrastructure-pager';

// Het kader met de lijst van de gekozen tegel, zoals de lijsten Badgeowners en Clients: de kop met de titel,
// het aantal en de knop om toe te voegen, de filters, de tabel (zoveel rijen als er op het scherm passen) en de
// paginering. Elke rij zegt zelf waar ze bij hoort.
// Verwijderen vraagt eerst een bevestiging in de rij zelf. Weigert de API (bv. 409: het datacenter heeft nog zalen),
// dan staat haar melding op de plaats van het aantal in de kop: het kader en de rijen veranderen niet van maat.
// Smaller dan 1200px maakt styles.css van elke rij een lijst "label: waarde" (via data-label).
@Component({
  selector: 'app-infrastructure-table',
  imports: [FaIconComponent, InfrastructureFilterRow, InfrastructurePager],
  template: `
    <section class="panel table-panel fill-row">
      <div class="panel-head">
        <h2>{{ view.current().title }}</h2>
        @if (message()) {
          <span class="count error" role="alert" [title]="message()"><fa-icon [icon]="faCircleExclamation" /> {{ short(message()) }}</span>
        } @else {
          <span class="count">{{ view.countText() }}</span>
        }
        <div class="actions">
          <button type="button" class="btn btn-primary" (click)="openNew()">
            <fa-icon [icon]="faPlus" /> {{ view.current().add }}
          </button>
        </div>
      </div>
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
                    <button type="button" class="btn btn-outline" (click)="view.confirmingId.set(null)"
                            [disabled]="removing()" [title]="removing() ? 'Bezig met verwijderen' : ''">
                      <fa-icon [icon]="faXmark" /> Annuleren
                    </button>
                  } @else {
                    <button type="button" class="btn btn-outline" (click)="confirm(row)">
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
    /* Het kader vult de hoogte van dit component (zie pages/infrastructure.ts), de tabel schuift binnen het kader */
    .fill-row { flex: 1; min-height: 0; }
    /* De filters en de paginering zijn zo hoog als hun inhoud: de tabel krijgt de rest */
    app-infrastructure-filter-row, app-infrastructure-pager { display: block; flex: none; }
    /* De melding op de plaats van het aantal: icoon en tekst op 1 regel, in de kleur van een fout */
    .count.error { display: inline-flex; align-items: center; gap: var(--space-2); color: var(--color-danger); }
    /* De kolom met de knoppen is altijd even breed, ook als de 2 knoppen van de bevestiging er staan:
       zo verspringen de andere kolommen niet */
    .data-table .row-actions { width: 19rem; }
    @media (max-width: 1199.98px) {
      .data-table .row-actions { width: auto; }
    }
    /* Gsm: de kop staat onder elkaar; de melding blijft zo ver genoeg van de titel en van de knop */
    @media (max-width: 767.98px) {
      .panel-head { gap: var(--space-3); }
    }
  `]
})
export class InfrastructureTable {
  private store = inject(InfrastructureStore);
  private draft = inject(InfrastructureDraft);
  view = inject(InfrastructureView);

  removing = signal(false);

  faCircleExclamation = faCircleExclamation;
  faPlus = faPlus;
  faTrash = faTrash;
  faXmark = faXmark;

  // De melding past op 1 regel: enkel de eerste zin, de volledige tekst staat in de title
  short = firstSentence;

  // De melding van het laden of van de laatste verwijdering die geweigerd werd
  message() {
    return this.store.loadError() || this.view.message();
  }

  // De knop in de kop: het venster openen om iets toe te voegen aan de lijst die je ziet
  openNew() {
    this.view.message.set('');
    this.view.confirmingId.set(null);
    this.draft.open(this.view.tab(), this.view.hasDatacenterFilter() ? this.view.datacenterId() : '');
  }

  // Eerst om bevestiging vragen: zo verwijder je niets met 1 verkeerde klik
  confirm(row: InfrastructureRow) {
    this.view.message.set('');
    this.view.confirmingId.set(row.id);
  }

  // De rij verwijderen na de bevestiging; weigert de API, dan komt haar melding in de kop van het kader
  async remove(row: InfrastructureRow) {
    this.removing.set(true);
    this.view.message.set('');

    try {
      await this.view.remove(row);
    } catch (error) {
      this.view.message.set((error as Error).message);
    }

    this.view.confirmingId.set(null);
    this.removing.set(false);
  }
}
