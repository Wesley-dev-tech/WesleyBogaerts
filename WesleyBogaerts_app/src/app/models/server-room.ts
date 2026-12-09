// Een serverruimte uit GET /server-rooms, met de company die ze huurt
export interface ServerRoom {
  id: number;
  name: string;
  companyId: number;
  hallName: string;
  datacenterName: string;
}
