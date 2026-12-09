import { Hall } from './hall';

// Een datacenter met zijn zalen, zoals GET /datacenters het terugstuurt
export interface Datacenter {
  id: number;
  name: string;
  city: string;
  halls: Hall[];
}
