import { Badgeowner } from './badgeowner';
import { Room } from './room';

// 1 badgeowner met de serverruimtes die zijn badge opent (GET /badgeowners/:id)
export interface BadgeownerDetail extends Badgeowner {
  rooms: Room[];
}
