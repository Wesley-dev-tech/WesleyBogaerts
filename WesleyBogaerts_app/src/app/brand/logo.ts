import { Component, input } from '@angular/core';

// Het logo van AccessDesk: een toegangsbadge met de gleuf voor het koord,
// 2 regels gegevens en een rood lampje (het signaal van de lezer aan de deur).
// Het beeldmerk neemt de tekstkleur over, zo werkt het op een lichte en een donkere achtergrond.
@Component({
  selector: 'app-logo',
  template: `
    <span class="logo">
      <svg [attr.width]="size()" [attr.height]="size()" viewBox="0 0 32 32" aria-hidden="true">
        <rect x="7" y="3" width="18" height="26" rx="3" fill="none" stroke="currentColor" stroke-width="2.5" />
        <rect x="12.5" y="7" width="7" height="2.5" rx="1.25" fill="currentColor" />
        <rect x="11" y="14" width="10" height="2.5" rx="1.25" fill="currentColor" />
        <rect x="11" y="18.5" width="6.5" height="2.5" rx="1.25" fill="currentColor" />
        <circle cx="20" cy="23.5" r="2" fill="var(--color-signal)" />
      </svg>
      @if (showName()) {
        <span class="name">Access<span class="desk">Desk</span></span>
      }
    </span>
  `,
  styles: [`
    .logo { display: inline-flex; align-items: center; gap: var(--space-2); }
    .name { font-weight: 700; font-size: 1.25rem; letter-spacing: -0.01em; }
    .desk { font-weight: 400; }
  `]
})
export class Logo {
  size = input(32);
  showName = input(true);
}
