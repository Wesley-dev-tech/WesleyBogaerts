import { Component, computed, inject } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faCircleExclamation, faFileExport, faUserPlus } from '@fortawesome/free-solid-svg-icons';
import { ClientStore } from '../services/client-store';
import { ClientFilter } from '../services/client-filter';
import { ClientDraft } from '../services/client-draft';
import { downloadXml } from '../services/xml-export';

// De kop van het kader met de clients: de titel, het aantal clients na het filteren en rechts de knoppen
// Exporteren (XML) en Nieuwe client. Mislukt het laden van de lijst, dan staat de melding op de plaats van het aantal:
// de kop blijft even hoog.
@Component({
  selector: 'app-client-head',
  imports: [FaIconComponent],
  template: `
    <div class="panel-head">
      <h2>Clients</h2>
      @if (store.loadError()) {
        <span class="count load-error"><fa-icon [icon]="faCircleExclamation" /> {{ store.loadError() }}</span>
      } @else {
        <span class="count">{{ countText() }}</span>
      }
      <div class="actions">
        <button type="button" class="btn btn-outline" (click)="exportXml()" [disabled]="filter.filtered().length === 0"
                [title]="filter.filtered().length === 0 ? 'Er zijn geen clients om te exporteren' : 'De gefilterde clients downloaden als XML'">
          <fa-icon [icon]="faFileExport" /> Exporteren (XML)
        </button>
        <button type="button" class="btn btn-primary" (click)="draft.openNew()"
                [disabled]="draft.open() && draft.editing() === null"
                [title]="draft.open() && draft.editing() === null ? 'Het formulier staat al klaar voor een nieuwe client' : ''">
          <fa-icon [icon]="faUserPlus" /> Nieuwe client
        </button>
      </div>
    </div>
  `,
  styles: [`
    /* De melding van het laden: icoon en tekst op 1 regel, in de kleur van een fout */
    .load-error { display: flex; align-items: center; gap: var(--space-2); color: var(--color-danger); }
  `]
})
export class ClientHead {
  store = inject(ClientStore);
  filter = inject(ClientFilter);
  draft = inject(ClientDraft);

  faCircleExclamation = faCircleExclamation;
  faFileExport = faFileExport;
  faUserPlus = faUserPlus;

  // Het aantal clients na het filteren, bv. "8 clients" of "1 client"
  countText = computed(() => {
    const count = this.filter.filtered().length;
    return count + (count === 1 ? ' client' : ' clients');
  });

  // Alle gefilterde clients (niet enkel de pagina die je ziet) als XML-bestand, met de velden van de tabel
  exportXml() {
    const rows = this.filter.filtered().map(client => ({
      Naam: client.firstName + ' ' + client.lastName,
      'E-mail': client.email,
      Telefoon: client.phone ?? '',
      Company: client.companyName
    }));
    downloadXml('clients.xml', 'Clients', rows);
  }
}
