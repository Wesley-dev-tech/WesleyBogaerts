import { Role } from '../models/user';
import { RoleRight } from '../models/role-right';

// De rechten per rol als 1 vaste tabel. Elke rij volgt de API: de rollen bij allowRoles(...) of adminOnly
// (= superadmin en noc) van de route die erbij staat, en de roles bij de pagina in app.routes.ts.
const RIGHTS: { label: string; roles: Role[] }[] = [
  // GET /badgeowners en /badgeowners/:id; pagina badgeowners
  { label: 'Badgeowners bekijken', roles: ['superadmin', 'noc', 'security', 'client'] },
  // POST /badgeowners; pagina badgeowners/new
  { label: 'Badgeowners aanmaken', roles: ['superadmin', 'noc', 'client'] },
  // PUT /badgeowners/:id (adminOnly)
  { label: 'Badgeowners aanpassen en blokkeren', roles: ['superadmin', 'noc'] },
  // DELETE /badgeowners/:id (adminOnly)
  { label: 'Badgeowners verwijderen', roles: ['superadmin', 'noc'] },
  // POST /badgeowners/:id/rooms en DELETE /badgeowners/:id/rooms/:roomId (adminOnly)
  { label: 'Serverruimtes toekennen en intrekken', roles: ['superadmin', 'noc'] },
  // GET, POST, PUT en DELETE /clients (adminOnly); pagina clients
  { label: 'Clients beheren', roles: ['superadmin', 'noc'] },
  // POST en DELETE op /datacenters, /halls, /server-rooms en /companies; pagina infrastructuur
  { label: 'Infrastructuur en companies beheren', roles: ['superadmin'] },
  // PUT /me en PUT /me/password: enkel ingelogd zijn is nodig
  { label: 'Je gegevens en wachtwoord wijzigen', roles: ['superadmin', 'noc', 'security', 'client', 'badgeowner'] },
];

// Geeft voor een rol alle rijen terug, altijd in dezelfde volgorde, met erbij of de rol het recht heeft.
// Een client ziet en maakt enkel badgeowners van zijn eigen company; een badgeowner ziet enkel zijn
// eigen badge (GET /me stuurt ze mee; pagina mijn-badge). De teksten zijn kort: ze passen op 1 regel op een gsm.
export function rightsFor(role: Role): RoleRight[] {
  return RIGHTS.map((right, index) => {
    if (role === 'badgeowner' && index === 0) {
      return { label: 'Je badge en serverruimtes bekijken', allowed: true };
    }
    const label = role === 'client' && index < 2 ? right.label.replace('Badgeowners', 'Badgeowners van je company') : right.label;
    return { label: label, allowed: right.roles.includes(role) };
  });
}
