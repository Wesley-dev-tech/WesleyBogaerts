import { Component, OnDestroy, OnInit, computed, inject } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faXmark } from '@fortawesome/free-solid-svg-icons';
import { ClientStore } from '../../services/client-store';
import { ClientDraft } from '../../services/client-draft';
import { ClientFields } from '../client-fields/client-fields';
import { ClientCompanyField } from '../client-company-field/client-company-field';
import { ClientPasswordField } from '../client-password-field/client-password-field';
import { ClientFormFoot } from '../client-form-foot/client-form-foot';

// Het venster boven de lijst met clients: een nieuwe client aanmaken of de gekozen client aanpassen.
// Een nieuwe client krijgt een wachtwoord; bij het aanpassen is dat veld er niet (de API wijzigt het niet).
// Het venster sluit met Sluiten, Annuleren (in client-form-foot.ts), de toets Escape en na het opslaan.
// De lijst erachter verandert niet.
@Component({
  selector: 'app-client-form',
  imports: [FaIconComponent, ClientFields, ClientCompanyField, ClientPasswordField, ClientFormFoot],
  template: `
    <div class="overlay">
      <form class="dialog small" role="dialog" aria-modal="true" aria-labelledby="client-dialog-title"
            (submit)="save($event)" novalidate>
        <header class="dialog-head">
          <h2 id="client-dialog-title">{{ title() }}</h2>
          <button type="button" class="btn btn-outline" (click)="close()" [disabled]="draft.sending()"
                  [title]="draft.sending() ? 'Bezig met opslaan' : 'Het venster sluiten'">
            <fa-icon [icon]="faXmark" /> Sluiten
          </button>
        </header>

        <div class="dialog-body">
          <section class="dialog-section stack fields" [class.editing]="draft.editing() !== null">
            <app-client-fields />
            <app-client-company-field class="field company" />

            @if (!draft.clientForm.password().hidden()) {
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
    .dialog-body { padding-block: var(--field-gap); }
    .fields { height: auto; grid-template-columns: repeat(2, minmax(0, 1fr)); }
    /* De 4 tekstvelden van client-fields.ts staan zelf in het raster, alsof ze hier in de template stonden */
    app-client-fields { display: contents; }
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

  faXmark = faXmark;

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

  // Het venster verdwijnt: niet meer luisteren naar de toetsen
  ngOnDestroy() {
    document.removeEventListener('keydown', this.onKey);
  }

  // Het venster sluiten zonder op te slaan; tijdens het opslaan blijft het open
  close() {
    if (!this.draft.sending()) {
      this.draft.startNew();
    }
  }

  // Opslaan: een nieuwe client aanmaken of de gekozen client wijzigen; try/catch omdat de server nog kan weigeren
  async save(event: Event) {
    event.preventDefault();
    if (this.draft.clientForm().invalid()) {
      return;
    }

    const values = this.draft.model();
    const editing = this.draft.editing();
    const data = {
      email: values.email.trim(), firstName: values.firstName.trim(), lastName: values.lastName.trim(),
      phone: values.phone.trim(), companyId: Number(values.companyId)
    };
    this.draft.startSaving();

    try {
      if (editing === null) {
        await this.store.create({ ...data, password: values.password });
      } else {
        await this.store.update(editing.id, data);
      }
      this.draft.startNew();   // het venster gaat dicht
    } catch (error) {
      this.draft.fail((error as Error).message);   // bv. "Dit e-mailadres is al in gebruik"
    }
    this.draft.stopSaving();
  }
}
