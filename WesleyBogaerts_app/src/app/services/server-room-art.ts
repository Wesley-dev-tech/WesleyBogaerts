// De berekening van het beeld op de loginpagina (components/server-room/server-room.ts toont het).
// Gewone functies (zoals badge-format.ts): geen service nodig. Ze geven tekst terug, namelijk SVG-paden.
// Het beeld is een gang in een datacenter: 2 rijen serverkasten, een glanzende tegelvloer en lampen aan het plafond.

// Perspectief met 1 verdwijnpunt (VX, VY): een punt in de gang (x opzij, y omhoog, z diepte, in meter)
// komt op het scherm op (VX + F * x / z, VY - F * y / z). Het oog staat op y = 0.
const VX = 300, VY = 360, F = 267;
const FLOOR = -1.6, CEILING = 1.5;   // hoogte van vloer en plafond
export const AISLE = 1.2;            // de kasten staan 1.2 m links en rechts van het midden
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
export function rackRow(x: number, id: string) {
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
export function hall() {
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
