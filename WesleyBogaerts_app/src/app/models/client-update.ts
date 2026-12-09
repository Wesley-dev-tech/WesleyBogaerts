// De body van PUT /clients/:id: alles van een nieuwe client, behalve het wachtwoord
export interface ClientUpdate {
  email: string;
  firstName: string;
  lastName: string;
  phone: string;
  companyId: number;
}
