// De velden van het formulier, als tekst zoals de invoervelden ze geven (company wordt pas bij het opslaan een getal)
export interface ClientModel {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  companyId: string;
  password: string;   // enkel bij een nieuwe client
}
