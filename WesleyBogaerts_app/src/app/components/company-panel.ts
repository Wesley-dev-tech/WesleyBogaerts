import { Component, inject, signal } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faCircleExclamation, faTrash } from '@fortawesome/free-solid-svg-icons';
import { InfrastructureStore } from '../services/infrastructure-store';
import { Lookups } from '../services/lookups';
import { firstSentence } from '../services/infrastructure-rules';
import { Company } from '../models/company';
import { CompanyForm } from './company-form';

// Kader Companies: bovenaan een nieuwe company toevoegen, daaronder de lijst die binnen het kader schuift.
// Verwijderen staat altijd aan: heeft de company nog gebruikers of serverruimtes, dan weigert de API (409)
// en staat haar melding in de kop van het kader, op de plaats van het aantal.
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
          <span class="count">{{ lookups.companies().length }} {{ lookups.companies().length === 1 ? 'company' : 'companies' }}</span>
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
            <span class="buttons">
              <button type="button" class="btn btn-outline" (click)="remove(company)"
                      [disabled]="removing()" [title]="removing() ? 'Bezig met verwijderen' : ''">
                <fa-icon [icon]="faTrash" /> Verwijderen
              </button>
            </span>
          </li>
        }
      </ul>
    </section>
  `,
  styles: [`
    /* Het kader vult zijn plaats in het raster: de kop en het formulier blijven staan, de lijst schuift binnen het kader */
    .card { display: flex; flex-direction: column; gap: var(--space-4); height: 100%; padding: var(--space-4) var(--space-5); overflow: hidden; }
    .card > * { flex: none; display: block; }
    .card > .panel-head { display: flex; }
    /* Het aantal en de melding staan op dezelfde plaats en zijn even hoog: de kop verandert nooit van maat */
    .panel-head .count { display: flex; align-items: center; height: 1.25rem; }
    .panel-head .form-error { gap: var(--space-1); margin-bottom: 0; font-size: 0.75rem; line-height: 1; }
    .card > .items {
      --item-height: var(--row-height);
      flex: 1 1 auto; min-height: 0; overflow-y: auto; scrollbar-width: thin; scrollbar-color: var(--color-line) transparent;
      list-style: none; margin: 0; padding: 0; border-top: 1px solid var(--color-line);
    }
    /* Elke rij is even hoog: links de naam met een kleinere regel eronder, rechts de knoppen */
    .item {
      display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; column-gap: var(--space-2); row-gap: var(--space-1);
      height: var(--item-height); padding-left: var(--space-2); border-left: 3px solid transparent; border-bottom: 1px solid var(--color-line);
    }
    .name, .where { display: block; line-height: 1.3; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .name { font-weight: 600; }
    .where { font-size: var(--text-sm); }
    .buttons { display: flex; gap: var(--space-2); }
    /* Tablet: de pagina is hier langer dan het scherm, de lijst toont hoogstens 4 rijen en schuift dan */
    @media (min-width: 768px) and (max-width: 1199.98px) {
      .card > .items { max-height: calc(4 * var(--item-height)); }
    }
    /* Smal kader (tablet en gsm): het aantal onder de titel, de knoppen onder de naam, alles in het midden */
    @media (max-width: 1199.98px) {
      .card { padding: var(--space-4); }
      .panel-head { flex-direction: column; align-items: center; gap: var(--space-2); }
      .panel-head .count { margin-left: 0; }
      .card > .items { --item-height: 6.5rem; }
      .item { grid-template-columns: minmax(0, 1fr); align-content: center; padding-right: calc(var(--space-2) + 3px); }
      .buttons { justify-content: center; }
    }
  `]
})
export class CompanyPanel {
  store = inject(InfrastructureStore);
  lookups = inject(Lookups);

  faCircleExclamation = faCircleExclamation;
  faTrash = faTrash;

  removing = signal(false);

  // De melding past op 1 regel: enkel de eerste zin, de volledige tekst staat in de title
  short = firstSentence;

  // Hoeveel serverruimtes deze company huurt, geteld in alle datacenters
  roomCount(company: Company) {
    const rooms = this.store.datacenters().flatMap(datacenter => datacenter.halls).flatMap(hall => hall.rooms);
    return rooms.filter(room => room.companyId === company.id).length;
  }

  async remove(company: Company) {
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
