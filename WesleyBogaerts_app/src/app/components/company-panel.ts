import { Component, inject, signal } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faCircleExclamation, faTrash } from '@fortawesome/free-solid-svg-icons';
import { InfrastructureStore } from '../services/infrastructure-store';
import { firstSentence } from '../services/infrastructure-rules';
import { Lookups } from '../services/lookups';
import { Company } from '../models/company';
import { CompanyForm } from './company-form';

// Kader Companies, onder de 3 kaders: de companies die serverruimtes huren, naast elkaar in een raster.
// Bovenaan een nieuwe company toevoegen. Verwijderen staat altijd aan: heeft de company nog gebruikers of
// serverruimtes, dan weigert de API (409) en staat haar melding in de kop, op de plaats van het aantal.
@Component({
  selector: 'app-company-panel',
  imports: [FaIconComponent, CompanyForm],
  template: `
    <section class="panel card">
      <div class="panel-head">
        <h2>Companies</h2>
        @if (store.companyError()) {
          <p class="count form-error" [title]="store.companyError()"><fa-icon [icon]="faCircleExclamation" /> {{ short(store.companyError()) }}</p>
        } @else {
          <span class="count">{{ lookups.companies().length }}</span>
        }
      </div>
      <app-company-form />

      <ul class="items">
        @for (company of lookups.companies(); track company.id) {
          <li class="item">
            <span class="text">
              <span class="name">{{ company.name }}</span>
              <span class="where">{{ roomCount(company) }} {{ roomCount(company) === 1 ? 'ruimte' : 'ruimtes' }}</span>
            </span>
            <button type="button" class="btn btn-primary" (click)="remove(company)"><fa-icon [icon]="faTrash" /> Verwijderen</button>
          </li>
        }
      </ul>
    </section>
  `,
  styles: [`
    .card { display: flex; flex-direction: column; gap: var(--space-4); padding: var(--space-4); overflow: hidden; }
    .card > * { flex: none; display: block; }
    .card > .panel-head { display: flex; }
    /* Het aantal en de melding zijn even hoog: de kop verandert nooit van maat */
    .panel-head .count { display: flex; align-items: center; height: 1.25rem; font-weight: 700; }
    .panel-head .form-error { gap: var(--space-1); margin: 0 0 0 auto; font-size: 0.75rem; font-weight: 500; line-height: 1; }
    /* De companies naast elkaar: 4 per rij op desktop, 2 op een tablet, 1 op de gsm. Het kader is zo hoog als zijn inhoud. */
    .card > .items {
      display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); column-gap: var(--space-4);
      list-style: none; margin: 0; padding: 0; border-top: 1px solid var(--color-line);
    }
    /* Elke rij is even hoog: links de naam met een kleinere regel eronder, rechts de knop Verwijderen */
    .item {
      display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; column-gap: var(--space-3); row-gap: var(--space-1);
      height: var(--row-height); border-bottom: 1px solid var(--color-line);
    }
    .item.hint { display: flex; padding: 0 var(--space-2); }
    .text { display: block; min-width: 0; padding: 0 var(--space-2); }
    .name, .where { display: block; line-height: 1.2; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .name { font-weight: 600; }
    .where { font-size: var(--text-sm); }
    /* Tablet en gsm: de kaders staan onder elkaar.  */
    @media (max-width: 1199.98px) {
      .card > .items { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    }
    @media (max-width: 767.98px) {
      .card > .items { grid-template-columns: minmax(0, 1fr); }
    }
    /* De knop Verwijderen staat dan onder de naam, in het midden */
    @media (max-width: 1199.98px) {
      .item { grid-template-columns: minmax(0, 1fr); justify-items: center; align-content: center; height: 6rem; }
      .item.hint { height: var(--row-height); }
      .text, .pick { justify-self: stretch; }
    }
  `]
})
export class CompanyPanel {
  lookups = inject(Lookups);
  store = inject(InfrastructureStore);

  faCircleExclamation = faCircleExclamation;
  faTrash = faTrash;

  // true: er loopt al een verwijdering, een tweede klik slaan we over
  removing = signal(false);

  // De melding past op 1 regel: enkel de eerste zin, de volledige tekst staat in de title
  short = firstSentence;

  // Hoeveel serverruimtes deze company huurt, geteld in alle datacenters
  roomCount(company: Company) {
    const rooms = this.store.datacenters().flatMap(datacenter => datacenter.halls).flatMap(hall => hall.rooms);
    return rooms.filter(room => room.companyId === company.id).length;
  }

  // De company verwijderen. Weigert de API, dan tonen we haar melding in de kop.
  async remove(company: Company) {
    if (this.removing()) {
      return;
    }
    this.removing.set(true);
    this.store.companyError.set('');

    try {
      await this.store.removeCompany(company.id);
    } catch (error) {
      this.store.companyError.set((error as Error).message);   // bv. "Deze company heeft nog gebruikers ..." (409)
    }

    this.removing.set(false);
  }
}
