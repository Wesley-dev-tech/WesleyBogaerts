import { BadgeType } from './own-badge';

// De body van PUT /badgeowners/:id (enkel NOC en superadmin)
export interface BadgeownerUpdate {
  email: string;
  firstName: string;
  lastName: string;
  phone: string;
  badgeNumber: string;
  type: BadgeType;
  validFrom: string;
  validUntil: string | null;
  blocked: boolean;
}
