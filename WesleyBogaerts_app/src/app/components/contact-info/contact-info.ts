import { Component } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faEnvelope, faIdBadge, faPaperPlane, faUser } from '@fortawesome/free-solid-svg-icons';

// Het kader naast het contactformulier: in 4 korte regels wat er met een bericht gebeurt.
// Enkel info, dus geen vlak: elke regel heeft een dunne lichtblauwe rand. De regels verdelen samen de hoogte
// van het kader, dat even hoog is als het formulier ernaast: 4 even hoge regels met dezelfde ruimte ertussen.
@Component({
  selector: 'app-contact-info',
  imports: [FaIconComponent],
  template: `
    <section class="panel table-panel">
      <div class="panel-head"><h2>Wat gebeurt er met je bericht</h2></div>
      <ul class="steps">
        <li><fa-icon [icon]="faPaperPlane" [fixedWidth]="true" /> Je bericht gaat naar het NOC</li>
        <li><fa-icon [icon]="faEnvelope" [fixedWidth]="true" /> Het antwoord komt op je e-mailadres</li>
        <li><fa-icon [icon]="faIdBadge" [fixedWidth]="true" /> Badge kwijt? Meld het, het NOC blokkeert ze</li>
        <li><fa-icon [icon]="faUser" [fixedWidth]="true" /> Je gegevens wijzig je op Mijn profiel</li>
      </ul>
    </section>
  `,
  styles: [`
    .panel { height: 100%; }
    .steps { display: flex; flex-direction: column; gap: var(--space-3); flex: 1; margin: 0; padding: 0; list-style: none; }
    .steps li {
      display: flex; align-items: center; gap: var(--space-3); flex: 1; min-height: var(--row-height); padding: 0 var(--space-4);
      border: 1px solid var(--color-line); border-radius: var(--radius-md); font-size: var(--text-sm);
    }
  `]
})
export class ContactInfo {
  faEnvelope = faEnvelope;
  faIdBadge = faIdBadge;
  faPaperPlane = faPaperPlane;
  faUser = faUser;
}
