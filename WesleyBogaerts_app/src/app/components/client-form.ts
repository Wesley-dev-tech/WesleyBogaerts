import { Component, OnDestroy, OnInit, computed, inject } from '@angular/core';
import { FormField } from '@angular/forms/signals';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faCircleExclamation, faXmark } from '@fortawesome/free-solid-svg-icons';
import { ClientStore } from '../services/client-store';
import { ClientDraft } from '../services/client-draft';
import { ClientCompanyField } from './client-company-field';
import { ClientPasswordField } from './client-password-field';
import { ClientFormFoot } from './client-form-foot';

// Het venster boven de lijst met clients: een nieuwe client aanmaken of de gekozen client aanpassen.
// Een nieuwe client krijgt een wachtwoord; bij het aanpassen is dat veld er niet (de API wijzigt het niet).
// Het venster sluit met Sluiten, Annuleren (in client-form-foot.ts), de toets Escape en na het opslaan.
// De lijst erachter verandert niet.
@Component({
  selector: 'app-client-form',
  imports: [FormField, FaIconComponent, ClientCompanyField, ClientPasswordField, ClientFormFoot],
  template: `
    <div class="overlay">
      <form class="dialog small" role="dialog" aria-modal="true" aria-labelledby="client-dialog-title"
            (submit)="save($event)" novalidate>
        <header class="dialog-head">
          <h2 id="client-dialog-title">{{ title() }}</h2>
          <button type="button" class="btn btn-outline" (click)="close()" [disabled]="sending()"
                  [title]="sending() ? 'Bezig met opslaan' : 'Het venster sluiten'">
            <fa-icon [icon]="faXmark" /> Sluiten
          </button>
        </header>

        <div class="dialog-body">
          <section class="dialog-section stack fields" [class.editing]="draft.editing() !== null">
            @for (item of textFields; track item.key) {
              <div class="field">
                <label class="form-label" [for]="'client-' + item.key">{{ item.label }}</label>
                <input [id]="'client-' + item.key" class="form-control" [type]="item.type" autocomplete="off"
                       [formField]="clientForm[item.key]" />
                <!-- Hoogstens 1 fout per veld: ze staat in de vaste ruimte onder het veld -->
                @if (clientForm[item.key]().touched() && clientForm[item.key]().invalid()) {
                  @for (error of clientForm[item.key]().errors().slice(0, 1); track error.kind) {
                    <p class="field-error"><fa-icon [icon]="faCircleExclamation" /> {{ error.message }}</p>
                  }
                }
              </div>
            }

            <app-client-company-field class="field company" />

            @if (!clientForm.password().hidden()) {
              <app-client-password-field class="field" />
            }
          </section>
        </div>

        <app-client-form-foot />
      </form>
    </div>
  `,
  styles: [`
    /* De velden in 2 kolommen. Onder elk veld blijft de vaste ruimte voor zijn fout (de rij-afstand van .stack),
       ook onder de laatste rij: daarom is de marge van de inhoud boven en onder even groot als die ruimte. */
    /* De titel staat op de marineblauwe kop: lichte tekst */
    .dialog-body { padding-block: var(--field-gap); }
    .fields { height: auto; grid-template-columns: repeat(2, minmax(0, 1fr)); }
    app-client-company-field, app-client-password-field { display: block; }
    /* Bij het aanpassen is er geen wachtwoord: Company neemt dan de hele laatste rij */
    .fields.editing .company { grid-column: 1 / -1; }
    app-client-form-foot { display: block; flex: none; }
    /* Gsm: de velden onder elkaar */
    @media (max-width: 767.98px) {
      .fields { grid-template-columns: minmax(0, 1fr); }
    }
  `]
})
export class ClientForm implements OnInit, OnDestroy {
  private store = inject(ClientStore);
  draft = inject(ClientDraft);

  clientForm = this.draft.clientForm;
  sending = this.draft.sending;

  faCircleExclamation = faCircleExclamation;
  faXmark = faXmark;

  // De 4 tekstvelden staan in een lijst, zodat de template ze met 1 @for toont
  textFields = [
    { key: 'firstName', label: 'Voornaam', type: 'text' },
    { key: 'lastName', label: 'Achternaam', type: 'text' },
    { key: 'email', label: 'E-mail', type: 'email' },
    { key: 'phone', label: 'Telefoon', type: 'tel' }
  ] as const;

  // De titel van het venster: Nieuwe client, of de naam van de client die je aanpast
  title = computed(() => {
    const client = this.draft.editing();
    return client === null ? 'Nieuwe client' : client.firstName + ' ' + client.lastName;
  });

  // Een pijlfunctie als veld, zodat removeEventListener dezelfde functie terugvindt: Escape sluit het venster
  private onKey = (event: KeyboardEvent) => {
    if (event.key === 'Escape') {
      this.close();
    }
  };

  // Zolang het venster open staat, luisteren we naar de toets Escape
  ngOnInit() {
    document.addEventListener('keydown', this.onKey);
  }

  ngOnDestroy() {
    document.removeEventListener('keydown', this.onKey);
  }

  // Het venster sluiten zonder op te slaan; tijdens het opslaan blijft het open
  close() {
    if (!this.sending()) {
      this.draft.startNew();
    }
  }

  // Opslaan: een nieuwe client aanmaken of de gekozen client wijzigen; try/catch omdat de server nog kan weigeren
  async save(event: Event) {
    event.preventDefault();
    if (this.clientForm().invalid()) {
      return;
    }

    const values = this.draft.model();
    const editing = this.draft.editing();
    const data = {
      email: values.email.trim(), firstName: values.firstName.trim(), lastName: values.lastName.trim(),
      phone: values.phone.trim(), companyId: Number(values.companyId)
    };
    this.sending.set(true);
    this.draft.errorMessage.set('');

    try {
      if (editing === null) {
        await this.store.create({ ...data, password: values.password });
      } else {
        await this.store.update(editing.id, data);
      }
      this.draft.startNew();   // het venster gaat dicht
    } catch (error) {
      this.draft.errorMessage.set((error as Error).message);   // bv. "Dit e-mailadres is al in gebruik"
    }
    this.sending.set(false);
  }
}
