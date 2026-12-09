// Een serverruimte op een badge, met de zaal en het datacenter waar ze ligt
export interface Room {
  id: number;
  name: string;
  hallName: string;
  datacenterName: string;
}
