// Een lijst uit de app downloaden als Excel-bestand (.xlsx), bv. de badgeowners die je op dat moment gefilterd hebt.
// Je krijgt dezelfde kolommen en dezelfde tekst als in de tabel op het scherm, als een werkblad met rijen en kolommen.
//
// Een .xlsx is geen gewoon tekstbestand: het is een zip-bestand met daarin enkele XML-bestanden (Office Open XML).
// We schrijven die XML-bestanden en de zip hier zelf, zonder extra pakket:
//   1. de XML van het werkblad (elke rij en elke cel),
//   2. de 4 kleine XML-bestanden die Excel nodig heeft om het werkblad te vinden,
//   3. de zip rond die bestanden (niet samengeperst, enkel verpakt).

// Elke rij is een object: de naam van de kolom en de waarde als tekst
type SheetRow = Record<string, string>;

// Tekens die in XML een eigen betekenis hebben (& < > ") worden vervangen, zo blijft het bestand altijd geldig
function escapeXml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// 1 cel: een waarde met enkel cijfers (bv. een badgenummer) is een getal, al de rest is tekst
function cell(value: string): string {
  if (/^[1-9][0-9]*$/.test(value)) {
    return '<c><v>' + value + '</v></c>';
  }
  return '<c t="inlineStr"><is><t>' + escapeXml(value) + '</t></is></c>';
}

// De XML van het werkblad: de eerste rij bevat de namen van de kolommen, daarna 1 rij per item
function sheetXml(rows: SheetRow[]): string {
  const columns = Object.keys(rows[0]);
  const lines = ['<row>' + columns.map(cell).join('') + '</row>'];
  for (const row of rows) {
    lines.push('<row>' + columns.map(column => cell(row[column])).join('') + '</row>');
  }
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    // Alle kolommen even breed, zodat de tekst leesbaar is zonder dat je zelf moet slepen
    '<cols><col min="1" max="' + columns.length + '" width="26" customWidth="1"/></cols>' +
    '<sheetData>' + lines.join('') + '</sheetData></worksheet>';
}

// De vaste bestanden van een .xlsx: welke soorten bestanden erin zitten en waar het werkblad staat
function workbookFiles(sheetName: string, rows: SheetRow[]) {
  const main = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
  const relations = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const packageRelations = 'http://schemas.openxmlformats.org/package/2006/relationships';
  const start = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  return [
    {
      name: '[Content_Types].xml',
      text: start + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
        '<Default Extension="xml" ContentType="application/xml"/>' +
        '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
        '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>' +
        '</Types>'
    },
    {
      name: '_rels/.rels',
      text: start + '<Relationships xmlns="' + packageRelations + '">' +
        '<Relationship Id="rId1" Type="' + relations + '/officeDocument" Target="xl/workbook.xml"/></Relationships>'
    },
    {
      name: 'xl/workbook.xml',
      text: start + '<workbook xmlns="' + main + '" xmlns:r="' + relations + '">' +
        '<sheets><sheet name="' + escapeXml(sheetName) + '" sheetId="1" r:id="rId1"/></sheets></workbook>'
    },
    {
      name: 'xl/_rels/workbook.xml.rels',
      text: start + '<Relationships xmlns="' + packageRelations + '">' +
        '<Relationship Id="rId1" Type="' + relations + '/worksheet" Target="worksheets/sheet1.xml"/></Relationships>'
    },
    { name: 'xl/worksheets/sheet1.xml', text: sheetXml(rows) }
  ];
}

// De controlesom (CRC-32) van een bestand: een zip bewaart ze bij elk bestand, zo ziet Excel dat niets beschadigd is
function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc = crc ^ byte;
    for (let bit = 0; bit < 8; bit++) {
      crc = (crc & 1) === 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1;
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

// Een rij getallen omzetten naar bytes: elk getal is 2 of 4 bytes lang, het kleinste byte eerst (zo wil een zip het)
function numbers(values: [number, number][]): Uint8Array {
  const view = new DataView(new ArrayBuffer(values.reduce((sum, value) => sum + value[1], 0)));
  let position = 0;
  for (const [value, size] of values) {
    if (size === 2) {
      view.setUint16(position, value, true);
    } else {
      view.setUint32(position, value, true);
    }
    position = position + size;
  }
  return new Uint8Array(view.buffer);
}

// De zip: eerst elk bestand met een kleine kop ervoor, daarna de inhoudstafel met de plaats van elk bestand,
// en helemaal op het einde 1 blokje dat zegt waar die inhoudstafel begint
export function buildXlsx(sheetName: string, rows: SheetRow[]): Uint8Array[] {
  const encoder = new TextEncoder();
  const parts: Uint8Array[] = [];
  const index: Uint8Array[] = [];
  let offset = 0;

  for (const file of workbookFiles(sheetName, rows)) {
    const name = encoder.encode(file.name);
    const data = encoder.encode(file.text);
    // Wat de kop en de inhoudstafel gemeen hebben: versie 20, tekst in UTF-8 (0x0800), niet samengeperst (0),
    // tijd 0 en datum 1 januari 1980 (33), de controlesom, 2 keer de grootte, de lengte van de naam en geen extra veld
    const shared: [number, number][] = [
      [20, 2], [0x0800, 2], [0, 2], [0, 2], [33, 2], [crc32(data), 4], [data.length, 4], [data.length, 4], [name.length, 2], [0, 2]
    ];
    const header = numbers([[0x04034b50, 4], ...shared]);
    parts.push(header, name, data);
    index.push(numbers([[0x02014b50, 4], [20, 2], ...shared, [0, 2], [0, 2], [0, 2], [0, 4], [offset, 4]]), name);
    offset = offset + header.length + name.length + data.length;
  }

  const indexSize = index.reduce((sum, part) => sum + part.length, 0);
  const count = index.length / 2;
  const end = numbers([[0x06054b50, 4], [0, 2], [0, 2], [count, 2], [count, 2], [indexSize, 4], [offset, 4], [0, 2]]);
  return [...parts, ...index, end];
}

// Bouwt het Excel-bestand en laat de browser het downloaden
export function downloadSheet(fileName: string, sheetName: string, rows: SheetRow[]) {
  const type = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  // Het bestand bestaat enkel in de browser: een tijdelijke link starten we zelf, daarna ruimen we ze op
  const url = URL.createObjectURL(new Blob(buildXlsx(sheetName, rows) as BlobPart[], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}
