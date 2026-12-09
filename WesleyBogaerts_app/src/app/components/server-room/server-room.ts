import { Component } from '@angular/core';
import { AISLE, hall, rackRow } from '../../services/server-room-art';

// Het beeld op de loginpagina: een gang in een datacenter, zelf getekend. De paden (kasten, servers, lampjes,
// vloer en plafond) worden berekend in services/server-room-art.ts. Dit component zet ze in 1 SVG.
// Beweging enkel met CSS: de lampjes knipperen elk in hun eigen ritme en een zachte gloed schuift over de vloer.
@Component({
  selector: 'app-server-room',
  template: `
    <svg viewBox="0 0 600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <radialGradient id="sr-end" cx="300" cy="360" r="260" gradientUnits="userSpaceOnUse">
          <stop offset="0" class="stop-line" stop-opacity="0.22" /><stop offset="1" class="stop-line" stop-opacity="0" />
        </radialGradient>
        <radialGradient id="sr-glow">
          <stop offset="0" class="stop-line" stop-opacity="0.45" /><stop offset="1" class="stop-line" stop-opacity="0" />
        </radialGradient>
        <!-- Rond het logo in het midden en aan de randen wordt het beeld donkerder -->
        <radialGradient id="sr-shade" cx="300" cy="450" r="520" gradientUnits="userSpaceOnUse">
          <stop offset="0" class="stop-ink" stop-opacity="0.4" /><stop offset="0.35" class="stop-ink" stop-opacity="0.15" />
          <stop offset="1" class="stop-ink" stop-opacity="0.85" />
        </radialGradient>
      </defs>

      <rect class="room" width="600" height="900" />
      <rect fill="url(#sr-end)" width="600" height="900" />
      <path class="lamp" [attr.d]="hall.lamps" />
      <path class="door" [attr.d]="hall.door" />
      <path class="tray" [attr.d]="hall.trays" />

      <!-- De glanzende vloer. Voor 1 rij kasten is de spiegeling in de vloer op het scherm een schuine spiegeling. -->
      <path class="glare" [attr.d]="hall.glare" />
      <use href="#sr-left" class="mirror" transform="matrix(1 -2.6667 0 -1 0 1520)" />
      <use href="#sr-right" class="mirror" transform="matrix(1 2.6667 0 -1 0 -80)" />
      <path class="tile" [attr.d]="hall.tiles" />
      <ellipse class="sweep" fill="url(#sr-glow)" cx="300" cy="574" rx="170" ry="70" />
      @for (row of rows; track row.id) {
        <g [attr.id]="row.id">
          <path class="rack" [attr.d]="row.racks" />
          <path class="server" [attr.d]="row.servers" />
          @for (d of row.leds; track $index) {
            <path [attr.class]="'led b' + $index" [attr.d]="d" />
          }
        </g>
      }
      <rect fill="url(#sr-shade)" width="600" height="900" />
    </svg>
  `,
  styles: [`
    svg { width: 100%; height: 100%; display: block; }
    .room { fill: var(--color-ink); }
    .stop-line { stop-color: var(--color-line); }
    .stop-ink { stop-color: var(--color-ink); }
    /* De plafondlampen zoemen zacht: ze worden traag feller en weer zwakker */
    .lamp { fill: var(--color-line); fill-opacity: 0.5; animation: hum 4s ease-in-out infinite; }
    @keyframes hum { 50% { fill-opacity: 0.85; } }
    .door { fill: var(--color-line); fill-opacity: 0.22; }
    .glare { fill: var(--color-line); fill-opacity: 0.1; }
    .tray, .tile { fill: none; stroke: var(--color-line); stroke-width: 0.6; stroke-opacity: 0.22; }
    .tile { stroke-opacity: 0.12; }
    .mirror { opacity: 0.14; }
    .rack { fill: var(--color-line); fill-opacity: 0.07; stroke: var(--color-line); stroke-opacity: 0.25; stroke-width: 0.6; }
    .server { fill: var(--color-line); fill-opacity: 0.09; }
    .led { fill: var(--color-line); opacity: 0.8; }
    .b7 { fill: var(--color-accent); }

    /* Een lampje licht kort op en dimt dan weer; elke groep met een eigen ritme en vertraging */
    .b1, .b2, .b3, .b4, .b5, .b6, .b7 { animation: blink 3s ease-in-out infinite; }
    .b1 { animation-duration: 1.9s; }
    .b2 { animation-duration: 2.7s; animation-delay: -0.8s; }
    .b3 { animation-duration: 3.4s; animation-delay: -2.1s; }
    .b4 { animation-duration: 4.3s; animation-delay: -1.3s; }
    .b5 { animation-duration: 5.1s; animation-delay: -3.7s; }
    .b6 { animation-duration: 6.6s; animation-delay: -4.4s; }
    .b7 { animation-duration: 4.8s; animation-delay: -1.9s; }
    @keyframes blink { 0%, 40%, 100% { opacity: 0.1; } 15%, 25% { opacity: 1; } }

    /* De gloed vertrekt achteraan in de gang en komt naar voren. Schalen vanuit het verdwijnpunt
       is in dit perspectief hetzelfde als bewegen over de vloer. */
    .sweep { opacity: 0; transform-box: view-box; transform-origin: 300px 360px; animation: sweep 7s cubic-bezier(0.4, 0, 0.8, 0.6) -1s infinite; }
    @keyframes sweep { 0% { opacity: 0.4; transform: scale(0.15); } 6%, 85% { opacity: 1; } 100% { opacity: 0; transform: scale(2.2); } }

    /* Wie minder beweging wil, ziet een stilstaand beeld */
    @media (prefers-reduced-motion: reduce) { .b1, .b2, .b3, .b4, .b5, .b6, .b7, .sweep, .lamp { animation: none; } }
  `]
})
export class ServerRoom {
  rows = [rackRow(-AISLE, 'sr-left'), rackRow(AISLE, 'sr-right')];
  hall = hall();
}
