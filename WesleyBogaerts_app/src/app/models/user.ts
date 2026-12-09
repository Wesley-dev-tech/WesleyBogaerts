import { OwnBadge } from './own-badge';

// De rollen uit de opdracht, zoals de API ze in de kolom role bewaart
export type Role = 'superadmin' | 'noc' | 'security' | 'client' | 'badgeowner';

// De ingelogde gebruiker, zoals GET /me hem terugstuurt
export interface User {
  id: number;
  email: string;
  role: Role;
  firstName: string;
  lastName: string;
  phone: string | null;        // null: geen telefoonnummer ingevuld
  avatar: string | null;       // bestandsnaam van de profielfoto, null: nog geen foto
  companyId: number | null;    // null: NOC, security en superadmin horen bij geen company
  companyName: string | null;
  badge?: OwnBadge | null;     // enkel bij een badgeowner: zijn eigen badge en serverruimtes
}
