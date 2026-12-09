import { Component } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faEnvelope } from '@fortawesome/free-solid-svg-icons';
import { ContactForm } from '../../components/contact-form/contact-form';
import { ContactInfo } from '../../components/contact-info/contact-info';

// Contact (voor elke rol): bovenaan het kader met de titel, daaronder 2 kaders naast elkaar:
// het formulier (components/contact-form/contact-form.ts) en de uitleg over wat er met je bericht gebeurt.
@Component({
  selector: 'app-contact',
  imports: [FaIconComponent, ContactForm, ContactInfo],
  template: `
    <div class="page">
      <section class="panel page-top">
        <header class="page-head">
          <h1><fa-icon [icon]="faEnvelope" /> Contact</h1>
        </header>
      </section>

      <div class="cols">
        <app-contact-form />
        <app-contact-info />
      </div>
    </div>
  `,
  styles: [`
    /* Het formulier en de uitleg naast elkaar, even hoog en zo hoog als hun inhoud: niets rekt uit */
    .cols { display: grid; grid-template-columns: minmax(0, 3fr) minmax(0, 2fr); gap: var(--space-4); }
    /* Het formulier van contact-form.ts staat zelf in het raster, alsof het hier in de template stond */
    app-contact-form { display: contents; }
    /* Smaller dan 1200px staan de 2 kaders onder elkaar */
    @media (max-width: 1199.98px) {
      .cols { grid-template-columns: minmax(0, 1fr); }
    }
  `]
})
export class Contact {
  faEnvelope = faEnvelope;
}
