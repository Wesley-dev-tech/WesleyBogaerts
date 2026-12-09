import { Component, OnInit, inject, signal } from '@angular/core';
import { form, FormField, required, maxLength, email } from '@angular/forms/signals';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faCircleCheck, faCircleExclamation, faEnvelope, faPaperPlane } from '@fortawesome/free-solid-svg-icons';
import { Auth } from '../../services/auth';
import { sendJson } from '../../services/api';
import { ContactInfo } from '../../components/contact-info/contact-info';

// Contact (voor elke rol): bovenaan het kader met de titel, daaronder 1 kader met het formulier dat de pagina
// vult tot onderaan. Het bericht gaat via POST /contact als e-mail naar de NOC: de API verstuurt de mail,
// de key van Resend staat dus nooit in de app. Naam en e-mail zijn vooraf ingevuld met de ingelogde gebruiker.
@Component({
  selector: 'app-contact',
  imports: [FormField, FaIconComponent, ContactInfo],
  template: `
    <div class="page">
      <section class="panel page-top">
        <header class="page-head">
          <h1><fa-icon [icon]="faEnvelope" /> Contact</h1>
        </header>
      </section>

      <div class="cols">
      <form class="panel table-panel" (submit)="send($event)" novalidate>
        <div class="panel-head"><h2>Stuur ons een bericht</h2></div>

        <div class="fields">
          <div class="field">
            <label class="form-label" for="fullName">Naam</label>
            <input id="fullName" class="form-control" autocomplete="name" [formField]="contactForm.fullName" />
            @if (contactForm.fullName().touched() && contactForm.fullName().invalid()) {
              @for (error of contactForm.fullName().errors(); track error.kind) {
                <p class="field-error"><fa-icon [icon]="faCircleExclamation" /> {{ error.message }}</p>
              }
            }
          </div>

          <div class="field">
            <label class="form-label" for="email">E-mail</label>
            <input id="email" class="form-control" type="email" autocomplete="email" [formField]="contactForm.email" />
            @if (contactForm.email().touched() && contactForm.email().invalid()) {
              @for (error of contactForm.email().errors(); track error.kind) {
                <p class="field-error"><fa-icon [icon]="faCircleExclamation" /> {{ error.message }}</p>
              }
            }
          </div>

          <div class="field message">
            <label class="form-label" for="message">Bericht</label>
            <textarea id="message" class="form-control" rows="5" [formField]="contactForm.message"></textarea>
            @if (contactForm.message().touched() && contactForm.message().invalid()) {
              @for (error of contactForm.message().errors(); track error.kind) {
                <p class="field-error"><fa-icon [icon]="faCircleExclamation" /> {{ error.message }}</p>
              }
            }
          </div>
        </div>

        <div class="actions">
          <div class="status" role="status">
            @if (errorMessage()) {
              <p class="form-error"><fa-icon [icon]="faCircleExclamation" /> {{ errorMessage() }}</p>
            } @else if (sent()) {
              <p class="form-success"><fa-icon [icon]="faCircleCheck" /> Bedankt, we nemen contact met je op.</p>
            }
          </div>
          <button type="submit" class="btn btn-primary"
                  [disabled]="contactForm().invalid() || sending()">
            <fa-icon [icon]="faPaperPlane" />
            @if (sending()) { Bezig met versturen } @else { Versturen }
          </button>
        </div>
      </form>
      <app-contact-info />
      </div>
    </div>
  `,
  styles: [`
    /* Het formulier en de uitleg naast elkaar, even hoog en zo hoog als hun inhoud: niets rekt uit */
    .cols { display: grid; grid-template-columns: minmax(0, 3fr) minmax(0, 2fr); gap: var(--space-4); }
    /* Naam en e-mail naast elkaar, het bericht eronder over de hele breedte */
    .fields { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--field-gap) var(--space-4); }
    /* Onder elk veld is er vaste ruimte voor zijn fout: de fout staat vlak onder haar veld en raakt niets */
    .field { position: relative; }
    .field-error { position: absolute; top: calc(100% + var(--space-1)); left: 0; margin: 0; font-size: 0.75rem; line-height: 1; white-space: nowrap; }
    .message { grid-column: 1 / -1; }
    /* Het bericht is een vast kader van 5 regels: het groeit niet mee, een langer bericht schuift erin */
    .message textarea { display: block; height: 8.5rem; padding-block: var(--space-2); line-height: 1.5; resize: none; overflow-y: auto; scrollbar-gutter: stable; scrollbar-width: thin; scrollbar-color: var(--color-line) transparent; }
    /* De melding links en de knop rechts. De melding heeft altijd haar plaats: het kader verandert er niet door van maat. */
    .actions { display: flex; align-items: center; justify-content: space-between; gap: var(--space-4); flex: none; margin-top: var(--field-gap); }
    .status { display: flex; align-items: center; min-height: 1.5rem; }
    .status p { margin: 0; white-space: nowrap; }
    /* Smaller dan 1200px staat de knop in het midden, even ver van het bericht als de velden van elkaar.
       De melding staat in die ruimte, boven de knop: ze neemt zelf geen plaats in. Op een gsm staan de velden onder elkaar. */
    @media (max-width: 1199.98px) {
      .cols { grid-template-columns: minmax(0, 1fr); }
      /* Boven en onder de knop even veel ruimte als tussen 2 velden (het kader telt zelf al een deel mee) */
      .actions { position: relative; justify-content: center; margin-top: calc(var(--field-gap) - var(--space-3)); margin-bottom: calc(var(--field-gap) - var(--space-4)); }
      .status { position: absolute; left: 0; right: 0; bottom: calc(100% + var(--space-1)); justify-content: center; min-height: 0; }
      .status p { font-size: 0.75rem; line-height: 1; }
    }
    @media (max-width: 767.98px) { .fields { grid-template-columns: minmax(0, 1fr); } }
  `]
})
export class Contact implements OnInit {
  private auth = inject(Auth);

  faCircleCheck = faCircleCheck;
  faCircleExclamation = faCircleExclamation;
  faEnvelope = faEnvelope;
  faPaperPlane = faPaperPlane;

  contactModel = signal({ fullName: '', email: '', message: '' });

  // Dezelfde regels als checkContact in de API
  contactForm = form(this.contactModel, (field) => {
    required(field.fullName, { message: 'Vul je naam in' });
    maxLength(field.fullName, 100, { message: 'Maximaal 100 tekens' });
    required(field.email, { message: 'Vul je e-mailadres in' });
    email(field.email, { message: 'Ongeldig e-mailadres' });
    required(field.message, { message: 'Vul een bericht in' });
    maxLength(field.message, 2000, { message: 'Maximaal 2000 tekens' });
  });

  errorMessage = signal('');
  sent = signal(false);
  sending = signal(false);   // true zolang we op de server wachten

  ngOnInit() {
    // De guard heeft de gebruiker al opgehaald: vul zijn naam en e-mailadres alvast in
    const user = this.auth.user();
    if (user !== null) {
      this.contactModel.set({ fullName: user.firstName + ' ' + user.lastName, email: user.email, message: '' });
    }
  }

  // Het bericht versturen: enkel als het formulier geldig is; try/catch toont een fout van de server
  async send(event: Event) {
    event.preventDefault();

    if (this.contactForm().invalid()) {
      return;
    }

    const { fullName, email, message } = this.contactModel();
    this.sending.set(true);
    this.errorMessage.set('');
    this.sent.set(false);

    try {
      await sendJson('POST', '/contact', { fullName: fullName, email: email, message: message });
      this.sent.set(true);
      this.contactForm().reset({ fullName: fullName, email: email, message: '' });
    } catch (error) {
      this.errorMessage.set((error as Error).message);
    }

    this.sending.set(false);
  }
}
