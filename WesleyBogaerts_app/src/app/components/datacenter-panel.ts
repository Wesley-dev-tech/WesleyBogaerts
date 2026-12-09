import { Component, inject, signal } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faFolderOpen, faTrash } from '@fortawesome/free-solid-svg-icons';
import { InfrastructureStore } from '../services/infrastructure-store';
import { Datacenter } from '../models/datacenter';
import { DatacenterForm } from './datacenter-form';

// Kader Datacenters: bovenaan een nieuw datacenter toevoegen, daaronder de lijst die binnen het kader schuift.
// Openen toont de zalen van dat datacenter in het kader ernaast. Een datacenter met zalen kan je niet verwijderen.
@Component({
  selector: 'app-datacenter-panel',
  imports: [FaIconComponent, DatacenterForm],
  template: `
    <section class="panel column">
      <h2 class="panel-title"><span class="line-icon line-icon-datacenter" aria-hidden="true"></span> Datacenters</h2>
      <app-datacenter-form />

      <ul class="items">
        @for (datacenter of store.datacenters(); track datacenter.id) {
          <li class="item" [class.open]="datacenter.id === store.datacenter()?.id">
            <span class="text">
              <span class="name">{{ datacenter.name }}</span>
              <span class="where">{{ datacenter.city }}</span>
            </span>
            <span class="buttons">
              <button type="button" class="btn btn-outline" (click)="open(datacenter)"
                      [disabled]="datacenter.id === store.datacenter()?.id"
                      [title]="datacenter.id === store.datacenter()?.id ? 'Dit datacenter staat al open' : ''">
                <fa-icon [icon]="faFolderOpen" /> Openen
              </button>
              <button type="button" class="btn btn-outline" (click)="remove(datacenter)"
                      [disabled]="datacenter.halls.length > 0 || removing()" [title]="removeTitle(datacenter)">
                <fa-icon [icon]="faTrash" /> Verwijderen
              </button>
            </span>
          </li>
        }
      </ul>
    </section>
  `,
  styles: [`
    /* Het kader vult de hoogte: titel en formulier blijven staan, enkel de lijst schuift binnen het kader */
    .column { display: flex; flex-direction: column; height: 100%; }
    .column > * { flex: none; }
    app-datacenter-form { display: block; }
    .column > .items {
      flex: 1; min-height: 0; overflow-y: auto; scrollbar-width: thin; scrollbar-color: var(--color-line) transparent;
      list-style: none; margin: 0; padding: 0; border-top: 1px solid var(--color-line);
    }
    .item {
      display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: var(--space-2) var(--space-3);
      padding: var(--space-2) 0 var(--space-2) var(--space-3); border-left: 3px solid transparent;
    }
    .item + .item { border-top: 1px solid var(--color-line); }
    .item.open { border-left-color: var(--color-accent); }
    .name, .where { display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .name { font-weight: 700; }
    .buttons { display: flex; gap: var(--space-3); }
    /* Smalle kaders (kleine laptop en gsm): de knoppen onder de tekst */
    @media (min-width: 1024px) and (max-width: 1279.98px), (max-width: 767.98px) {
      .item { grid-template-columns: minmax(0, 1fr); }
    }
    /* Gsm: de knoppen in het midden */
    @media (max-width: 767.98px) {
      .buttons { justify-content: center; }
    }
  `]
})
export class DatacenterPanel {
  store = inject(InfrastructureStore);

  faFolderOpen = faFolderOpen;
  faTrash = faTrash;

  removing = signal(false);

  // Waarom verwijderen niet kan
  removeTitle(datacenter: Datacenter) {
    if (datacenter.halls.length > 0) {
      return 'Dit datacenter heeft nog zalen. Verwijder eerst de zalen.';
    }
    return this.removing() ? 'Bezig met verwijderen' : '';
  }

  // De zalen van dit datacenter tonen, met de eerste zaal open
  open(datacenter: Datacenter) {
    this.store.selectedDatacenterId.set(datacenter.id);
    this.store.selectedHallId.set(null);
  }

  async remove(datacenter: Datacenter) {
    this.removing.set(true);
    this.store.actionError.set('');

    try {
      await this.store.removeDatacenter(datacenter.id);
    } catch (error) {
      this.store.actionError.set((error as Error).message);
    }

    this.removing.set(false);
  }
}
