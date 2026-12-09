import { Component, inject } from '@angular/core';
import { FormField } from '@angular/forms/signals';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faCircleExclamation } from '@fortawesome/free-solid-svg-icons';
import { Auth } from '../../services/auth';
import { BadgeownerStore } from '../../services/badgeowner-store';
import { BadgeownerEdit } from '../../services/badgeowner-edit';

// Venster Bekijken, deel Persoon: voornaam, achternaam, telefoon en e-mail.
// NOC en superadmin krijgen invoervelden (het formulier staat in BadgeownerEdit), security en client lezen enkel.
@Component({
  selector: 'app-badgeowner-person-form',
  imports: [FormField, FaIconComponent],
  template: `
    <section class="dialog-section">
      <h3>Persoon</h3>
      @if (auth.canManageBadgeowners()) {
        <div class="fields">
          <div class="field">
            <label class="form-label" for="firstName">Voornaam</label>
            <input id="firstName" class="form-control" autocomplete="off" [formField]="edit.editForm.firstName" />
            @if (edit.editForm.firstName().touched() && edit.editForm.firstName().invalid()) {
              @for (error of edit.editForm.firstName().errors(); track error.kind) {
                <p class="field-error"><fa-icon [icon]="faCircleExclamation" /> {{ error.message }}</p>
              }
            }
          </div>
          <div class="field">
            <label class="form-label" for="lastName">Achternaam</label>
            <input id="lastName" class="form-control" autocomplete="off" [formField]="edit.editForm.lastName" />
            @if (edit.editForm.lastName().touched() && edit.editForm.lastName().invalid()) {
              @for (error of edit.editForm.lastName().errors(); track error.kind) {
                <p class="field-error"><fa-icon [icon]="faCircleExclamation" /> {{ error.message }}</p>
              }
            }
          </div>
          <div class="field">
            <label class="form-label" for="phone">Telefoon</label>
            <input id="phone" class="form-control" type="tel" autocomplete="off" [formField]="edit.editForm.phone" />
            @if (edit.editForm.phone().touched() && edit.editForm.phone().invalid()) {
              @for (error of edit.editForm.phone().errors(); track error.kind) {
                <p class="field-error"><fa-icon [icon]="faCircleExclamation" /> {{ error.message }}</p>
              }
            }
          </div>
          <div class="field end">
            <label class="form-label" for="email">E-mail</label>
            <input id="email" class="form-control" type="email" autocomplete="off" [formField]="edit.editForm.email" />
            @if (edit.editForm.email().touched() && edit.editForm.email().invalid()) {
              @for (error of edit.editForm.email().errors(); track error.kind) {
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
    /* De kolommen van de velden. De vaste ruimte voor een veldfout komt uit styles.css (.dialog .fields);
       ook onder de laatste rij houden we die ruimte vrij, zo wordt het venster nooit groter. */
    .dialog-section .fields { grid-template-columns: repeat(3, minmax(0, 1fr)) minmax(0, 1.5fr); padding-bottom: var(--field-gap); }
    .field .form-select { width: 100%; }
    /* In de laatste kolom staat de fout rechts uitgelijnd, zo steekt ze nooit buiten het venster */
    .end .field-error { left: auto; right: 0; }
    .form-label { display: block; }
    /* Gsm: de velden onder elkaar */
    @media (max-width: 767.98px) {
      .dialog-section .fields { grid-template-columns: minmax(0, 1fr); }
      .end .field-error { left: 0; right: auto; }
    }
  `]
})
export class BadgeownerPersonForm {
  auth = inject(Auth);   // enkel NOC en superadmin mogen wijzigen (canManageBadgeowners)
  store = inject(BadgeownerStore);
  edit = inject(BadgeownerEdit);

  faCircleExclamation = faCircleExclamation;
}
