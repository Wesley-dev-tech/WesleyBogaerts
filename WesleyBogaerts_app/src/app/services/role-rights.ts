import { Role } from '../models/user';
import { RoleRight } from '../models/role-right';

// De rechten per rol als 1 vaste tabel. Elke rij volgt de API: de rollen bij allowRoles(...) of adminOnly
// (= superadmin en noc) van de route die erbij staat, en de roles bij de pagina in app.routes.ts.
const RIGHTS: { label: string; description: string; roles: Role[] }[] = [
  // GET /badgeowners en /badgeowners/:id; pagina badgeowners
  { label: 'Badgeowners bekijken', description: 'De lijst en elke badge inkijken', roles: ['superadmin', 'noc', 'security', 'client'] },
  // POST /badgeowners; pagina badgeowners/new
  { label: 'Badgeowners aanmaken', description: 'Een persoon met badge toevoegen', roles: ['superadmin', 'noc', 'client'] },
  // PUT /badgeowners/:id (adminOnly)
  { label: 'Badgeowners aanpassen en blokkeren', description: 'Gegevens, geldigheid en status', roles: ['superadmin', 'noc'] },
  // DELETE /badgeowners/:id (adminOnly)
  { label: 'Badgeowners verwijderen', description: 'Persoon, badge en toegang wissen', roles: ['superadmin', 'noc'] },
  // POST /badgeowners/:id/rooms en DELETE /badgeowners/:id/rooms/:roomId (adminOnly)
  { label: 'Serverruimtes toekennen en intrekken', description: 'Kiezen welke deuren opengaan', roles: ['superadmin', 'noc'] },
  // GET, POST, PUT en DELETE /clients (adminOnly); pagina clients
  { label: 'Clients beheren', description: 'Toevoegen, aanpassen en wissen', roles: ['superadmin', 'noc'] },
  // POST en DELETE op /datacenters, /halls, /server-rooms en /companies; pagina infrastructuur
  { label: 'Infrastructuur en companies beheren', description: 'Datacenters, zalen en ruimtes', roles: ['superadmin'] },
  // PUT /me en PUT /me/password: enkel ingelogd zijn is nodig
  { label: 'Je gegevens en wachtwoord wijzigen', description: 'Naam, telefoon en wachtwoord', roles: ['superadmin', 'noc', 'security', 'client', 'badgeowner'] },
];

// Geeft voor een rol alle rijen terug, altijd in dezelfde volgorde, met erbij wat het recht inhoudt en of de rol het heeft.
// Een client ziet en maakt enkel badgeowners van zijn eigen company; een badgeowner ziet enkel zijn
// eigen badge (GET /me stuurt ze mee; pagina mijn-badge). De teksten zijn kort: ze passen op 1 regel op een gsm.
export function rightsFor(role: Role): RoleRight[] {
  return RIGHTS.map((right, index) => {
    if (role === 'badgeowner' && index === 0) {
      return { label: 'Je badge en serverruimtes bekijken', description: 'Op het tabblad Mijn badge', allowed: true };
    }
    const label = role === 'client' && index < 2 ? right.label.replace('Badgeowners', 'Badgeowners van je company') : right.label;
    return { label: label, description: right.description, allowed: right.roles.includes(role) };
  });
}
