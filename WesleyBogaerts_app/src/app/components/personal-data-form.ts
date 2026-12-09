import { Component, OnInit, inject, signal } from '@angular/core';
import { form, FormField, required, maxLength, pattern } from '@angular/forms/signals';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faCircleCheck, faCircleExclamation, faFloppyDisk } from '@fortawesome/free-solid-svg-icons';
import { Auth } from '../services/auth';

// Formulier om de eigen voornaam, achternaam en telefoon aan te passen
@Component({
  selector: 'app-personal-data-form',
  imports: [FormField, FaIconComponent],
  template: `
    <form class="panel stack" (submit)="save($event)" novalidate>
      <div class="panel-head"><h2>Persoonlijke gegevens</h2></div>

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

      @if (errorMessage()) {
        <p class="form-error"><fa-icon [icon]="faCircleExclamation" /> {{ errorMessage() }}</p>
      }
      @if (saved()) {
        <p class="form-success"><fa-icon [icon]="faCircleCheck" /> Je gegevens zijn opgeslagen</p>
      }

      <div class="actions">
        <button type="submit" class="btn btn-primary"
                [disabled]="personalForm().invalid() || sending()"
                [title]="sending() ? 'Bezig met opslaan' : personalForm().invalid() ? 'Voornaam en achternaam zijn verplicht (maximaal 100 tekens), telefoon maximaal 30 tekens' : ''">
          <fa-icon [icon]="faFloppyDisk" />
          @if (sending()) { Bezig met opslaan } @else { Opslaan }
        </button>
      </div>
    </form>
  `,
  styles: [`
    /* Dezelfde binnenmarge en kop als de kaders met een tabel. De velden naast elkaar op 1 rij,
       de knop er direct onder; op een gsm de velden onder elkaar. */
    .stack { --panel-padding: var(--space-5); padding-top: var(--space-4); grid-template-columns: repeat(3, minmax(0, 1fr)); }
    .stack > .panel-head { grid-column: 1 / -1; margin-bottom: calc(var(--space-3) - var(--field-gap)); }
    .stack > .actions { grid-column: 1 / -1; }
    @media (max-width: 767.98px) {
      .stack { grid-template-columns: minmax(0, 1fr); }
    }
  `]
})
export class PersonalDataForm implements OnInit {
  private auth = inject(Auth);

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
