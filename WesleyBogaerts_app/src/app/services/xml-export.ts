// Een lijst uit de app downloaden als XML-bestand dat je opent als spreadsheet, bv. de badgeowners die je op dat
// moment gefilterd hebt. Het bestand is een "XML Spreadsheet" (SpreadsheetML): Excel en LibreOffice Calc openen
// het als een werkblad met kolommen en rijen, je moet niets importeren.
// Elke rij is een object: de naam van de kolom en de waarde als tekst. De eerste rij van het werkblad
// bevat de namen van de kolommen.

// Tekens die in XML een eigen betekenis hebben (& < > ") worden vervangen, zo blijft het bestand altijd geldig
function escapeXml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// 1 rij van het werkblad: elke waarde in een eigen cel
function sheetRow(values: string[]): string {
  const cells = values.map(value => '<Cell><Data ss:Type="String">' + escapeXml(value) + '</Data></Cell>');
  return '      <Row>' + cells.join('') + '</Row>';
}

export function downloadXml(fileName: string, sheetName: string, rows: Record<string, string>[]) {
  const columns = Object.keys(rows[0]);
  const lines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    // Deze regel zegt aan Windows dat Excel het bestand moet openen
    '<?mso-application progid="Excel.Sheet"?>',
    '<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">',
    '  <Worksheet ss:Name="' + escapeXml(sheetName) + '">',
    '    <Table>',
    sheetRow(columns)
  ];
  for (const row of rows) {
    lines.push(sheetRow(columns.map(column => row[column])));
  }
  lines.push('    </Table>', '  </Worksheet>', '</Workbook>');

  // Het bestand bestaat enkel in de browser: een tijdelijke link starten we zelf, daarna ruimen we ze op
  const url = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'application/xml' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}
