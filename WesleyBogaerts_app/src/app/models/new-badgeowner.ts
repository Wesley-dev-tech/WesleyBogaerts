import { BadgeType } from './own-badge';

// De body van POST /badgeowners
export interface NewBadgeowner {
  email: string;
  password: string;                  // het wachtwoord, minstens 8 tekens
  firstName: string;
  lastName: string;
  phone: string;
  companyId: number | null;          // een client mag dit leeg laten: de API neemt zijn eigen company
  badgeNumber: string;               // tekst: letters en cijfers
  type: BadgeType;
  validFrom: string;
  validUntil: string | null;         // enkel bij een tijdelijke badge
  serverRoomIds: number[];
}
