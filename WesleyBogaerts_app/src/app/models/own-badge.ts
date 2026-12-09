import { Room } from './room';

// De status die de API berekent (Nederlands, zo toont de app ze ook)
export type BadgeStatus = 'Actief' | 'Nog niet geldig' | 'Verlopen' | 'Geblokkeerd';

// De soort badge: permanent is langdurig (geen einddatum), temporary is tijdelijk (met einddatum)
export type BadgeType = 'permanent' | 'temporary';

// De eigen badge van een badgeowner, zoals GET /me hem meestuurt
export interface OwnBadge {
  badgeNumber: number;
  type: BadgeType;
  validFrom: string;           // JJJJ-MM-DD
  validUntil: string | null;   // null: langdurige badge zonder einddatum
  status: BadgeStatus;
  rooms: Room[];
}
