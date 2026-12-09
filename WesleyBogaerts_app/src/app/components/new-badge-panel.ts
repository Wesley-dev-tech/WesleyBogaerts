import { Component, OnInit, inject } from '@angular/core';
import { FormField } from '@angular/forms/signals';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { DatePicker } from './date-picker';
import { faCircleExclamation } from '@fortawesome/free-solid-svg-icons';
import { Auth } from '../services/auth';
import { Lookups } from '../services/lookups';
import { NewBadgeownerDraft } from '../services/new-badgeowner-draft';

// Nieuwe badgeowner, kader Badge: 5 velden in 3 kolommen, net als het kader Persoon ernaast
@Component({
  selector: 'app-new-badge-panel',
  imports: [FormField, FaIconComponent, DatePicker],
  template: `
    <section class="panel stack">
      <div class="panel-head"><h2>Badge</h2></div>

      <div class="field wide">
        <label class="form-label" for="companyId">Company</label>
        @if (auth.hasRole('client')) {
          <div class="form-control info-field">{{ auth.user()?.companyName }}</div>
        } @else {
          <select id="companyId" class="form-select" [formField]="badgeownerForm.companyId" (change)="changeCompany()">
            <option value="">Kies een company</option>
            @for (company of lookups.companies(); track company.id) {
              <option [value]="company.id">{{ company.name }}</option>
            }
          </select>
          @if (badgeownerForm.companyId().touched() && badgeownerForm.companyId().invalid()) {
            @for (error of badgeownerForm.companyId().errors(); track error.kind) {
              <p class="field-error"><fa-icon [icon]="faCircleExclamation" /> {{ error.message }}</p>
            }
          }
        }
      </div>

      <div class="field">
        <label class="form-label" for="badgeNumber">Badgenummer</label>
        <input id="badgeNumber" class="form-control" inputmode="numeric" autocomplete="off" [formField]="badgeownerForm.badgeNumber" />
        @if (badgeownerForm.badgeNumber().touched() && badgeownerForm.badgeNumber().invalid()) {
          @for (error of badgeownerForm.badgeNumber().errors(); track error.kind) {
            <p class="field-error"><fa-icon [icon]="faCircleExclamation" /> {{ error.message }}</p>
          }
        } @else if (badgeownerForm.badgeNumber().touched() && draft.numberError()) {
          <p class="field-error"><fa-icon [icon]="faCircleExclamation" /> {{ draft.numberError() }}</p>
        }
      </div>

      <div class="field">
        <label class="form-label" for="type">Soort</label>
        <select id="type" class="form-select" [formField]="badgeownerForm.type">
          <option value="permanent">Langdurig</option>
          <option value="temporary">Tijdelijk</option>
        </select>
      </div>

      <div class="field">
        <label class="form-label" for="validFrom">Geldig van</label>
        <app-date-picker><input id="validFrom" class="form-control" type="date" [formField]="badgeownerForm.validFrom" /></app-date-picker>
        @if (badgeownerForm.validFrom().touched() && badgeownerForm.validFrom().invalid()) {
          @for (error of badgeownerForm.validFrom().errors(); track error.kind) {
            <p class="field-error"><fa-icon [icon]="faCircleExclamation" /> {{ error.message }}</p>
          }
        }
      </div>

      <!-- Een langdurige badge heeft geen einddatum: dan staat er een kader met tekst, zonder vlak, waarin je niet kan klikken -->
      <div class="field">
        <label class="form-label" for="validUntil">Geldig tot</label>
        @if (draft.model().type === 'temporary') {
          <app-date-picker><input id="validUntil" class="form-control" type="date" [formField]="badgeownerForm.validUntil" /></app-date-picker>
          @if (badgeownerForm.validUntil().touched() && draft.untilError()) {
            <p class="field-error"><fa-icon [icon]="faCircleExclamation" /> {{ draft.untilError() }}</p>
          }
        } @else {
          <div class="form-control info-field plain">Geen einddatum</div>
        }
      </div>
    </section>
  `,
  styles: [`
    /* De velden in 3 kolommen zodat het kader laag blijft, op de gsm onder elkaar.
       Dezelfde binnenmarge als het kader van een tabel, zodat alle koppen op dezelfde lijn beginnen. */
    .stack { grid-template-columns: repeat(3, minmax(0, 1fr)); padding-top: var(--space-4); padding-inline: var(--space-5); }
    .panel-head { grid-column: 1 / -1; }
    .field .form-select { width: 100%; }
    .wide { grid-column: span 2; }
    @media (max-width: 767.98px) {
      .stack { grid-template-columns: minmax(0, 1fr); padding-inline: var(--space-4); }
      .wide { grid-column: auto; }
    }
  `]
})
export class NewBadgePanel implements OnInit {
  auth = inject(Auth);
  draft = inject(NewBadgeownerDraft);
  lookups = inject(Lookups);

  badgeownerForm = this.draft.badgeownerForm;

  faCircleExclamation = faCircleExclamation;

  // Superadmin en NOC kiezen een company uit de lijst, een client heeft enkel zijn eigen company
  async ngOnInit() {
    if (this.auth.hasRole('client')) {
      return;
    }
    try {
      await this.lookups.loadCompanies();
    } catch (error) {
      this.draft.errorMessage.set((error as Error).message);
    }
  }

  // Een andere company: de ruimtes van die company laden (de vorige keuze wordt leeggemaakt)
  async changeCompany() {
    try {
      await this.draft.loadRooms();
      this.draft.errorMessage.set('');
    } catch (error) {
      this.draft.errorMessage.set((error as Error).message);
    }
  }
}
