import jwt from 'jsonwebtoken';

// Controleert de handtekening en de vervaldatum van een JWT.
// Geeft de gebruiker uit het token terug, of null als het token niet geldig is.
async function findUserByToken(token) {
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    return payload;
  } catch (error) {
    return null;
  }
}

// Zoekt het token in de request: eerst in de header, daarna in de cookie.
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

// Middleware: laat enkel ingelogde gebruikers door.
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

// Middleware: enkel de beheerders (superadmin en NOC admin). Zet altijd auth ervoor.
export function adminOnly(req, res, next) {
  if (req.user.role !== 'superadmin' && req.user.role !== 'noc') {
    return res.status(403).json({ error: 'Je hebt geen toegang tot deze actie' });
  }
  next();
}

// Middleware: enkel de opgegeven rollen, bv. allowRoles('superadmin', 'noc', 'client').
// Zet altijd auth ervoor.
export function allowRoles(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Je hebt geen toegang tot deze actie' });
    }
    next();
  };
}

// Middleware voor de toegangsscanners: een vast bearer token uit .env (server naar server).
// De superadmin (God mode: toegang tot alles) mag de scanner ook oproepen met zijn eigen login.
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
