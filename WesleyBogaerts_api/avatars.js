// De bestanden van de profielfoto's. Alles wat de map uploads aanraakt, staat hier op 1 plek:
// routes/auth.js bewaart en controleert een foto, de routes die een gebruiker verwijderen ruimen ze op.
// Dit bestand kent geen database en geen req of res, net als rules.js.
import fs from 'fs';
import path from 'path';

// De map waarin multer de foto's bewaart. Ze staat in .gitignore: geuploade bestanden komen nooit in git.
export const UPLOAD_DIR = 'uploads';
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

// De types die we aanvaarden, met de extensie die het bestand krijgt
export const AVATAR_TYPES = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };

// Is de inhoud van het bestand echt een jpg, png of webp?
// Het type dat de browser meldt (mimetype) kan iemand zelf kiezen, de eerste bytes van een bestand niet:
// elke soort afbeelding begint met een vaste reeks bytes (de "handtekening" van het formaat).
//   jpg:  FF D8 FF
//   png:  89 50 4E 47 (89 en dan de letters PNG)
//   webp: de letters RIFF, 4 bytes voor de grootte, en dan de letters WEBP
// We lezen het bestand dat multer bewaard heeft en vergelijken het begin met het type dat gemeld werd.
export async function hasImageContent(fileName, mimetype) {
  const bytes = await fs.promises.readFile(path.join(UPLOAD_DIR, fileName));
  if (mimetype === 'image/jpeg') {
    return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }
  if (mimetype === 'image/png') {
    return bytes[0] === 0x89 && bytes.toString('latin1', 1, 4) === 'PNG';
  }
  if (mimetype === 'image/webp') {
    return bytes.toString('latin1', 0, 4) === 'RIFF' && bytes.toString('latin1', 8, 12) === 'WEBP';
  }
  return false;
}

// Een foto van de schijf wissen. fileName is de naam uit de kolom avatar, of null als er geen foto is.
// Lukt het wissen niet (bv. het bestand is al weg), dan is dat geen fout voor de gebruiker: de lege functie negeert het.
export function deleteAvatarFile(fileName) {
  if (fileName) {
    fs.unlink(path.join(UPLOAD_DIR, fileName), () => {});
  }
}
