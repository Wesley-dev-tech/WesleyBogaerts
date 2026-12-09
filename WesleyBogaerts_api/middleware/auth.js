// Alle controle van wie je bent (token) en wat je mag (rol) staat in dit bestand.
// Een route zet deze middleware voor haar eigen code, bv. router.get('/clients', auth, adminOnly, ...).
// 401 = we weten niet wie je bent (geen of een ongeldig token).
// 403 = we weten wie je bent, maar je rol mag dit niet.
import jwt from 'jsonwebtoken';

// Controleert de handtekening en de vervaldatum van een JWT.
// Geeft de gebruiker uit het token terug, of null als het token niet geldig is.
// De gebruiker (id, email, role, companyId) zit in het token zelf: hier is geen query nodig.
// jwt.verify gooit een fout bij een ongeldig of verlopen token. Die vangen we hier op,
// zodat de middleware 401 kan antwoorden en het geen 500 wordt.
async function findUserByToken(token) {
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    return payload;
  } catch (error) {
    return null;
  }
}

// Zoekt het token in de request: eerst in de header, daarna in de cookie.
// De header (Authorization: Bearer <token>) gebruiken REST Client en Swagger UI.
// De cookie gebruikt de Angular-app. req.cookies bestaat dankzij cookieParser in server.js.
function getToken(req) {
  const header = req.headers.authorization || '';
  const [type, token] = header.split(' ');
  if (type === 'Bearer' && token) {
    return token;
  }

  if (typeof req.cookies.token === 'string') {
    return req.cookies.token;
  }

  return null;
}

// Middleware: laat enkel ingelogde gebruikers door, anders 401.
// De gebruiker uit het token komt in req.user, zodat de volgende middleware en de route hem kennen.
export async function auth(req, res, next) {
  const token = getToken(req);
  if (!token) {
    return res.status(401).json({ error: 'Je bent niet ingelogd' });
  }

  const user = await findUserByToken(token);
  if (!user) {
    return res.status(401).json({ error: 'Ongeldig of verlopen token' });
  }

  req.user = user;   // vanaf nu weet elke route wie er ingelogd is
  next();
}

// Middleware: enkel de beheerders (superadmin en NOC admin). Zet altijd auth ervoor,
// want deze middleware leest req.user. Een andere rol is wel ingelogd maar mag dit niet: 403.
// Doet hetzelfde als allowRoles('superadmin', 'noc'), met een kortere naam.
export function adminOnly(req, res, next) {
  if (req.user.role !== 'superadmin' && req.user.role !== 'noc') {
    return res.status(403).json({ error: 'Je hebt geen toegang tot deze actie' });
  }
  next();
}

// Middleware: enkel de opgegeven rollen, bv. allowRoles('superadmin', 'noc', 'client').
// Zet altijd auth ervoor. allowRoles geeft zelf de middleware terug:
// daarom schrijf je bij de route haakjes met de rollen erin.
export function allowRoles(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Je hebt geen toegang tot deze actie' });
    }
    next();
  };
}

// Middleware voor de toegangsscanners: een vast bearer token uit .env (server naar server).
// Een scanner is een toestel zonder login, daarom krijgt hij een eigen token in plaats van een JWT.
// De superadmin (God mode: toegang tot alles) mag de scanner ook oproepen met zijn eigen login.
// Elke andere rol krijgt 401, net als iemand zonder token: zijn login geldt niet voor deze route.
export async function scannerAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const [type, token] = header.split(' ');

  if (token && type === 'Bearer' && token === process.env.SCANNER_TOKEN) {
    return next();
  }

  const loginToken = getToken(req);
  const user = loginToken ? await findUserByToken(loginToken) : null;
  if (user && user.role === 'superadmin') {
    req.user = user;
    return next();
  }

  return res.status(401).json({ error: 'Ongeldig of ontbrekend token' });
}
