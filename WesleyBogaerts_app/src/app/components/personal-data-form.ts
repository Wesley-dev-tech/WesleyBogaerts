import { Component, OnInit, inject, signal } from '@angular/core';
import { form, FormField, required, maxLength, pattern } from '@angular/forms/signals';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faCircleCheck, faCircleExclamation, faFloppyDisk } from '@fortawesome/free-solid-svg-icons';
import { Auth } from '../services/auth';

// Deel van het venster Mijn profiel: de eigen voornaam, achternaam en telefoon aanpassen.
// Het e-mailadres staat erbij als info.
@Component({
  selector: 'app-personal-data-form',
  imports: [FormField, FaIconComponent],
  template: `
    <form class="dialog-section" (submit)="save($event)" novalidate>
      <h3>Persoonlijke gegevens</h3>
      <div class="fields">
        <div class="field">
          <label class="form-label" for="firstName">Voornaam</label>
          <input id="firstName" class="form-control" autocomplete="given-name" [formField]="personalForm.firstName" />
          @if (personalForm.firstName().touched() && personalForm.firstName().invalid()) {
            @for (error of personalForm.firstName().errors(); track error.kind) {
              <p class="field-error"><fa-icon [icon]="faCircleExclamation" /> {{ error.message }}</p>
            }
          }
        </div>

        <div class="field">
          <label class="form-label" for="lastName">Achternaam</label>
          <input id="lastName" class="form-control" autocomplete="family-name" [formField]="personalForm.lastName" />
          @if (personalForm.lastName().touched() && personalForm.lastName().invalid()) {
            @for (error of personalForm.lastName().errors(); track error.kind) {
              <p class="field-error"><fa-icon [icon]="faCircleExclamation" /> {{ error.message }}</p>
            }
          }
        </div>

        <div class="field">
          <label class="form-label" for="phone">Telefoon</label>
          <input id="phone" class="form-control" type="tel" autocomplete="tel" [formField]="personalForm.phone" />
          @if (personalForm.phone().touched() && personalForm.phone().invalid()) {
            @for (error of personalForm.phone().errors(); track error.kind) {
              <p class="field-error"><fa-icon [icon]="faCircleExclamation" /> {{ error.message }}</p>
            }
          }
        </div>

        <div class="field">
          <!-- Enkel ter info: je e-mailadres is je login en kan je hier niet wijzigen, dus geen invoerveld -->
          <span class="form-label">E-mail</span>
          <div class="form-control info-field">{{ auth.user()?.email }}</div>
        </div>
      </div>

      <div class="section-foot">
        <p class="message" role="status" [class.error]="errorMessage()">
          @if (errorMessage()) {
            <fa-icon [icon]="faCircleExclamation" /> {{ errorMessage() }}
          } @else if (saved()) {
            <fa-icon [icon]="faCircleCheck" /> Je gegevens zijn opgeslagen
          }
        </p>
        <button type="submit" class="btn btn-primary"
                [disabled]="personalForm().invalid() || sending()"
                [title]="sending() ? 'Bezig met opslaan' : personalForm().invalid() ? 'Voornaam en achternaam zijn verplicht (maximaal 100 tekens), telefoon maximaal 30 tekens' : ''">
          <fa-icon [icon]="faFloppyDisk" />
          @if (sending()) { Bezig met opslaan } @else { Opslaan }
        </button>
      </div>
    </form>
  `
})
export class PersonalDataForm implements OnInit {
  auth = inject(Auth);

  faCircleCheck = faCircleCheck;
  faCircleExclamation = faCircleExclamation;
  faFloppyDisk = faFloppyDisk;

  personalModel = signal({ firstName: '', lastName: '', phone: '' });

  // Dezelfde regels als checkPersonalData in de API
  personalForm = form(this.personalModel, (field) => {
    required(field.firstName, { message: 'Vul je voornaam in' });
    pattern(field.firstName, /\S/, { message: 'Vul je voornaam in' });   // enkel spaties telt niet als ingevuld
    maxLength(field.firstName, 100, { message: 'Maximaal 100 tekens' });
    required(field.lastName, { message: 'Vul je achternaam in' });
    pattern(field.lastName, /\S/, { message: 'Vul je achternaam in' });
    maxLength(field.lastName, 100, { message: 'Maximaal 100 tekens' });
    maxLength(field.phone, 30, { message: 'Maximaal 30 tekens' });
  });

  errorMessage = signal('');
  saved = signal(false);
  sending = signal(false);

  ngOnInit() {
    // De guard heeft de gebruiker al opgehaald: vul het formulier met zijn huidige gegevens
    const user = this.auth.user();
    if (user !== null) {
      this.personalModel.set({ firstName: user.firstName, lastName: user.lastName, phone: user.phone ?? '' });
    }
  }

  // De eigen gegevens opslaan: enkel als het formulier geldig is; try/catch toont een fout van de server
  async save(event: Event) {
    event.preventDefault();

    if (this.personalForm().invalid()) {
      return;
    }

    const { firstName, lastName, phone } = this.personalModel();
    this.sending.set(true);
    this.errorMessage.set('');
    this.saved.set(false);

    try {
      await this.auth.updateMe(firstName, lastName, phone);
      this.saved.set(true);
    } catch (error) {
      this.errorMessage.set((error as Error).message);
    }

    this.sending.set(false);
  }
}
