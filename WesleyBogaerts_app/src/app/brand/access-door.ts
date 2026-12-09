import { Component } from '@angular/core';

// De toegang tot een serverruimte, zelf getekend: een gesloten deur in een donkere gang met een badgelezer ernaast.
// Beweging enkel met CSS, in een lus van 8 seconden: een hand houdt een badge tegen de lezer, het lampje springt
// van koraal naar lichtblauw, de deur draait open en licht uit de serverruimte valt op de vloer. Daarna gaat ze weer dicht.

// De vloer in perspectief: alle voegen lopen naar 1 punt achter de deur (VX, VY). De vloer begint op FLOOR.
const VX = 385, VY = 300, FLOOR = 470, BOTTOM = 600;

function floorJoints(): string {
  let d = '';
  const k = (BOTTOM - VY) / (FLOOR - VY);
  for (let x = -455; x <= 1225; x += 70) d += `M${x} ${FLOOR}L${(VX + (x - VX) * k).toFixed(1)} ${BOTTOM}`;
  for (const y of [478, 490, 508, 534, 570]) d += `M0 ${y}H800`;
  return d;
}

@Component({
  selector: 'app-access-door',
  template: `
    <svg viewBox="100 70 640 480" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="ad-room" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" class="stop-surface" stop-opacity="0.95" /><stop offset="1" class="stop-line" stop-opacity="0.75" />
        </linearGradient>
        <linearGradient id="ad-spill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" class="stop-line" stop-opacity="0.45" /><stop offset="1" class="stop-line" stop-opacity="0" />
        </linearGradient>
        <radialGradient id="ad-shade" cx="420" cy="300" r="420" gradientUnits="userSpaceOnUse">
          <stop offset="0.45" class="stop-ink" stop-opacity="0" /><stop offset="1" class="stop-ink" stop-opacity="0.8" />
        </radialGradient>
      </defs>

      <!-- De muur met panelen, een plint en de vloer. Getekend op 800 x 600, het beeld toont het middelste stuk. -->
      <rect class="wall" width="800" height="600" />
      <path class="seam" d="M110 0V462M200 0V462M570 0V462M680 0V462M0 60H800" />
      <rect class="base" y="462" width="800" height="8" />
      <rect class="floor" y="470" width="800" height="130" />
      <path class="joint" [attr.d]="joints" />

      <!-- Achter de deur: de verlichte serverruimte met 2 kasten -->
      <rect fill="url(#ad-room)" x="300" y="150" width="160" height="320" />
      <g class="racks">
        <rect x="356" y="214" width="42" height="256" /><rect x="408" y="214" width="42" height="256" />
      </g>
      <path class="rack-led" d="M362 232h8v3h-8zM362 252h8v3h-8zM362 290h8v3h-8zM414 240h8v3h-8zM414 272h8v3h-8zM414 318h8v3h-8z" />
      <path class="spill" fill="url(#ad-spill)" d="M300 470H460L540 600H190Z" />

      <!-- Het deurblad draait naar binnen rond de scharnieren links -->
      <g class="leaf">
        <rect class="door-base" x="300" y="150" width="160" height="320" />
        <rect class="door" x="300" y="150" width="160" height="320" />
        <rect class="plate" x="350" y="196" width="60" height="38" rx="3" />
        <path class="lock" d="M372 213v-4a8 8 0 0 1 16 0v4M368 213h24v14h-24z" />
        <path class="handle" d="M436 318h-26" />
        <rect class="handle-rose" x="432" y="308" width="10" height="34" rx="3" />
      </g>
      <rect class="frame" x="292" y="142" width="176" height="328" />

      <!-- De badgelezer met het lampje: koraal is dicht, lichtblauw is open -->
      <rect class="reader" x="516" y="254" width="48" height="104" rx="6" />
      <path class="reader-mark" d="M530 300a14 14 0 0 1 20 0M534 306a8 8 0 0 1 12 0" />
      <circle class="led-closed" cx="540" cy="272" r="6" />
      <circle class="led-open" cx="540" cy="272" r="6" />
      <circle class="ring" cx="540" cy="306" r="40" />

      <!-- De hand met de badge komt van rechts -->
      <g class="hand">
        <g transform="rotate(-8 540 330)">
          <path class="sleeve" d="M640 318H860V400H640Z" />
          <rect class="cuff" x="628" y="314" width="16" height="90" rx="3" />
          <path class="palm" d="M566 322C580 310 612 310 630 318V398C608 408 580 404 566 390Z" />
          <rect class="card" x="508" y="288" width="66" height="94" rx="5" />
          <path class="card-top" d="M508 293a5 5 0 0 1 5-5h56a5 5 0 0 1 5 5v9h-66z" />
          <rect class="card-photo" x="516" y="312" width="20" height="24" rx="2" />
          <path class="card-text" d="M542 316h22M542 326h16M516 348h44M516 358h30" />
          <rect class="thumb" x="556" y="338" width="50" height="18" rx="9" transform="rotate(-18 581 347)" />
        </g>
      </g>

      <rect fill="url(#ad-shade)" width="800" height="600" />
    </svg>
  `,
  styles: [`
    svg { width: 100%; height: 100%; display: block; }
    .stop-ink { stop-color: var(--color-ink); }
    .stop-line { stop-color: var(--color-line); }
    .stop-surface { stop-color: var(--color-surface); }
    .wall { fill: var(--color-header); }
    .seam, .joint { fill: none; stroke: var(--color-line); stroke-width: 1; stroke-opacity: 0.12; }
    .base { fill: var(--color-line); fill-opacity: 0.12; }
    .floor { fill: var(--color-line); fill-opacity: 0.05; }
    .joint { stroke-opacity: 0.1; }
    .racks { fill: var(--color-ink); fill-opacity: 0.85; }
    .rack-led { fill: var(--color-line); }
    .door-base { fill: var(--color-ink); }
    .door { fill: var(--color-line); fill-opacity: 0.16; stroke: var(--color-line); stroke-opacity: 0.4; stroke-width: 1; }
    .plate { fill: var(--color-surface); fill-opacity: 0.85; }
    .lock { fill: none; stroke: var(--color-ink); stroke-width: 3; stroke-linejoin: round; }
    .handle { stroke: var(--color-line); stroke-width: 6; stroke-linecap: round; stroke-opacity: 0.8; }
    .handle-rose { fill: var(--color-line); fill-opacity: 0.5; }
    .frame { fill: none; stroke: var(--color-line); stroke-width: 6; stroke-opacity: 0.35; }
    .reader { fill: var(--color-ink); stroke: var(--color-line); stroke-width: 2; stroke-opacity: 0.5; }
    .reader-mark { fill: none; stroke: var(--color-line); stroke-width: 2.5; stroke-linecap: round; stroke-opacity: 0.6; }
    .led-closed { fill: var(--color-accent); }
    .led-open { fill: var(--color-line); opacity: 0; }
    .ring { fill: none; stroke: var(--color-line); stroke-width: 2; opacity: 0; }
    .sleeve { fill: var(--color-line); fill-opacity: 0.22; }
    .cuff { fill: var(--color-line); fill-opacity: 0.4; }
    .palm, .thumb { fill: var(--color-line); stroke: var(--color-ink); stroke-width: 2; }
    .card { fill: var(--color-surface); }
    .card-top { fill: var(--color-ink); }
    .card-photo { fill: var(--color-line); }
    .card-text { stroke: var(--color-ink); stroke-width: 3; stroke-opacity: 0.45; stroke-linecap: round; }
    .spill { opacity: 0; }

    /* 1 lus van 8 s: de hand komt (1 tot 2.4 s), het lampje springt om (2.6 s), de hand gaat weg en
       de deur draait open (3 tot 4 s), blijft open tot 6.2 s en valt dicht; daarna springt het lampje terug */
    .hand, .leaf, .led-open, .ring, .spill { animation: 8s ease-in-out infinite; }
    .hand { animation-name: hand; }
    .leaf { transform-box: view-box; transform-origin: 300px 310px; animation-name: leaf; }
    .led-open { animation-name: led; animation-timing-function: steps(1, end); }
    .ring { transform-box: fill-box; transform-origin: center; animation-name: ring; animation-timing-function: ease-out; }
    .spill { animation-name: spill; }
    @keyframes hand {
      0%, 12% { transform: translate(320px, 60px); opacity: 0; }
      16% { opacity: 1; }
      30%, 38% { transform: translate(0, 0); }
      52% { opacity: 1; }
      56%, 100% { transform: translate(320px, 60px); opacity: 0; }
    }
    @keyframes led { 0% { opacity: 0; } 32% { opacity: 1; } 92% { opacity: 0; } }
    @keyframes ring { 0%, 31% { transform: scale(0.5); opacity: 0; } 33% { opacity: 0.8; } 44%, 100% { transform: scale(1.5); opacity: 0; } }
    @keyframes leaf {
      0%, 38% { transform: scaleX(1); }
      50%, 77% { transform: scaleX(0.28); }
      90%, 100% { transform: scaleX(1); }
    }
    @keyframes spill { 0%, 38% { opacity: 0; } 50%, 77% { opacity: 1; } 90%, 100% { opacity: 0; } }

    /* Wie minder beweging wil, ziet een stilstaand beeld: de deur dicht, het lampje koraal en geen hand */
    @media (prefers-reduced-motion: reduce) {
      .hand, .leaf, .led-open, .ring, .spill { animation: none; }
      .hand { opacity: 0; }
    }
  `]
})
export class AccessDoor {
  readonly joints = floorJoints();
}
