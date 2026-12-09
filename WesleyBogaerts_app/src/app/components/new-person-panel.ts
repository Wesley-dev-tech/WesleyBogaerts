import { Component, inject, signal } from '@angular/core';
import { FormField } from '@angular/forms/signals';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faCircleExclamation, faEye, faEyeSlash } from '@fortawesome/free-solid-svg-icons';
import { NewBadgeownerDraft } from '../services/new-badgeowner-draft';

// Nieuwe badgeowner, kader Persoon: 5 velden, net als het kader Badge ernaast
@Component({
  selector: 'app-new-person-panel',
  imports: [FormField, FaIconComponent],
  template: `
    <section class="panel stack">
      <h2 class="panel-title"><span class="line-icon line-icon-user" aria-hidden="true"></span> Persoon</h2>

      <div class="field">
        <label class="form-label" for="firstName">Voornaam</label>
        <input id="firstName" class="form-control" autocomplete="off" [formField]="badgeownerForm.firstName" />
        @if (badgeownerForm.firstName().touched() && badgeownerForm.firstName().invalid()) {
          @for (error of badgeownerForm.firstName().errors(); track error.kind) {
            <p class="field-error"><fa-icon [icon]="faCircleExclamation" /> {{ error.message }}</p>
          }
        }
      </div>

      <div class="field">
        <label class="form-label" for="lastName">Achternaam</label>
        <input id="lastName" class="form-control" autocomplete="off" [formField]="badgeownerForm.lastName" />
        @if (badgeownerForm.lastName().touched() && badgeownerForm.lastName().invalid()) {
          @for (error of badgeownerForm.lastName().errors(); track error.kind) {
            <p class="field-error"><fa-icon [icon]="faCircleExclamation" /> {{ error.message }}</p>
          }
        }
      </div>

      <div class="field">
        <label class="form-label" for="email">E-mail</label>
        <input id="email" class="form-control" type="email" autocomplete="off" [formField]="badgeownerForm.email" />
        @if (badgeownerForm.email().touched() && badgeownerForm.email().invalid()) {
          @for (error of badgeownerForm.email().errors(); track error.kind) {
            <p class="field-error"><fa-icon [icon]="faCircleExclamation" /> {{ error.message }}</p>
          }
        }
      </div>

      <div class="field">
        <label class="form-label" for="phone">Telefoon</label>
        <input id="phone" class="form-control" type="tel" autocomplete="off" [formField]="badgeownerForm.phone" />
        @if (badgeownerForm.phone().touched() && badgeownerForm.phone().invalid()) {
          @for (error of badgeownerForm.phone().errors(); track error.kind) {
            <p class="field-error"><fa-icon [icon]="faCircleExclamation" /> {{ error.message }}</p>
          }
        }
      </div>

      <div class="field">
        <label class="form-label" for="password">Startwachtwoord</label>
        <div class="password-field">
          <input id="password" class="form-control" [type]="showPassword() ? 'text' : 'password'"
                 autocomplete="new-password" [formField]="badgeownerForm.password" />
          <button type="button" class="eye" [attr.aria-pressed]="showPassword()"
                  [title]="showPassword() ? 'Verberg wachtwoord' : 'Toon wachtwoord'"
                  [attr.aria-label]="showPassword() ? 'Verberg wachtwoord' : 'Toon wachtwoord'"
                  (click)="showPassword.set(!showPassword())">
            <fa-icon [icon]="showPassword() ? faEyeSlash : faEye" />
          </button>
        </div>
        @if (badgeownerForm.password().touched() && badgeownerForm.password().invalid()) {
          @for (error of badgeownerForm.password().errors(); track error.kind) {
            <p class="field-error"><fa-icon [icon]="faCircleExclamation" /> {{ error.message }}</p>
          }
        }
      </div>
    </section>
  `
})
export class NewPersonPanel {
  private draft = inject(NewBadgeownerDraft);

  badgeownerForm = this.draft.badgeownerForm;

  faCircleExclamation = faCircleExclamation;
  faEye = faEye;
  faEyeSlash = faEyeSlash;

  showPassword = signal(false);   // true: het wachtwoord staat als gewone tekst in het veld
}
