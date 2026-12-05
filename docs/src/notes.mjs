// Explications ligne par ligne des extraits de code (affichées en // à droite du code dans les PDF).
// Chaque fichier notes-*.mjs exporte { "fichier|ancre": [["morceau de la ligne", "explication"], …] } ; ils sont fusionnés ici.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const dossier = path.dirname(fileURLToPath(import.meta.url));
const fusion = {};
for (const f of fs.readdirSync(dossier).filter((n) => /^notes-.+\.mjs$/.test(n)).sort()) {
  Object.assign(fusion, (await import(pathToFileURL(path.join(dossier, f)).href)).default);
}
export default fusion;
