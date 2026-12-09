import { Component, inject } from '@angular/core';
import { Auth } from '../services/auth';

// De begroeting rechts in de regel bovenaan elke pagina (zie .page-head in styles.css)
@Component({
  selector: 'app-welcome-panel',
  template: `
    @if (auth.user(); as user) {
      <p class="welcome">Welkom bij AccessDesk, <strong>{{ user.firstName }}</strong></p>
    }
  `,
  styles: [`
    .welcome { margin: 0; white-space: nowrap; }
    .welcome strong { font-weight: 600; }
  `]
})
export class WelcomePanel {
  auth = inject(Auth);
}
