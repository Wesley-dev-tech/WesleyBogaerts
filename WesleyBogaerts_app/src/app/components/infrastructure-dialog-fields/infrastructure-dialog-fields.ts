import { Component, computed, inject } from '@angular/core';
import { FormField } from '@angular/forms/signals';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faCircleExclamation } from '@fortawesome/free-solid-svg-icons';
import { InfrastructureStore } from '../../services/infrastructure-store';
import { InfrastructureDraft } from '../../services/infrastructure-draft';
import { Lookups } from '../../services/lookups';

// De velden van het venster om iets toe te voegen. Welke velden je ziet, hangt af van wat je toevoegt:
// datacenter (naam, stad), zaal (datacenter, naam), serverruimte (datacenter, zaal, naam, company) of company (naam).
// Het label staat boven het veld; een fout staat in de vaste ruimte onder het veld, het venster verandert niet van maat.
@Component({
  selector: 'app-infrastructure-dialog-fields',
  imports: [FormField, FaIconComponent],
  template: `
    <section class="dialog-section stack fields" [class.single]="draft.kind() === 'companies'">
      @if (!draft.draftForm.datacenterId().hidden()) {
        <div class="field">
          <label class="form-label" for="new-datacenter">Datacenter</label>
          <select id="new-datacenter" class="form-select" [formField]="draft.draftForm.datacenterId" (change)="draft.clearHall()">
            <option value="">Kies een datacenter</option>
            @for (item of store.datacenters(); track item.id) {
              <option [value]="item.id">{{ item.name }}</option>
            }
          </select>
          @if (draft.draftForm.datacenterId().touched() && draft.draftForm.datacenterId().invalid()) {
            @for (error of draft.draftForm.datacenterId().errors(); track error.kind) {
              <p class="field-error"><fa-icon [icon]="faCircleExclamation" /> {{ error.message }}</p>
            }
          }
        </div>
      }
      @if (!draft.draftForm.hallId().hidden()) {
        <div class="field">
          <label class="form-label" for="new-hall">Zaal</label>
          <select id="new-hall" class="form-select" [formField]="draft.draftForm.hallId"
                  [title]="draft.model().datacenterId === '' ? 'Kies eerst een datacenter' : ''">
            <option value="">Kies een zaal</option>
            @for (item of halls(); track item.id) {
              <option [value]="item.id">{{ item.name }}</option>
            }
          </select>
          @if (draft.draftForm.hallId().touched() && draft.draftForm.hallId().invalid()) {
            @for (error of draft.draftForm.hallId().errors(); track error.kind) {
              <p class="field-error"><fa-icon [icon]="faCircleExclamation" /> {{ error.message }}</p>
            }
          }
        </div>
      }
      <div class="field">
        <label class="form-label" for="new-name">Naam</label>
        <input id="new-name" class="form-control" autocomplete="off" [formField]="draft.draftForm.name" />
        @if (draft.draftForm.name().touched() && draft.draftForm.name().invalid()) {
          @for (error of draft.draftForm.name().errors(); track error.kind) {
            <p class="field-error"><fa-icon [icon]="faCircleExclamation" /> {{ error.message }}</p>
          }
        }
      </div>
      @if (!draft.draftForm.city().hidden()) {
        <div class="field">
          <label class="form-label" for="new-city">Stad</label>
          <input id="new-city" class="form-control" autocomplete="off" [formField]="draft.draftForm.city" />
          @if (draft.draftForm.city().touched() && draft.draftForm.city().invalid()) {
            @for (error of draft.draftForm.city().errors(); track error.kind) {
              <p class="field-error"><fa-icon [icon]="faCircleExclamation" /> {{ error.message }}</p>
            }
          }
        </div>
      }
      @if (!draft.draftForm.companyId().hidden()) {
        <div class="field">
          <label class="form-label" for="new-company">Company</label>
          <select id="new-company" class="form-select" [formField]="draft.draftForm.companyId">
            <option value="">Kies een company</option>
            @for (item of lookups.companies(); track item.id) {
              <option [value]="item.id">{{ item.name }}</option>
            }
          </select>
          @if (draft.draftForm.companyId().touched() && draft.draftForm.companyId().invalid()) {
            @for (error of draft.draftForm.companyId().errors(); track error.kind) {
              <p class="field-error"><fa-icon [icon]="faCircleExclamation" /> {{ error.message }}</p>
            }
          }
        </div>
      }
    </section>
  `,
  styles: [`
    /* De velden in 2 kolommen, even breed. Onder elk veld blijft de vaste ruimte voor zijn fout (de rij-afstand van .stack). */
    .fields { height: auto; grid-template-columns: repeat(2, minmax(0, 1fr)); }
    /* Een company heeft enkel een naam: 1 kolom */
    .fields.single { grid-template-columns: minmax(0, 1fr); }
    .fields .form-control, .fields .form-select { width: 100%; }
    /* Gsm: de velden onder elkaar */
    @media (max-width: 767.98px) {
      .fields { grid-template-columns: minmax(0, 1fr); }
    }
  `]
})
export class InfrastructureDialogFields {
  store = inject(InfrastructureStore);
  draft = inject(InfrastructureDraft);
  lookups = inject(Lookups);

  faCircleExclamation = faCircleExclamation;

  // De zalen van het datacenter dat in het venster gekozen is
  halls = computed(() => {
    const datacenter = this.store.datacenters().find(item => String(item.id) === this.draft.model().datacenterId);
    return datacenter?.halls ?? [];
  });
}
