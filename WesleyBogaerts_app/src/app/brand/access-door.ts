import { Component } from '@angular/core';

// Toegang in beeld in blueprintstijl: dunne lichtblauwe lijnen op marineblauw. Achteraan vult een raster met een
// zachte gloed de hele band. Vooraan staan rechts van het kader met de begroeting 2 even grote tekeningen die als
// geheel schalen, zodat nooit iets wordt afgesneden: de kaart van Belgie met een netwerk als neuronen
// (cellen, axonen en dendrieten) en de plattegrond van een datacenter, waar 2 badges door de gangen rijden en
// elke ruimte zacht oplicht als de badge passeert (lichtblauw: toegang, koraal: geen toegang).

const RIDE = 20;                                   // een badge doet 20 s over een gang
const FROM = 14, TO = 396;                         // de gangen lopen van x 14 tot 396
const LANES = [{ y: 97, start: -6 }, { y: 233, start: -16 }];   // 2 gangen, elk met een badge

type Point = [number, number];

// Lengte- en breedtegraad naar de kaart: 1 graad breedte is in Belgie ongeveer 1.57 keer 1 graad lengte
const geo = ([lon, lat]: Point): Point => [12 + (lon - 2.54) * 100, 8 + (51.5 - lat) * 157];
const BELGIUM: Point[] = [
  [2.54, 51.09], [3.36, 51.37], [3.8, 51.2], [4.24, 51.37], [4.55, 51.48], [5.0, 51.47], [5.1, 51.43], [5.24, 51.26],
  [5.82, 51.17], [5.69, 50.85], [5.68, 50.76], [6.02, 50.75], [6.27, 50.62], [6.4, 50.32], [6.12, 50.13], [5.75, 50.06],
  [5.86, 49.73], [5.9, 49.5], [5.47, 49.5], [5.07, 49.78], [4.87, 49.8], [4.85, 50.14], [4.6, 49.98], [4.23, 49.96],
  [4.11, 50.3], [3.68, 50.41], [3.17, 50.62], [3.22, 50.75], [2.95, 50.77], [2.87, 50.7], [2.63, 50.82],
];
const dist = (p: Point, list: Point[]) => Math.min(...list.map(q => Math.hypot(p[0] - q[0], p[1] - q[1])));
// Kruisen de lijnstukken ab en cd elkaar?
function cross(a: Point, b: Point, c: Point, d: Point): boolean {
  const side = (p: Point, q: Point, r: Point) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
  return side(a, b, c) !== side(a, b, d) && side(c, d, a) !== side(c, d, b);
}
// Een licht gebogen lijn van a naar b: het controlepunt ligt een deel (bend) van de lengte opzij van het midden
const control = (a: Point, b: Point, bend: number): Point => [(a[0] + b[0]) / 2 - (b[1] - a[1]) * bend, (a[1] + b[1]) / 2 + (b[0] - a[0]) * bend];
function curve(a: Point, b: Point, bend: number): string {
  const [mx, my] = control(a, b, bend);
  return `M${a[0].toFixed(1)} ${a[1].toFixed(1)}Q${mx.toFixed(1)} ${my.toFixed(1)} ${b[0].toFixed(1)} ${b[1].toFixed(1)}`;
}

// Vaste "toeval" tussen 0 en 1: elke keer hetzelfde beeld
const chance = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
// Ligt een punt binnen de omtrek? (een straal naar rechts snijdt de rand een oneven aantal keer)
function inside([x, y]: Point, poly: Point[]): boolean {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [[xi, yi], [xj, yj]] = [poly[i], poly[j]];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

// Het netwerk als neuronen. 10 cellichamen liggen gelijkmatig over het land, minstens 22 binnen de grens: telkens het
// punt dat het verst van de vorige ligt. Naburige cellen krijgen een gebogen axon, de kortste eerst en enkel als het
// geen ander axon kruist en de bocht ruim binnen de grens blijft. Elke cel krijgt 3 tot 5 korte gebogen dendrieten weg van haar axonen, met een bolletje.
function network() {
  const shape = BELGIUM.map(geo), spots: Point[] = [], cells: Point[] = [], axons: number[][] = [];
  const fits = (p: Point, m: number) => [0, 1, 2, 3, 4, 5, 6, 7].every(k => inside([p[0] + m * Math.cos(k * 0.785), p[1] + m * Math.sin(k * 0.785)], shape));
  for (let x = 0; x < 410; x += 6) for (let y = 0; y < 330; y += 6) if (fits([x, y], 22)) spots.push([x, y]);
  cells.push(spots[Math.floor(spots.length / 2)]);
  while (cells.length < 10) cells.push(spots.reduce((a, b) => (dist(b, cells) > dist(a, cells) ? b : a)));
  const pairs = cells.flatMap((a, i) => cells.map((b, j): [number, number] => [i, j]).filter(([, j]) => j > i));
  const len = ([i, j]: [number, number]) => Math.hypot(cells[i][0] - cells[j][0], cells[i][1] - cells[j][1]);
  const onCurve = ([a, b]: Point[], m: Point, t: number): Point => [0, 1].map(k => (1 - t) ** 2 * a[k] + 2 * (1 - t) * t * m[k] + t * t * b[k]) as Point;
  for (const [i, j] of pairs.sort((a, b) => len(a) - len(b))) {
    const free = axons.every(f => f.includes(i) || f.includes(j) || !cross(cells[i], cells[j], cells[f[0]], cells[f[1]]));
    const bend = [-0.1, 0.1].find(b => [0.2, 0.35, 0.5, 0.65, 0.8].every(t => fits(onCurve([cells[i], cells[j]], control(cells[i], cells[j], b), t), 8)));
    if (len([i, j]) < 125 && free && bend !== undefined) axons.push([i, j, bend]);
  }
  let dendrites = '', tips = '';
  const ends: Point[] = [];
  cells.forEach((c, i) => {
    const away = axons.filter(e => e.includes(i)).map(e => cells[e[0] === i ? e[1] : e[0]]).map(([x, y]) => Math.atan2(y - c[1], x - c[0]));
    let made = 0;
    for (let k = 0; k < 24 && made < 5; k++) {
      const a = i * 0.9 + k * 0.262, r = 17 + chance(i * 12 + k) * 9, tip: Point = [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)];
      const clear = away.every(b => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) > 0.55);
      if (clear && fits(tip, 6) && dist(tip, cells.filter(q => q !== c)) > 30 && (ends.length === 0 || dist(tip, ends) > 12)) {
        dendrites += curve(c, tip, k % 2 ? 0.2 : -0.2);
        tips += `M${tip[0].toFixed(1)} ${tip[1].toFixed(1)}h0`;
        ends.push(tip);
        made++;
      }
    }
  });
  return {
    outline: 'M' + shape.map(p => p.map(n => n.toFixed(1)).join(' ')).join('L') + 'Z', dendrites, tips,
    cells: cells.map(([x, y], i) => ({ x, y, delay: `${(-chance(i + 0.8) * 7).toFixed(2)}s` })),
    axons: axons.map(([i, j, bend], k) => ({ d: curve(cells[i], cells[j], bend), delay: `${(-chance(k + 0.3) * 6).toFixed(2)}s` })),
  };
}

// Wanneer de badge op een gang langs x komt, als negatieve vertraging binnen de rit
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
        <!-- De kaart van Belgie met het netwerk -->
        <div class="ad-cell"><svg viewBox="0 0 410 330">
          <path class="country" [attr.d]="net.outline" />
          @for (a of net.axons; track $index) {
            <path class="axon" [attr.d]="a.d" /><path class="spark" pathLength="100" [attr.d]="a.d" [style.animation-delay]="a.delay" />
          }
          <path class="dendrite" [attr.d]="net.dendrites" /><path class="tip" [attr.d]="net.tips" />
          @for (c of net.cells; track $index) {
            <circle class="halo" fill="url(#ad-glow)" r="15" [attr.cx]="c.x" [attr.cy]="c.y" [style.animation-delay]="c.delay" />
            <circle class="cell" r="5" [attr.cx]="c.x" [attr.cy]="c.y" />
          }
        </svg></div>
        <!-- De plattegrond: zalen, serverruimtes die oplichten, rekken, deuren, lezers en 2 badges -->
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
      </div>
    </div>
  `,
  styles: [`
    .ad { position: relative; width: 100%; height: 100%; overflow: hidden; }
    .ad-bg { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
    /* Rechts van het kader: kaart en plattegrond even groot naast elkaar, met minstens 2rem en verder gelijke ruimte
       ervoor, ertussen en erna. Is de band te smal, dan krimpen ze allebei evenveel en blijven ze verticaal gecentreerd.
       De klassen beginnen met ad-, want Bootstrap heeft zelf al .row, .card en .badge. */
    .ad-row { position: absolute; top: var(--space-6); bottom: var(--space-6); left: calc(var(--space-6) + 26rem); right: 0;
      display: flex; justify-content: space-evenly; gap: var(--space-6); padding: 0 var(--space-6); }
    .ad-cell { height: 100%; aspect-ratio: 41 / 33; min-width: 0; flex: 0 1 auto; }
    .ad-cell svg { display: block; width: 100%; height: 100%; }
    /* Op gsm en tablet ligt het kader over de volle breedte: dan enkel het raster */
    @media (max-width: 1023.98px) { .ad-row { display: none; } }
    .base { fill: var(--color-header); } .stop-line { stop-color: var(--color-line); }
    .grid, .axon, .dendrite, .lane, .wall { fill: none; stroke: var(--color-line); stroke-width: 1; stroke-linecap: round; }
    .grid { stroke-width: 0.5; stroke-opacity: 0.1; } .axon { stroke-width: 1.8; stroke-opacity: 0.5; } .dendrite { stroke-opacity: 0.45; }
    .lane { stroke-opacity: 0.25; stroke-dasharray: 4 6; } .wall { stroke-opacity: 0.5; }
    .country, .hall { fill: var(--color-line); fill-opacity: 0.06; stroke: var(--color-line); stroke-width: 1.5; stroke-opacity: 0.6; stroke-linejoin: round; }
    .rack { fill: var(--color-line); fill-opacity: 0.12; stroke: var(--color-line); stroke-width: 0.6; stroke-opacity: 0.4; }
    .door { stroke: var(--color-surface); stroke-width: 2.5; stroke-opacity: 0.6; }
    .reader { stroke: var(--color-line); stroke-width: 3.5; stroke-linecap: round; }
    .cell, .ad-card { fill: var(--color-surface); }
    .tip { stroke: var(--color-line); stroke-width: 4.5; stroke-linecap: round; stroke-opacity: 0.7; }
    /* Een zacht lichtpuntje reist langs het axon van cel naar cel, de cellen gloeien traag op en af */
    .spark { fill: none; stroke: var(--color-surface); stroke-width: 4; stroke-linecap: round; stroke-opacity: 0.55;
      stroke-dasharray: 0 100; animation: spark 6s ease-in-out infinite; }
    .halo { opacity: 0.4; animation: halo 7s ease-in-out infinite; }
    .room { fill: var(--color-line); opacity: 0; animation: grant 20s ease-out infinite; }
    .deny { fill: var(--color-accent); animation-name: deny; }
    .ad-badge { animation: 20s linear infinite; } .b0 { animation-name: ride0; } .b1 { animation-name: ride1; }
    @keyframes spark { 0% { stroke-dashoffset: 100; opacity: 0; } 15%, 85% { opacity: 1; } 100% { stroke-dashoffset: 0; opacity: 0; } }
    @keyframes halo { 0%, 100% { opacity: 0.25; } 50% { opacity: 0.6; } }
    /* De badge verschijnt aan het begin van de gang en verdwijnt aan het einde */
    @keyframes ride0 { 0% { transform: translate(14px, 97px); opacity: 0; } 4%, 96% { opacity: 1; } 100% { transform: translate(396px, 97px); opacity: 0; } }
    @keyframes ride1 { 0% { transform: translate(396px, 233px); opacity: 0; } 4%, 96% { opacity: 1; } 100% { transform: translate(14px, 233px); opacity: 0; } }
    /* De ruimte licht zacht op als de badge aan de deur is en dooft traag uit; geen toegang knippert 2 keer */
    @keyframes grant { 0% { opacity: 0; } 3% { opacity: 0.2; } 30%, 100% { opacity: 0; } }
    @keyframes deny { 0%, 6% { opacity: 0; } 2%, 8% { opacity: 0.28; } 14%, 100% { opacity: 0; } }
    /* Wie minder beweging wil, ziet een stilstaand beeld: de badges staan stil in de gang, geen pulsen */
    @media (prefers-reduced-motion: reduce) {
      .spark, .halo, .room, .ad-badge { animation: none; }
      .spark { opacity: 0; }
      .b0 { transform: translate(130px, 97px); } .b1 { transform: translate(300px, 233px); }
    }
  `]
})
export class AccessDoor {
  readonly net = network();
  readonly plan = plan();
  readonly lanes = LANES;
}
