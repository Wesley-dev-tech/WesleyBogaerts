// Een client met de naam van zijn company, zoals GET /clients hem terugstuurt
export interface Client {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  phone: string | null;        // null: geen telefoonnummer ingevuld
  companyId: number;
  companyName: string;
}
