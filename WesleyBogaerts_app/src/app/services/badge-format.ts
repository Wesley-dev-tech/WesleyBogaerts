import { IconDefinition, faBan, faCalendarXmark, faCircleCheck, faClock } from '@fortawesome/free-solid-svg-icons';
import { BadgeStatus } from '../models/own-badge';

// Gedeelde gewone functies om een badge leesbaar te tonen (zoals api.ts: geen service nodig)

// 2026-10-01 wordt 01-10-2026: dag, maand, jaar
export function formatDate(date: string | null) {
  if (date === null) {
    return 'Geen einddatum';
  }
  const [year, month, day] = date.split('-');
  return day + '-' + month + '-' + year;
}

// De soort badge in gewone woorden
export function typeName(type: 'permanent' | 'temporary') {
  return type === 'temporary' ? 'Tijdelijk' : 'Langdurig';
}

// Een icoon dat letterlijk toont wat de status betekent
export function statusIcon(status: BadgeStatus): IconDefinition {
  if (status === 'Geblokkeerd') {
    return faBan;
  }
  if (status === 'Verlopen') {
    return faCalendarXmark;
  }
  if (status === 'Nog niet geldig') {
    return faClock;
  }
  return faCircleCheck;
}
