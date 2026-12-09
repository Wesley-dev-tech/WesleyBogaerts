// De velden van het venster om iets toe te voegen op de pagina Infrastructuur.
// Elke soort gebruikt enkel haar eigen velden, de andere zijn verborgen.
export interface InfrastructureModel {
  name: string;
  city: string;
  datacenterId: string;
  hallId: string;
  companyId: string;
}
