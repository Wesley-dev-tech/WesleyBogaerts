import { Component, OnInit, inject } from '@angular/core';
import { FormField } from '@angular/forms/signals';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faCircleExclamation } from '@fortawesome/free-solid-svg-icons';
import { Auth } from '../services/auth';
import { Lookups } from '../services/lookups';
import { NewBadgeownerDraft } from '../services/new-badgeowner-draft';

// Nieuwe badgeowner, kader Badge: 5 velden, net als het kader Persoon ernaast
@Component({
  selector: 'app-new-badge-panel',
  imports: [FormField, FaIconComponent],
  template: `
    <section class="panel stack">
      <h2 class="panel-title"><span class="line-icon line-icon-badge" aria-hidden="true"></span> Badge</h2>

      <div class="field">
        <label class="form-label" for="companyId">Company</label>
        @if (auth.hasRole('client')) {
          <input id="companyId" class="form-control" readonly [value]="auth.user()?.companyName ?? ''" />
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
        <input id="validFrom" class="form-control" type="date" [formField]="badgeownerForm.validFrom" />
        @if (badgeownerForm.validFrom().touched() && badgeownerForm.validFrom().invalid()) {
          @for (error of badgeownerForm.validFrom().errors(); track error.kind) {
            <p class="field-error"><fa-icon [icon]="faCircleExclamation" /> {{ error.message }}</p>
          }
        }
      </div>

      <!-- Een langdurige badge heeft geen einddatum: dan staat er een veld dat je enkel kan lezen -->
      <div class="field">
        <label class="form-label" for="validUntil">Geldig tot</label>
        @if (draft.model().type === 'temporary') {
          <input id="validUntil" class="form-control" type="date" [formField]="badgeownerForm.validUntil" />
          @if (badgeownerForm.validUntil().touched() && draft.untilError()) {
            <p class="field-error"><fa-icon [icon]="faCircleExclamation" /> {{ draft.untilError() }}</p>
          }
        } @else {
          <input id="validUntil" class="form-control" readonly value="Geen einddatum" />
        }
      </div>
    </section>
  `
})
export class NewBadgePanel implements OnInit {
  auth = inject(Auth);
  draft = inject(NewBadgeownerDraft);

  badgeownerForm = this.draft.badgeownerForm;

  faCircleExclamation = faCircleExclamation;

  lookups = inject(Lookups);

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
