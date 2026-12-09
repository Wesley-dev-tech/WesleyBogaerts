import { Component } from '@angular/core';

// Een gang in een datacenter, zelf getekend: 2 rijen serverkasten, een glanzende tegelvloer en
// lampen aan het plafond. Beweging enkel met CSS: de lampjes in de kasten knipperen elk in hun eigen
// ritme en een zachte gloed schuift traag over de vloer. Het blijft donker, zodat een licht logo erop leesbaar is.

// Perspectief met 1 verdwijnpunt (VX, VY): een punt in de gang (x opzij, y omhoog, z diepte, in meter)
// komt op het scherm op (VX + F * x / z, VY - F * y / z). Het oog staat op y = 0.
const VX = 300, VY = 360, F = 267;
const FLOOR = -1.6, CEILING = 1.5;   // hoogte van vloer en plafond
const AISLE = 1.2;                   // de kasten staan 1.2 m links en rechts van het midden
const RACK = 0.6, RACKS = 14;        // breedte van 1 kast en aantal kasten per rij
const END = 11;                      // de muur op het einde van de gang

type Point = [number, number, number];

// Een lijn (2 punten) of een vlak (meer punten) als stukje SVG-pad
function shape(...points: Point[]): string {
  const xy = points.map(([x, y, z]) => `${(VX + (F * x) / z).toFixed(1)} ${(VY - (F * y) / z).toFixed(1)}`);
  return 'M' + xy.join('L') + (points.length > 2 ? 'Z' : '');
}
// Een rechthoek op de voorkant van een rij kasten (x vast) of op vloer en plafond (y vast)
const onWall = (x: number, y1: number, y2: number, z1: number, z2: number) =>
  shape([x, y1, z1], [x, y2, z1], [x, y2, z2], [x, y1, z2]);
const flat = (y: number, x1: number, x2: number, z1: number, z2: number) =>
  shape([x1, y, z1], [x2, y, z1], [x2, y, z2], [x1, y, z2]);

// Vaste "toeval" tussen 0 en 1: elke keer hetzelfde beeld
function chance(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

// 1 rij kasten: de deuren, de servers erin en de lampjes, verdeeld over 8 groepen.
// Groep 0 brandt vast, groep 1 tot 6 knipperen elk anders, groep 7 is koraal (een melding).
function rackRow(x: number, id: string) {
  const row = { id, racks: '', servers: '', leds: ['', '', '', '', '', '', '', ''] };
  for (let r = 0; r < RACKS; r++) {
    const z1 = 1 + r * RACK + 0.02, z2 = z1 + RACK - 0.04;
    row.racks += onWall(x, FLOOR + 0.04, 0.62, z1, z2);
    const full = 0.45 + chance(r * 7 + x) * 0.5;   // hoe vol deze kast zit
    for (let u = 0; u < 20; u++) {
      const n = r * 40 + u + (x > 0 ? 1000 : 0), y = -1.45 + u * 0.1;
      if (chance(n) > full) continue;
      row.servers += onWall(x, y, y + 0.08, z1 + 0.04, z2 - 0.04);
      const pick = chance(n + 0.5);
      const group = pick < 0.02 ? 7 : pick < 0.4 ? 0 : 1 + Math.floor(chance(n + 0.7) * 6);
      row.leds[group] += onWall(x, y + 0.028, y + 0.052, z1 + 0.07, z1 + 0.1);
      if (chance(n + 0.9) < 0.5) {
        row.leds[1 + Math.floor(chance(n + 0.3) * 6)] += onWall(x, y + 0.028, y + 0.052, z1 + 0.13, z1 + 0.16);
      }
    }
  }
  return row;
}

// De rest van de gang: tegels van 60 cm, plafondlampen en hun spiegeling in de vloer,
// kabelgoten boven de kasten (2 rails met sporten) en een verlichte deur op het einde
function hall() {
  const parts = { tiles: '', lamps: '', glare: '', trays: '', door: '' };
  for (let x = -AISLE; x <= AISLE + 0.01; x += RACK) parts.tiles += shape([x, FLOOR, 0.5], [x, FLOOR, END]);
  for (let z = 1.2; z < END; z += RACK) parts.tiles += shape([-AISLE, FLOOR, z], [AISLE, FLOOR, z]);
  for (let z = 1.6; z < END; z += 1.2) {
    parts.lamps += flat(CEILING, -0.55, 0.55, z, z + 0.22);
    parts.glare += flat(2 * FLOOR - CEILING, -0.55, 0.55, z, z + 0.22);
  }
  for (const s of [-1, 1]) {
    parts.trays += shape([s * 0.7, 0.95, 1], [s * 0.7, 0.95, END]) + shape([s * 1.15, 0.95, 1], [s * 1.15, 0.95, END]);
    for (let z = 1; z < END; z += 0.3) parts.trays += shape([s * 0.7, 0.95, z], [s * 1.15, 0.95, z]);
  }
  parts.door = shape([-0.45, FLOOR, END], [0.45, FLOOR, END], [0.45, 0.5, END], [-0.45, 0.5, END]);
  return parts;
}

// De component zet de berekende paden in 1 SVG; de beweging staat in de styles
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
