// Een client met de naam van zijn company, zoals GET /clients hem terugstuurt
export interface Client {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  phone: string;
  companyId: number;
  companyName: string;
}
