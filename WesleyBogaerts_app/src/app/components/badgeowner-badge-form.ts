import { Component, inject } from '@angular/core';
import { FormField } from '@angular/forms/signals';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faCircleExclamation } from '@fortawesome/free-solid-svg-icons';
import { DatePicker } from './date-picker';
import { Auth } from '../services/auth';
import { BadgeownerStore } from '../services/badgeowner-store';
import { BadgeownerEdit } from '../services/badgeowner-edit';
import { formatDate, typeName } from '../services/badge-format';

// Venster Bekijken, deel Badge: badgenummer, soort en geldigheid.
// NOC en superadmin krijgen invoervelden (het formulier staat in BadgeownerEdit), security en client lezen enkel.
@Component({
  selector: 'app-badgeowner-badge-form',
  imports: [FormField, FaIconComponent, DatePicker],
  template: `
    <section class="dialog-section">
      <h3>Badge</h3>
      @if (canManage()) {
        <div class="fields">
          <div class="field">
            <label class="form-label" for="badgeNumber">Badgenummer</label>
            <input id="badgeNumber" class="form-control" inputmode="numeric" autocomplete="off" [formField]="editForm.badgeNumber" />
            @if (editForm.badgeNumber().touched() && editForm.badgeNumber().invalid()) {
              @for (error of editForm.badgeNumber().errors(); track error.kind) {
                <p class="field-error"><fa-icon [icon]="faCircleExclamation" /> {{ error.message }}</p>
              }
            } @else if (editForm.badgeNumber().touched() && edit.numberError()) {
              <p class="field-error"><fa-icon [icon]="faCircleExclamation" /> {{ edit.numberError() }}</p>
            }
          </div>
          <div class="field">
            <label class="form-label" for="type">Soort</label>
            <select id="type" class="form-select" [formField]="editForm.type">
              <option value="permanent">Langdurig</option>
              <option value="temporary">Tijdelijk</option>
            </select>
          </div>
          <div class="field">
            <label class="form-label" for="validFrom">Geldig van</label>
            <app-date-picker><input id="validFrom" class="form-control" type="date" [formField]="editForm.validFrom" /></app-date-picker>
            @if (editForm.validFrom().touched() && editForm.validFrom().invalid()) {
              @for (error of editForm.validFrom().errors(); track error.kind) {
                <p class="field-error"><fa-icon [icon]="faCircleExclamation" /> {{ error.message }}</p>
              }
            }
          </div>
          <!-- Een langdurige badge heeft geen einddatum: dan staat er een kader met tekst waarin je niet kan klikken -->
          <div class="field end">
            <label class="form-label" for="validUntil">Geldig tot</label>
            @if (edit.model().type === 'temporary') {
              <app-date-picker><input id="validUntil" class="form-control" type="date" [formField]="editForm.validUntil" /></app-date-picker>
              @if (editForm.validUntil().touched() && edit.untilError()) {
                <p class="field-error"><fa-icon [icon]="faCircleExclamation" /> {{ edit.untilError() }}</p>
              }
            } @else {
              <div class="form-control info-field plain">Geen einddatum</div>
            }
          </div>
        </div>
      } @else if (store.detail(); as detail) {
        <div class="fields">
          <div class="field"><span class="form-label">Badgenummer</span><div class="form-control info-field">{{ detail.badgeNumber }}</div></div>
          <div class="field"><span class="form-label">Soort</span><div class="form-control info-field">{{ typeName(detail.type) }}</div></div>
          <div class="field"><span class="form-label">Geldig van</span><div class="form-control info-field">{{ formatDate(detail.validFrom) }}</div></div>
          <div class="field"><span class="form-label">Geldig tot</span><div class="form-control info-field">{{ formatDate(detail.validUntil) }}</div></div>
        </div>
      }
    </section>
  `,
  styles: [`
    /* De velden naast elkaar; de kolommen met de langste fouten (badgenummer, geldig tot) zijn het breedst.
       Onder elk veld is er een vaste ruimte voor de fout: het venster wordt nooit groter. */
    .fields { display: grid; grid-template-columns: minmax(0, 1.25fr) minmax(0, 0.85fr) minmax(0, 1fr) minmax(0, 1.25fr); gap: 0 var(--space-4); }
    .field { position: relative; padding-bottom: var(--space-5); }
    .field .form-select { width: 100%; }
    .field-error {
      position: absolute; left: 0; bottom: 0; height: var(--space-5); margin: 0;
      font-size: 0.75rem; line-height: 1; white-space: nowrap;
    }
    /* In de laatste kolom staat de fout rechts uitgelijnd, zo steekt ze nooit buiten het venster */
    .end .field-error { left: auto; right: 0; }
    .form-label { display: block; }
    /* Tablet: 2 kolommen, zodat elke fout onder haar eigen veld past */
    @media (min-width: 768px) and (max-width: 1023.98px) {
      .fields { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    }
    /* Gsm: de velden onder elkaar */
    @media (max-width: 767.98px) {
      .fields { grid-template-columns: minmax(0, 1fr); }
      .end .field-error { left: 0; right: auto; }
    }
  `]
})
export class BadgeownerBadgeForm {
  store = inject(BadgeownerStore);
  edit = inject(BadgeownerEdit);
  editForm = this.edit.editForm;

  faCircleExclamation = faCircleExclamation;
  // De gedeelde functies uit badge-format.ts, zodat de template ze kan gebruiken
  formatDate = formatDate;
  typeName = typeName;

  // Enkel NOC en superadmin mogen wijzigen
  canManage = inject(Auth).canManageBadgeowners;
}
