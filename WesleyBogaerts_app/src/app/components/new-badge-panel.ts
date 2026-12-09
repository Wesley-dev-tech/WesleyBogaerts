import { Component, OnInit, inject } from '@angular/core';
import { FormField } from '@angular/forms/signals';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { DatePicker } from './date-picker';
import { faCircleExclamation } from '@fortawesome/free-solid-svg-icons';
import { Auth } from '../services/auth';
import { Lookups } from '../services/lookups';
import { NewBadgeownerDraft } from '../services/new-badgeowner-draft';

// Venster Nieuwe badgeowner, deel Badge: 5 velden in 3 kolommen; een client heeft er 4 naast elkaar (geen company)
@Component({
  selector: 'app-new-badge-panel',
  imports: [FormField, FaIconComponent, DatePicker],
  template: `
    <section class="dialog-section">
      <h3>Badge</h3>
      <div class="fields" [class.four]="auth.hasRole('client')">

      <!-- Een client maakt enkel badgeowners voor zijn eigen company: hij krijgt geen veld Company -->
      @if (!auth.hasRole('client')) {
        <div class="field wide">
          <label class="form-label" for="companyId">Company</label>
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
        </div>
      }

      <div class="field" [class.end]="!auth.hasRole('client')">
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

      <!-- Een langdurige badge heeft geen einddatum: dan staat er een kader met tekst waarin je niet kan klikken -->
      <div class="field end">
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
      </div>
    </section>
  `,
  styles: [`
    /* De velden naast elkaar. Onder elk veld is er een vaste ruimte voor de fout: het venster wordt nooit groter. */
    .fields { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0 var(--space-4); }
    .field { position: relative; padding-bottom: var(--space-5); }
    .field .form-select { width: 100%; }
    .field-error {
      position: absolute; left: 0; bottom: 0; height: var(--space-5); margin: 0;
      font-size: 0.75rem; line-height: 1; white-space: nowrap;
    }
    /* In de laatste kolom staat de fout rechts uitgelijnd, zo steekt ze nooit buiten het venster */
    .end .field-error { left: auto; right: 0; }
    /* Een client heeft 4 velden naast elkaar; de kolommen met de langste fouten zijn het breedst */
    .fields.four { grid-template-columns: minmax(0, 1.25fr) minmax(0, 0.85fr) minmax(0, 1fr) minmax(0, 1.25fr); }
    .wide { grid-column: span 2; }
    /* Tablet: 2 kolommen, zodat elke fout onder haar eigen veld past */
    @media (min-width: 768px) and (max-width: 1023.98px) {
      .fields.four { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    }
    /* Gsm: de velden onder elkaar */
    @media (max-width: 767.98px) {
      .fields, .fields.four { grid-template-columns: minmax(0, 1fr); }
      .wide { grid-column: auto; }
      .end .field-error { left: 0; right: auto; }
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
