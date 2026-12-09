import { Component, inject, signal } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faCircleExclamation, faPen, faTrash, faXmark } from '@fortawesome/free-solid-svg-icons';
import { ClientStore } from '../../services/client-store';
import { ClientDraft } from '../../services/client-draft';
import { ClientFilter } from '../../services/client-filter';
import { ClientHead } from '../client-head/client-head';
import { ClientFilterRow } from '../client-filter-row/client-filter-row';
import { ClientPager } from '../client-pager/client-pager';
import { Client } from '../../models/client';

// Het kader met de clients: de kop, de filters, de tabel (zoveel rijen als er op het scherm passen) en de paginering.
// Elke rij heeft dezelfde knoppen: aanpassen (in het venster boven de lijst) en verwijderen (na een bevestiging in de rij zelf).
// Smaller dan 1200px maakt styles.css van elke rij een lijst "label: waarde" (via data-label).
@Component({
  selector: 'app-client-table',
  imports: [FaIconComponent, ClientHead, ClientFilterRow, ClientPager],
  template: `
    <section class="panel table-panel fill-row">
      <app-client-head />
      <app-client-filter-row />

      <div class="table-scroll">
        <table class="data-table">
          <thead>
            <tr><th>Naam</th><th>E-mail</th><th>Telefoon</th><th>Company</th><th class="row-actions"></th></tr>
          </thead>
          <tbody>
            @for (client of filter.visible(); track client.id) {
              <tr>
                <td data-label="Naam">{{ client.firstName }} {{ client.lastName }}</td>
                <!-- Mislukt het verwijderen, dan staat de melding op de plaats van de gegevens: de rij blijft even hoog -->
                @if (failedId() === client.id) {
                  <td class="row-error" colspan="3" data-label="Fout">
                    <span class="form-error"><fa-icon [icon]="faCircleExclamation" /> {{ errorMessage() }}</span>
                  </td>
                } @else {
                  <td data-label="E-mail">{{ client.email }}</td>
                  <td data-label="Telefoon">{{ client.phone || 'Niet ingevuld' }}</td>
                  <td data-label="Company">{{ client.companyName }}</td>
                }
                <td class="row-actions">
                  @if (confirmingId() === client.id) {
                    <button type="button" class="btn btn-outline" (click)="remove(client)"
                            [disabled]="removing()" [title]="removing() ? 'Bezig met verwijderen' : ''">
                      <fa-icon [icon]="faTrash" /> Ja, verwijderen
                    </button>
                    <button type="button" class="btn btn-outline" (click)="cancelConfirm()"
                            [disabled]="removing()" [title]="removing() ? 'Bezig met verwijderen' : ''">
                      <fa-icon [icon]="faXmark" /> Annuleren
                    </button>
                  } @else {
                    <button type="button" class="btn btn-outline" (click)="draft.startEdit(client)"
                            [disabled]="draft.editing()?.id === client.id"
                            [title]="draft.editing()?.id === client.id ? 'Deze client staat al in het formulier' : ''">
                      <fa-icon [icon]="faPen" /> Aanpassen
                    </button>
                    <button type="button" class="btn btn-outline" (click)="askConfirm(client)">
                      <fa-icon [icon]="faTrash" /> Verwijderen
                    </button>
                  }
                </td>
              </tr>
            } @empty {
              <tr><td class="empty" colspan="5">Geen clients gevonden</td></tr>
            }
          </tbody>
        </table>
      </div>

      <app-client-pager />
    </section>
  `,
  styles: [`
    /* Het kader vult de hoogte van dit component (zie pages/clients.ts), de paginering staat onderaan */
    .fill-row { flex: 1; min-height: 0; }
    /* De kop, de filters en de paginering zijn zo hoog als hun inhoud: de tabel krijgt de rest */
    app-client-head, app-client-filter-row, app-client-pager { display: block; flex: none; }
    /* De kolom met de knoppen is altijd even breed, ook als de 2 knoppen van de bevestiging er staan:
       zo verspringen de andere kolommen niet */
    .data-table .row-actions { width: 21.5rem; }
    /* Een e-mailadres is het langste gegeven van de rij: die kolom is iets breder dan de andere */
    .data-table th:nth-child(2) { width: 27%; }
    .row-error .form-error { margin: 0; }
    /* Gsm: de knop Filters in het midden met de filters eronder (flexbox), zelfde ruimte als tussen de delen van het kader */
    @media (max-width: 767.98px) {
      app-client-filter-row { display: flex; flex-direction: column; gap: var(--space-3); }
    }
    @media (max-width: 1199.98px) {
      .data-table .row-actions { width: auto; }
      /* De melding is even hoog als de 3 regels gegevens die ze vervangt */
      .row-error { min-height: calc(4.5 * var(--text-sm) + 2 * var(--space-1)); }
    }
  `]
})
export class ClientTable {
  private store = inject(ClientStore);
  draft = inject(ClientDraft);
  filter = inject(ClientFilter);

  confirmingId = signal<number | null>(null);   // de client waarvoor nu de bevestiging staat
  failedId = signal<number | null>(null);       // de client waarbij het verwijderen mislukte
  removing = signal(false);
  errorMessage = signal('');

  faCircleExclamation = faCircleExclamation;
  faPen = faPen;
  faTrash = faTrash;
  faXmark = faXmark;

  // Eerst om bevestiging vragen: zo verwijder je een client niet met 1 verkeerde klik
  askConfirm(client: Client) {
    this.failedId.set(null);
    this.confirmingId.set(client.id);
  }

  // Annuleren in de rij: de gewone knoppen komen terug, er wordt niets verwijderd
  cancelConfirm() {
    this.confirmingId.set(null);
  }

  // De client verwijderen na de bevestiging; mislukt het, dan komt de melding in de rij van die client
  async remove(client: Client) {
    this.removing.set(true);
    this.failedId.set(null);

    try {
      await this.store.remove(client.id);
      // Stond deze client in het formulier, dan gaat het formulier dicht
      if (this.draft.editing()?.id === client.id) {
        this.draft.startNew();
      }
    } catch (error) {
      this.errorMessage.set((error as Error).message);
      this.failedId.set(client.id);
    }

    this.confirmingId.set(null);
    this.removing.set(false);
  }
}
