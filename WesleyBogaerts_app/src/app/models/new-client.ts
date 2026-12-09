// De body van POST /clients
export interface NewClient {
  email: string;
  password: string;            // het startwachtwoord, minstens 8 tekens
  firstName: string;
  lastName: string;
  phone: string;
  companyId: number;
}
