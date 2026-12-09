import { Hall } from './hall';

// De 4 lijsten van de pagina Infrastructuur
export type InfrastructureTab = 'datacenters' | 'halls' | 'rooms' | 'companies';

// De vaste teksten van 1 lijst: de titel, het woord voor het aantal, de knop om toe te voegen en de kolommen
export interface InfrastructureTabInfo {
  key: InfrastructureTab;
  title: string;
  one: string;
  many: string;
  add: string;
  columns: string[];
}

// 1 rij in de tabel: de tekst per kolom, en wat nodig is om te filteren en te verwijderen
export interface InfrastructureRow {
  id: number;
  cells: string[];
  datacenterId: number | null;   // het datacenter van de rij (null bij een company)
  hall: Hall | null;             // de zaal van de rij (enkel bij een zaal of een serverruimte)
}
