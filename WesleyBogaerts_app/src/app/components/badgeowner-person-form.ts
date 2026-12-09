import { Component, inject } from '@angular/core';
import { FormField } from '@angular/forms/signals';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faCircleExclamation } from '@fortawesome/free-solid-svg-icons';
import { Auth } from '../services/auth';
import { BadgeownerStore } from '../services/badgeowner-store';
import { BadgeownerEdit } from '../services/badgeowner-edit';

// Venster Bekijken, deel Persoon: voornaam, achternaam, telefoon en e-mail.
// NOC en superadmin krijgen invoervelden (het formulier staat in BadgeownerEdit), security en client lezen enkel.
@Component({
  selector: 'app-badgeowner-person-form',
  imports: [FormField, FaIconComponent],
  template: `
    <section class="dialog-section">
      <h3>Persoon</h3>
      @if (canManage()) {
        <div class="fields">
          <div class="field">
            <label class="form-label" for="firstName">Voornaam</label>
            <input id="firstName" class="form-control" autocomplete="off" [formField]="editForm.firstName" />
            @if (editForm.firstName().touched() && editForm.firstName().invalid()) {
              @for (error of editForm.firstName().errors(); track error.kind) {
                <p class="field-error"><fa-icon [icon]="faCircleExclamation" /> {{ error.message }}</p>
              }
            }
          </div>
          <div class="field">
            <label class="form-label" for="lastName">Achternaam</label>
            <input id="lastName" class="form-control" autocomplete="off" [formField]="editForm.lastName" />
            @if (editForm.lastName().touched() && editForm.lastName().invalid()) {
              @for (error of editForm.lastName().errors(); track error.kind) {
                <p class="field-error"><fa-icon [icon]="faCircleExclamation" /> {{ error.message }}</p>
              }
            }
          </div>
          <div class="field">
            <label class="form-label" for="phone">Telefoon</label>
            <input id="phone" class="form-control" type="tel" autocomplete="off" [formField]="editForm.phone" />
            @if (editForm.phone().touched() && editForm.phone().invalid()) {
              @for (error of editForm.phone().errors(); track error.kind) {
                <p class="field-error"><fa-icon [icon]="faCircleExclamation" /> {{ error.message }}</p>
              }
            }
          </div>
          <div class="field end">
            <label class="form-label" for="email">E-mail</label>
            <input id="email" class="form-control" type="email" autocomplete="off" [formField]="editForm.email" />
            @if (editForm.email().touched() && editForm.email().invalid()) {
              @for (error of editForm.email().errors(); track error.kind) {
                <p class="field-error"><fa-icon [icon]="faCircleExclamation" /> {{ error.message }}</p>
              }
            }
          </div>
        </div>
      } @else if (store.detail(); as detail) {
        <div class="fields">
          <div class="field"><span class="form-label">Voornaam</span><div class="form-control info-field">{{ detail.firstName }}</div></div>
          <div class="field"><span class="form-label">Achternaam</span><div class="form-control info-field">{{ detail.lastName }}</div></div>
          <div class="field"><span class="form-label">Telefoon</span><div class="form-control info-field">{{ detail.phone || 'Niet ingevuld' }}</div></div>
          <div class="field"><span class="form-label">E-mail</span><div class="form-control info-field">{{ detail.email }}</div></div>
        </div>
      }
    </section>
  `,
  styles: [`
    /* De velden naast elkaar. Onder elk veld is er een vaste ruimte voor de fout: het venster wordt nooit groter. */
    .fields { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)) minmax(0, 1.5fr); gap: 0 var(--space-4); }
    .field { position: relative; padding-bottom: var(--space-5); }
    .field .form-select { width: 100%; }
    .field-error {
      position: absolute; left: 0; bottom: 0; height: var(--space-5); margin: 0;
      font-size: 0.75rem; line-height: 1; white-space: nowrap;
    }
    /* In de laatste kolom staat de fout rechts uitgelijnd, zo steekt ze nooit buiten het venster */
    .end .field-error { left: auto; right: 0; }
    .form-label { display: block; }
    /* Gsm: de velden onder elkaar */
    @media (max-width: 767.98px) {
      .fields { grid-template-columns: minmax(0, 1fr); }
      .wide { grid-column: auto; }
      .end .field-error { left: 0; right: auto; }
    }
  `]
})
export class BadgeownerPersonForm {
  store = inject(BadgeownerStore);
  editForm = inject(BadgeownerEdit).editForm;

  faCircleExclamation = faCircleExclamation;

  // Enkel NOC en superadmin mogen wijzigen
  canManage = inject(Auth).canManageBadgeowners;
}
