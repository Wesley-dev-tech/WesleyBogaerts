import { Company } from '../models/company';
import { Datacenter } from '../models/datacenter';
import { InfrastructureRow, InfrastructureTab, InfrastructureTabInfo } from '../models/infrastructure-row';

// De 4 lijsten van de pagina Infrastructuur in de volgorde van de tabbladen, met hun vaste teksten en kolommen
export const infrastructureTabs: InfrastructureTabInfo[] = [
  { key: 'datacenters', title: 'Datacenters', one: 'datacenter', many: 'datacenters', add: 'Nieuw datacenter',
    columns: ['Datacenter', 'Stad', 'Zalen', 'Serverruimtes'] },
  { key: 'halls', title: 'Zalen', one: 'zaal', many: 'zalen', add: 'Nieuwe zaal',
    columns: ['Zaal', 'Datacenter', 'Stad', 'Serverruimtes'] },
  { key: 'rooms', title: 'Serverruimtes', one: 'serverruimte', many: 'serverruimtes', add: 'Nieuwe serverruimte',
    columns: ['Serverruimte', 'Zaal', 'Datacenter', 'Company'] },
  { key: 'companies', title: 'Companies', one: 'company', many: 'companies', add: 'Nieuwe company',
    columns: ['Company', 'Serverruimtes'] },
];

// Alle rijen van 1 lijst maken. Elke rij zegt zelf waar ze bij hoort (zaal, datacenter, stad, company).
export function buildRows(tab: InfrastructureTab, datacenters: Datacenter[], companies: Company[]): InfrastructureRow[] {
  if (tab === 'datacenters') {
    return datacenters.map(item => {
      const rooms = item.halls.reduce((total, hall) => total + hall.rooms.length, 0);
      return {
        id: item.id, datacenterId: item.id,
        cells: [item.name, item.city, String(item.halls.length), String(rooms)]
      };
    });
  }
  if (tab === 'halls') {
    return datacenters.flatMap(item => item.halls.map(hall => ({
      id: hall.id, datacenterId: item.id,
      cells: [hall.name, item.name, item.city, String(hall.rooms.length)]
    })));
  }
  if (tab === 'rooms') {
    return datacenters.flatMap(item => item.halls.flatMap(hall => hall.rooms.map(room => ({
      id: room.id, datacenterId: item.id, cells: [room.name, hall.name, item.name, room.companyName]
    }))));
  }
  const rooms = datacenters.flatMap(item => item.halls).flatMap(hall => hall.rooms);
  return companies.map(company => ({
    id: company.id, datacenterId: null,
    cells: [company.name, String(rooms.filter(room => room.companyId === company.id).length)]
  }));
}
