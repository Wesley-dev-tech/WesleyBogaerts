import { HallServerRoom } from './hall-server-room';

// Een zaal in een datacenter, met haar serverruimtes (uit GET /datacenters)
export interface Hall {
  id: number;
  datacenterId: number;
  name: string;
  rooms: HallServerRoom[];
}
