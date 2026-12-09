import { Service, computed, inject, signal } from '@angular/core';
import { InfrastructureStore } from './infrastructure-store';
import { Lookups } from './lookups';
import { buildRows, infrastructureTabs } from './infrastructure-rows';
import { InfrastructureRow, InfrastructureTab } from '../models/infrastructure-row';

// Wat de pagina Infrastructuur nu toont: de gekozen lijst (tabblad), de filters, de rijen van de tabel met de
// paginering (zoals client-filter.ts) en de melding van de laatste verwijdering die geweigerd werd.
@Service()
export class InfrastructureView {
  private store = inject(InfrastructureStore);
  private lookups = inject(Lookups);

  tabs = infrastructureTabs;                        // de 4 lijsten in de volgorde van de tabbladen
  tab = signal<InfrastructureTab>('datacenters');   // het gekozen tabblad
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

  // Alle rijen van de gekozen lijst
  rows = computed(() => buildRows(this.tab(), this.store.datacenters(), this.lookups.companies()));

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

  // Een ander tabblad kiezen: de filters, de melding en de vraag om te verwijderen gaan weg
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

  // Een nieuwe zoektekst: terug naar pagina 1
  setSearch(text: string) {
    this.search.set(text);
    this.page.set(1);
  }

  // Een ander datacenter in het filter: terug naar pagina 1
  setDatacenter(datacenterId: string) {
    this.datacenterId.set(datacenterId);
    this.page.set(1);
  }

  // Een ander aantal rijen per pagina kiezen brengt je terug naar pagina 1
  setPageSize(value: string) {
    this.chosenSize.set(Number(value));
    this.page.set(1);
  }

  // Zoveel rijen passen er op het scherm (gemeten door de pagina)
  setFitSize(rows: number) {
    this.fitSize.set(rows);
  }

  // Naar een andere pagina van de lijst bladeren
  goTo(page: number) {
    this.page.set(page);
  }

  // De vraag "Ja, verwijderen" bij deze rij tonen; een oude melding gaat weg
  askConfirm(row: InfrastructureRow) {
    this.message.set('');
    this.confirmingId.set(row.id);
  }

  // De vraag weer weghalen (Annuleren, na het verwijderen of als het venster opent)
  cancelConfirm() {
    this.confirmingId.set(null);
  }

  // De melding van een geweigerde verwijdering tonen in de kop van het kader
  showMessage(text: string) {
    this.message.set(text);
  }

  // De melding weghalen bij de volgende actie
  clearMessage() {
    this.message.set('');
  }

  // De rij verwijderen op de server. Gooit de fout van de API (bv. 409 bij een company) door naar het component.
  async remove(row: InfrastructureRow) {
    const tab = this.tab();
    if (tab === 'datacenters') {
      await this.store.removeDatacenter(row.id);
    } else if (tab === 'halls') {
      await this.store.removeHall(row.id);
    } else if (tab === 'rooms') {
      await this.store.removeRoom(row.id);
    } else {
      await this.store.removeCompany(row.id);
    }
  }
}
