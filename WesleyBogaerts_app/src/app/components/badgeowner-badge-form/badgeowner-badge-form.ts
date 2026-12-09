import { Component, inject } from '@angular/core';
import { FormField } from '@angular/forms/signals';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faCircleExclamation } from '@fortawesome/free-solid-svg-icons';
import { DatePicker } from '../date-picker/date-picker';
import { Auth } from '../../services/auth';
import { BadgeownerStore } from '../../services/badgeowner-store';
import { BadgeownerEdit } from '../../services/badgeowner-edit';
import { formatDate, typeName } from '../../services/badge-format';

// Venster Bekijken, deel Badge: badgenummer, soort en geldigheid.
// NOC en superadmin krijgen invoervelden (het formulier staat in BadgeownerEdit), security en client lezen enkel.
@Component({
  selector: 'app-badgeowner-badge-form',
  imports: [FormField, FaIconComponent, DatePicker],
  template: `
    <section class="dialog-section">
      <h3>Badge</h3>
      @if (auth.canManageBadgeowners()) {
        <div class="fields">
          <div class="field">
            <label class="form-label" for="badgeNumber">Badgenummer</label>
            <input id="badgeNumber" class="form-control" autocomplete="off" [formField]="edit.editForm.badgeNumber" />
            @if (edit.editForm.badgeNumber().touched() && edit.editForm.badgeNumber().invalid()) {
              @for (error of edit.editForm.badgeNumber().errors(); track error.kind) {
                <p class="field-error"><fa-icon [icon]="faCircleExclamation" /> {{ error.message }}</p>
              }
            } @else if (edit.editForm.badgeNumber().touched() && edit.numberError()) {
              <p class="field-error"><fa-icon [icon]="faCircleExclamation" /> {{ edit.numberError() }}</p>
            }
          </div>
          <div class="field">
            <label class="form-label" for="type">Soort</label>
            <select id="type" class="form-select" [formField]="edit.editForm.type">
              <option value="permanent">Langdurig</option>
              <option value="temporary">Tijdelijk</option>
            </select>
          </div>
          <div class="field">
            <label class="form-label" for="validFrom">Geldig van</label>
            <app-date-picker><input id="validFrom" class="form-control" type="date" [formField]="edit.editForm.validFrom" /></app-date-picker>
            @if (edit.editForm.validFrom().touched() && edit.editForm.validFrom().invalid()) {
              @for (error of edit.editForm.validFrom().errors(); track error.kind) {
                <p class="field-error"><fa-icon [icon]="faCircleExclamation" /> {{ error.message }}</p>
              }
            }
          </div>
          <!-- Een langdurige badge heeft geen einddatum: dan staat er een kader met tekst waarin je niet kan klikken -->
          <div class="field end">
            <label class="form-label" for="validUntil">Geldig tot</label>
            @if (edit.model().type === 'temporary') {
              <app-date-picker><input id="validUntil" class="form-control" type="date" [formField]="edit.editForm.validUntil" /></app-date-picker>
              @if (edit.editForm.validUntil().touched() && edit.untilError()) {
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
    /* De kolommen van de velden; die met de langste fouten (badgenummer, geldig tot) zijn het breedst.
       De vaste ruimte voor een veldfout komt uit styles.css (.dialog .fields); ook onder de laatste rij
       houden we die ruimte vrij, zo wordt het venster nooit groter. */
    .dialog-section .fields { grid-template-columns: minmax(0, 1.25fr) minmax(0, 0.85fr) minmax(0, 1fr) minmax(0, 1.25fr); padding-bottom: var(--field-gap); }
    .field .form-select { width: 100%; }
    /* In de laatste kolom staat de fout rechts uitgelijnd, zo steekt ze nooit buiten het venster */
    .end .field-error { left: auto; right: 0; }
    .form-label { display: block; }
    /* Tablet: 2 kolommen, zodat elke fout onder haar eigen veld past */
    @media (min-width: 768px) and (max-width: 1023.98px) {
      .dialog-section .fields { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    }
    /* Gsm: de velden onder elkaar */
    @media (max-width: 767.98px) {
      .dialog-section .fields { grid-template-columns: minmax(0, 1fr); }
      .end .field-error { left: 0; right: auto; }
    }
  `]
})
export class BadgeownerBadgeForm {
  auth = inject(Auth);   // enkel NOC en superadmin mogen wijzigen (canManageBadgeowners)
  store = inject(BadgeownerStore);
  edit = inject(BadgeownerEdit);

  faCircleExclamation = faCircleExclamation;
  // De gedeelde functies uit badge-format.ts, zodat de template ze kan gebruiken
  formatDate = formatDate;
  typeName = typeName;
}
