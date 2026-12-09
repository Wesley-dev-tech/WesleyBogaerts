import { BadgeType } from './own-badge';

// De velden van het formulier, als tekst zoals de invoervelden ze geven
// (enkel company wordt bij het opslaan een getal; het badgenummer blijft tekst)
export interface DraftModel {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  password: string;
  companyId: string;
  badgeNumber: string;
  type: BadgeType;
  validFrom: string;
  validUntil: string;   // enkel gebruikt bij een tijdelijke badge
}
