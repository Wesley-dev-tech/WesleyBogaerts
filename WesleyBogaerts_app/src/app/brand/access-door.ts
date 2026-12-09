import { Component } from '@angular/core';

// Toegang in beeld in blueprintstijl: dunne lichtblauwe lijnen op marineblauw. Achteraan vult een raster met een
// zachte gloed de hele band. Vooraan staan rechts van het kader met de begroeting 2 even grote tekeningen die als
// geheel schalen, zodat nooit iets wordt afgesneden: 2 keer de plattegrond van een datacenter, waar badges door
// de gangen rijden en elke ruimte zacht oplicht als de badge passeert (lichtblauw: toegang, koraal: geen toegang).

const RIDE = 20;                                   // een badge doet 20 s over een gang
const FROM = 14, TO = 396;                         // de gangen lopen van x 14 tot 396
const LANES = [{ y: 97, start: -6 }, { y: 233, start: -16 }];   // 2 gangen, elk met een badge


function arrival(x: number, lane: number): string {
  const t = ((lane === 0 ? x - FROM : TO - x) / (TO - FROM)) * RIDE + LANES[lane].start;
  return `${(((t % RIDE) + RIDE) % RIDE - RIDE).toFixed(2)}s`;
}

// 2 zalen van 190 op 320 met 3 kolommen serverruimtes en 4 rijen: elke gang heeft ruimtes aan beide kanten.
// Elke ruimte krijgt 2 rijen rekken en een deur naar de gang met een lezer ernaast.
function plan() {
  const rows = [{ y: 17, h: 68, door: 85, lane: 0 }, { y: 109, h: 50, door: 109, lane: 0 },
    { y: 171, h: 50, door: 221, lane: 1 }, { y: 245, h: 68, door: 245, lane: 1 }];
  const out = { halls: '', walls: '', racks: '', doors: '', readers: '', rooms: [] as { d: string; deny: boolean; delay: string }[] };
  for (const hx of [5, 215]) {
    out.halls += `M${hx} 5h190v320h-190Z`;
    for (let c = 0; c < 3; c++) for (const r of rows) {
      const x = hx + 10 + c * 60, w = 52, cx = x + w / 2, room = `M${x} ${r.y}h${w}v${r.h}h${-w}Z`;
      out.walls += room;
      for (const f of [0.28, 0.6]) out.racks += `M${x + 8} ${r.y + r.h * f}h${w - 16}v5h${16 - w}Z`;
      out.doors += `M${cx - 8} ${r.door}h16`;
      out.readers += `M${cx + 13} ${r.door + (r.door === r.y ? -4 : 4)}h0`;
      out.rooms.push({ d: room, deny: out.rooms.length % 7 === 4, delay: arrival(cx, r.lane) });
    }
  }
  return out;
}

@Component({
  selector: 'app-access-door',
  template: `
    <div class="ad" aria-hidden="true">
      <svg class="ad-bg" viewBox="0 0 1600 400" preserveAspectRatio="xMidYMid slice">
        <defs>
          <pattern id="ad-grid" width="40" height="40" patternUnits="userSpaceOnUse"><path class="grid" d="M40 0H0V40" /></pattern>
          <radialGradient id="ad-wash" cx="1000" cy="200" r="900" gradientUnits="userSpaceOnUse">
            <stop offset="0" class="stop-line" stop-opacity="0.14" /><stop offset="1" class="stop-line" stop-opacity="0.03" />
          </radialGradient>
          <radialGradient id="ad-glow"><stop offset="0" class="stop-line" stop-opacity="0.5" /><stop offset="1" class="stop-line" stop-opacity="0" /></radialGradient>
        </defs>
        <rect class="base" width="1600" height="400" />
        <rect fill="url(#ad-wash)" width="1600" height="400" /><rect fill="url(#ad-grid)" width="1600" height="400" />
      </svg>
      <div class="ad-row">
        <!-- 2 keer dezelfde plattegrond naast elkaar: zalen, serverruimtes die oplichten, rekken, deuren, lezers en badges -->
        @for (copy of [0, 1]; track copy) {
          <div class="ad-cell"><svg viewBox="0 0 410 330">
            <path class="hall" [attr.d]="plan.halls" />
            <path class="lane" d="M0 97H410M0 233H410" />
            @for (r of plan.rooms; track $index) {
              <path [attr.class]="r.deny ? 'room deny' : 'room'" [attr.d]="r.d" [style.animation-delay]="r.delay" />
            }
            <path class="wall" [attr.d]="plan.walls" /><path class="rack" [attr.d]="plan.racks" />
            <path class="door" [attr.d]="plan.doors" /><path class="reader" [attr.d]="plan.readers" />
            @for (lane of lanes; track $index) {
              <g [attr.class]="'ad-badge b' + $index" [style.animation-delay]="lane.start + 's'">
                <circle fill="url(#ad-glow)" r="13" /><rect class="ad-card" x="-7" y="-5" width="14" height="10" rx="2" />
              </g>
            }
          </svg></div>
        }
      </div>
    </div>
  `,
  styles: [`
    .ad { position: relative; width: 100%; height: 100%; overflow: hidden; }
    .ad-bg { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
    /* Rechts van het kader: de 2 plattegronden even groot naast elkaar, met minstens 2rem en verder gelijke ruimte
       ervoor, ertussen en erna. Is de band te smal, dan krimpen ze allebei evenveel en blijven ze verticaal gecentreerd.
       De klassen beginnen met ad-, want Bootstrap heeft zelf al .row, .card en .badge. */
    .ad-row { position: absolute; top: var(--space-6); bottom: var(--space-6); left: calc(var(--space-6) + 26rem); right: 0;
      display: flex; justify-content: space-evenly; gap: var(--space-6); padding: 0 var(--space-6); }
    .ad-cell { height: 100%; aspect-ratio: 41 / 33; min-width: 0; flex: 0 1 auto; }
    .ad-cell svg { display: block; width: 100%; height: 100%; }
    /* Op gsm en tablet ligt het kader over de volle breedte: dan enkel het raster */
    @media (max-width: 1023.98px) { .ad-row { display: none; } }
    .base { fill: var(--color-header); } .stop-line { stop-color: var(--color-line); }
    .grid, .lane, .wall { fill: none; stroke: var(--color-line); stroke-width: 1; stroke-linecap: round; }
    .grid { stroke-width: 0.5; stroke-opacity: 0.1; }
    .lane { stroke-opacity: 0.25; stroke-dasharray: 4 6; } .wall { stroke-opacity: 0.5; }
    .hall { fill: var(--color-line); fill-opacity: 0.06; stroke: var(--color-line); stroke-width: 1.5; stroke-opacity: 0.6; stroke-linejoin: round; }
    .rack { fill: var(--color-line); fill-opacity: 0.12; stroke: var(--color-line); stroke-width: 0.6; stroke-opacity: 0.4; }
    .door { stroke: var(--color-surface); stroke-width: 2.5; stroke-opacity: 0.6; }
    .reader { stroke: var(--color-line); stroke-width: 3.5; stroke-linecap: round; }
    .ad-card { fill: var(--color-surface); }
    .room { fill: var(--color-line); opacity: 0; animation: grant 20s ease-out infinite; }
    .deny { fill: var(--color-accent); animation-name: deny; }
    .ad-badge { animation: 20s linear infinite; } .b0 { animation-name: ride0; } .b1 { animation-name: ride1; }
    /* De badge verschijnt aan het begin van de gang en verdwijnt aan het einde */
    @keyframes ride0 { 0% { transform: translate(14px, 97px); opacity: 0; } 4%, 96% { opacity: 1; } 100% { transform: translate(396px, 97px); opacity: 0; } }
    @keyframes ride1 { 0% { transform: translate(396px, 233px); opacity: 0; } 4%, 96% { opacity: 1; } 100% { transform: translate(14px, 233px); opacity: 0; } }
    /* De ruimte licht zacht op als de badge aan de deur is en dooft traag uit; geen toegang knippert 2 keer */
    @keyframes grant { 0% { opacity: 0; } 3% { opacity: 0.2; } 30%, 100% { opacity: 0; } }
    @keyframes deny { 0%, 6% { opacity: 0; } 2%, 8% { opacity: 0.28; } 14%, 100% { opacity: 0; } }
    /* Wie minder beweging wil, ziet een stilstaand beeld: de badges staan stil in de gang, geen ruimtes die oplichten */
    @media (prefers-reduced-motion: reduce) {
      .room, .ad-badge { animation: none; }
      .b0 { transform: translate(130px, 97px); } .b1 { transform: translate(300px, 233px); }
    }
  `]
})
export class AccessDoor {
  readonly plan = plan();
  readonly lanes = LANES;
}
