import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faCircleExclamation, faDoorOpen, faList, faUserPlus } from '@fortawesome/free-solid-svg-icons';
import { NewBadgeownerDraft } from '../services/new-badgeowner-draft';

// De werkbalk van Nieuwe badgeowner: links het aantal gekozen serverruimtes, rechts de knoppen. Aanmaken verstuurt
// het formulier van de pagina. De foutmelding van het formulier heeft een vaste plaats: op desktop tussen het
// aantal en de knoppen, op de gsm op de plaats van het aantal. De werkbalk verandert zo nooit van hoogte.
@Component({
  selector: 'app-new-badgeowner-toolbar',
  imports: [RouterLink, FaIconComponent],
  template: `
    <section class="panel toolbar">
      <div class="info">
        <ul class="figures">
          <li>
            <fa-icon [icon]="faDoorOpen" /> <span class="label">Serverruimtes:</span>
            <span class="value">{{ draft.selectedRoomIds().length }} gekozen</span>
          </li>
        </ul>
        <p class="message error" role="status" [class.shown]="draft.errorMessage() !== ''">
          @if (draft.errorMessage()) {
            <fa-icon [icon]="faCircleExclamation" /> {{ draft.errorMessage() }}
          }
        </p>
      </div>
      <div class="actions">
        <button type="submit" class="btn btn-primary" [disabled]="draft.invalid() || draft.sending()"
                [title]="draft.sending() ? 'Bezig met aanmaken' : draft.invalid() ? 'Vul alle velden van Persoon en Badge correct in' : 'De badgeowner aanmaken'">
          <fa-icon [icon]="faUserPlus" /> Aanmaken
        </button>
        <a routerLink="/badgeowners" class="btn btn-outline"><fa-icon [icon]="faList" /> Terug naar de lijst</a>
      </div>
    </section>
  `,
  styles: [`
    /* Op desktop staan de gegevens en de melding naast elkaar: de melding neemt de ruimte tot aan de knoppen */
    .info { display: contents; }
    .toolbar .message {
      flex: 1 1 0; min-width: 0; align-self: center; display: flex; align-items: center; gap: var(--space-2);
      margin: 0; font-size: var(--text-sm); white-space: nowrap;
    }
    .toolbar .message.error { color: var(--color-danger); }
    .toolbar .actions { margin-left: auto; }
    /* Gsm: de melding komt op de plaats van de gegevens. Zo is er geen lege regel en verschuift er niets. */
    @media (max-width: 767.98px) {
      .info { display: block; position: relative; }
      .toolbar .figures { justify-content: center; }
      .toolbar .message { display: none; }
      .toolbar .message.shown {
        display: flex; position: absolute; inset: 0; align-self: stretch; justify-content: center; background: var(--color-surface);
      }
      .alone .message.shown { position: static; }
      .toolbar .actions { margin-left: 0; flex-wrap: wrap; }
    }
  `]
})
export class NewBadgeownerToolbar {
  draft = inject(NewBadgeownerDraft);

  faUserPlus = faUserPlus;
  faDoorOpen = faDoorOpen;
  faList = faList;
  faCircleExclamation = faCircleExclamation;
}
