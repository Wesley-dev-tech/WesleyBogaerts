// Een serverruimte in een zaal, met de company die ze huurt (uit GET /datacenters)
export interface HallServerRoom {
  id: number;
  hallId: number;
  name: string;
  companyId: number;
  companyName: string;
}
