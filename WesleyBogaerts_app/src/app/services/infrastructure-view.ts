import { Service, computed, inject, signal } from '@angular/core';
import { InfrastructureStore } from './infrastructure-store';
import { Lookups } from './lookups';
import { InfrastructureRow, InfrastructureTab, InfrastructureTabInfo } from '../models/infrastructure-row';

// Wat de pagina Infrastructuur nu toont: de gekozen lijst (tegel), de filters, de rijen van de tabel met de
// paginering (zoals client-filter.ts) en de melding van de laatste verwijdering die geweigerd werd.
@Service()
export class InfrastructureView {
  private store = inject(InfrastructureStore);
  private lookups = inject(Lookups);

  // De 4 lijsten in de volgorde van de tegels, met hun vaste teksten en kolommen
  tabs: InfrastructureTabInfo[] = [
    { key: 'datacenters', title: 'Datacenters', one: 'datacenter', many: 'datacenters', add: 'Nieuw datacenter',
      columns: ['Datacenter', 'Stad', 'Zalen', 'Serverruimtes'] },
    { key: 'halls', title: 'Zalen', one: 'zaal', many: 'zalen', add: 'Nieuwe zaal',
      columns: ['Zaal', 'Datacenter', 'Stad', 'Serverruimtes'] },
    { key: 'rooms', title: 'Serverruimtes', one: 'serverruimte', many: 'serverruimtes', add: 'Nieuwe serverruimte',
      columns: ['Serverruimte', 'Zaal', 'Datacenter', 'Company'] },
    { key: 'companies', title: 'Companies', one: 'company', many: 'companies', add: 'Nieuwe company',
      columns: ['Company', 'Serverruimtes'] },
  ];

  tab = signal<InfrastructureTab>('datacenters');   // de gekozen tegel
  search = signal('');
  datacenterId = signal('');                        // het filter Datacenter ('' = alle datacenters)
  message = signal('');                             // de melding van de API bij een geweigerde verwijdering
  confirmingId = signal<number | null>(null);       // de rij waarvoor nu de vraag "Ja, verwijderen" staat
  page = signal(1);
  fitSize = signal(10);                             // zoveel rijen passen er op het scherm; de pagina rekent dit uit
  chosenSize = signal(0);                           // de keuze bij Per pagina; 0 betekent automatisch
  // Het aantal rijen per pagina: de keuze van de gebruiker, of anders zoveel als er op het scherm passen
  pageSize = computed(() => this.chosenSize() === 0 ? this.fitSize() : this.chosenSize());

  // De vaste teksten van de gekozen lijst
  current = computed(() => this.tabs.find(item => item.key === this.tab()) ?? this.tabs[0]);

  // Enkel zalen en serverruimtes hebben het filter Datacenter
  hasDatacenterFilter = computed(() => this.tab() === 'halls' || this.tab() === 'rooms');

  // true: er staat een zoekterm of een datacenter in het filter
  filterActive = computed(() => this.search() !== '' || this.datacenterId() !== '');

  // Alle rijen van de gekozen lijst. Elke rij zegt zelf waar ze bij hoort (zaal, datacenter, stad, company).
  rows = computed<InfrastructureRow[]>(() => {
    const datacenters = this.store.datacenters();
    const tab = this.tab();
    if (tab === 'datacenters') {
      return datacenters.map(item => ({
        id: item.id, datacenterId: item.id, hall: null,
        cells: [item.name, item.city, String(item.halls.length), String(item.halls.reduce((total, hall) => total + hall.rooms.length, 0))]
      }));
    }
    if (tab === 'halls') {
      return datacenters.flatMap(item => item.halls.map(hall => ({
        id: hall.id, datacenterId: item.id, hall: hall, cells: [hall.name, item.name, item.city, String(hall.rooms.length)]
      })));
    }
    if (tab === 'rooms') {
      return datacenters.flatMap(item => item.halls.flatMap(hall => hall.rooms.map(room => ({
        id: room.id, datacenterId: item.id, hall: hall, cells: [room.name, hall.name, item.name, room.companyName]
      }))));
    }
    const rooms = datacenters.flatMap(item => item.halls).flatMap(hall => hall.rooms);
    return this.lookups.companies().map(company => ({
      id: company.id, datacenterId: null, hall: null,
      cells: [company.name, String(rooms.filter(room => room.companyId === company.id).length)]
    }));
  });

  // De rijen na het filteren: het gekozen datacenter en de zoekterm (in alle tekst van de rij)
  filtered = computed(() => {
    const term = this.search().trim().toLowerCase();
    const datacenterId = this.hasDatacenterFilter() ? this.datacenterId() : '';
    return this.rows().filter(row =>
      (datacenterId === '' || String(row.datacenterId) === datacenterId) &&
      (term === '' || row.cells.join(' ').toLowerCase().includes(term)));
  });

  // Het aantal pagina's, minstens 1. Wordt de lijst korter (verwijderen, polling), dan tonen we de laatste pagina die nog bestaat.
  pageCount = computed(() => Math.max(1, Math.ceil(this.filtered().length / this.pageSize())));
  currentPage = computed(() => Math.min(this.page(), this.pageCount()));
  pages = computed(() => Array.from({ length: this.pageCount() }, (_, index) => index + 1));

  // Het nummer van de eerste en de laatste rij op deze pagina; 0 als de lijst leeg is
  from = computed(() => this.filtered().length === 0 ? 0 : (this.currentPage() - 1) * this.pageSize() + 1);
  to = computed(() => Math.min(this.currentPage() * this.pageSize(), this.filtered().length));

  // De rijen van de pagina die je ziet
  visible = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize();
    return this.filtered().slice(start, start + this.pageSize());
  });

  // Het aantal rijen na het filteren, bv. "11 datacenters" of "1 zaal"
  countText = computed(() => {
    const count = this.filtered().length;
    return count + ' ' + (count === 1 ? this.current().one : this.current().many);
  });

  // Een andere tegel kiezen: de filters, de melding en de vraag om te verwijderen gaan weg
  choose(tab: InfrastructureTab) {
    this.tab.set(tab);
    this.clearFilters();
    this.message.set('');
    this.confirmingId.set(null);
  }

  // De knop Filters wissen; de lijst is dan anders, dus terug naar pagina 1
  clearFilters() {
    this.search.set('');
    this.datacenterId.set('');
    this.page.set(1);
  }

  // Een nieuwe zoektekst of een ander datacenter in het filter: terug naar pagina 1
  setSearch(text: string) {
    this.search.set(text);
    this.page.set(1);
  }

  setDatacenter(datacenterId: string) {
    this.datacenterId.set(datacenterId);
    this.page.set(1);
  }

  // Een ander aantal rijen per pagina kiezen brengt je terug naar pagina 1
  setPageSize(value: string) {
    this.chosenSize.set(Number(value));
    this.page.set(1);
  }

  // De rij verwijderen op de server. Gooit de fout van de API (bv. 409) door naar het component.
  async remove(row: InfrastructureRow) {
    const tab = this.tab();
    if (tab === 'datacenters') {
      await this.store.removeDatacenter(row.id);
    } else if (tab === 'companies') {
      await this.store.removeCompany(row.id);
    } else if (row.hall !== null && tab === 'halls') {
      await this.store.removeHall(row.hall);
    } else if (row.hall !== null) {
      await this.store.removeRoom(row.hall, row.id);
    }
  }
}
