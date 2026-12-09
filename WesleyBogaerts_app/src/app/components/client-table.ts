import { Component, computed, inject, signal } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faChevronLeft, faChevronRight, faCircleExclamation, faPen, faTrash, faXmark } from '@fortawesome/free-solid-svg-icons';
import { ClientStore } from '../services/client-store';
import { ClientDraft } from '../services/client-draft';
import { Client } from '../models/client';

const PER_PAGE = 10;

// De tabel met clients, 10 per pagina, zoals de tabel met badgeowners. Onder 1200px wordt elke rij een blok met labels.
// Elke rij heeft dezelfde knoppen: aanpassen (in het formulier erboven) en verwijderen (na een bevestiging).
@Component({
  selector: 'app-client-table',
  imports: [FaIconComponent],
  template: `
    <section class="panel list">
      <h2 class="panel-title"><span class="line-icon line-icon-users" aria-hidden="true"></span> Overzicht</h2>

      @if (errorMessage()) {
        <p class="form-error"><fa-icon [icon]="faCircleExclamation" /> {{ errorMessage() }}</p>
      }

      <div class="rows">
        <table>
          <thead>
            <tr><th>Naam</th><th>E-mail</th><th>Telefoon</th><th>Company</th><th></th></tr>
          </thead>
          <tbody>
            @for (client of visibleRows(); track client.id) {
              <tr>
                <td data-label="Naam">{{ client.firstName }} {{ client.lastName }}</td>
                <td data-label="E-mail">{{ client.email }}</td>
                <td data-label="Telefoon">{{ client.phone || 'Niet ingevuld' }}</td>
                <td data-label="Company">{{ client.companyName }}</td>
                <td class="action">
                  @if (confirmingId() === client.id) {
                    <button type="button" class="btn btn-outline" (click)="remove(client)"
                            [disabled]="removing()" [title]="removing() ? 'Bezig met verwijderen' : ''">
                      <fa-icon [icon]="faTrash" /> Ja, verwijderen
                    </button>
                    <button type="button" class="btn btn-outline" (click)="confirmingId.set(null)"
                            [disabled]="removing()" [title]="removing() ? 'Bezig met verwijderen' : ''">
                      <fa-icon [icon]="faXmark" /> Annuleren
                    </button>
                  } @else {
                    <button type="button" class="btn btn-outline" (click)="draft.startEdit(client)"
                            [disabled]="draft.editing()?.id === client.id"
                            [title]="draft.editing()?.id === client.id ? 'Deze client staat al in het formulier' : ''">
                      <fa-icon [icon]="faPen" /> Aanpassen
                    </button>
                    <button type="button" class="btn btn-outline" (click)="confirmingId.set(client.id)">
                      <fa-icon [icon]="faTrash" /> Verwijderen
                    </button>
                  }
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
    .form-error { white-space: nowrap; }
    .rows { flex: 1; min-height: 0; overflow: auto; }
    table { width: 100%; border-collapse: collapse; }
    th { font-weight: 700; text-align: left; border-bottom: 1px solid var(--color-line); }
    th, td { padding: var(--space-2) var(--space-3); white-space: nowrap; vertical-align: middle; }
    th:first-child, td:first-child { padding-left: 0; }
    th:last-child, td:last-child { padding-right: 0; }
    tbody tr + tr { border-top: 1px solid var(--color-line); }
    .action { text-align: right; }
    .action .btn + .btn { margin-left: var(--space-3); }
    .pager {
      display: flex; align-items: center; justify-content: flex-end; gap: var(--space-3);
      padding-top: var(--space-4); white-space: nowrap;
    }

    /* Onder 1200px: elke rij een blok met elke waarde achter zijn label, de blokken naast elkaar als het past */
    @media (max-width: 1199.98px) {
      thead { display: none; }
      table, tr, td { display: block; }
      tbody { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(18rem, 100%), 1fr)); column-gap: var(--space-6); }
      tbody tr + tr { border-top: 0; }
      tr { padding: var(--space-3) 0; border-top: 1px solid var(--color-line); }
      th, td { padding: var(--space-1) 0; }
      td { display: flex; align-items: center; gap: var(--space-2); }
      td[data-label]::before { content: attr(data-label) ':'; font-weight: 700; }
      .action { gap: var(--space-3); padding-top: var(--space-2); }
      .action .btn + .btn { margin-left: 0; }
    }
    /* Gsm: knoppen in het midden */
    @media (max-width: 767.98px) {
      .action, .pager { justify-content: center; }
    }
  `]
})
export class ClientTable {
  private store = inject(ClientStore);
  draft = inject(ClientDraft);

  page = signal(1);

  // Het aantal pagina's, minstens 1
  pageCount = computed(() => Math.max(1, Math.ceil(this.store.clients().length / PER_PAGE)));

  // Wordt de lijst korter door het pollen, dan tonen we de laatste pagina die nog bestaat
  currentPage = computed(() => Math.min(this.page(), this.pageCount()));

  visibleRows = computed(() => {
    const start = (this.currentPage() - 1) * PER_PAGE;
    return this.store.clients().slice(start, start + PER_PAGE);
  });

  confirmingId = signal<number | null>(null);   // de client waarvoor nu de bevestiging staat
  removing = signal(false);
  errorMessage = signal('');

  faChevronLeft = faChevronLeft;
  faChevronRight = faChevronRight;
  faCircleExclamation = faCircleExclamation;
  faPen = faPen;
  faTrash = faTrash;
  faXmark = faXmark;

  async remove(client: Client) {
    this.removing.set(true);
    this.errorMessage.set('');

    try {
      await this.store.remove(client.id);
      // Stond deze client in het formulier, dan wordt het formulier weer leeg
      if (this.draft.editing()?.id === client.id) {
        this.draft.startNew();
      }
    } catch (error) {
      this.errorMessage.set((error as Error).message);
    }

    this.confirmingId.set(null);
    this.removing.set(false);
  }
}
