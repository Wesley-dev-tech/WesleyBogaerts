import { BadgeStatus, BadgeType } from './own-badge';

// Een badgeowner met zijn badge, zoals GET /badgeowners hem terugstuurt
export interface Badgeowner {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  companyId: number;
  companyName: string;
  badgeId: number;
  badgeNumber: string;                // tekst: letters en cijfers
  type: BadgeType;
  validFrom: string;                 // JJJJ-MM-DD
  validUntil: string | null;         // null: langdurige badge zonder einddatum
  blocked: number;                   // 0 of 1: MySQL bewaart true en false als getal
  status: BadgeStatus;               // berekend door de API
}
