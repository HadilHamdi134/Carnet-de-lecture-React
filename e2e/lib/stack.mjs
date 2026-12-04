// Démarre ce qu'il faut pour un test navigateur :
//  - build du frontend (mode API ou mode local) dans un dossier temporaire
//  - serveur statique avec repli SPA
//  - en mode API : l'API Express sur une base MongoDB jetable
import { execFileSync } from "node:child_process";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png" };

function construire(apiUrl) {
  const sortie = mkdtempSync(path.join(tmpdir(), "carnet-e2e-"));
  const vite = path.join(racine, "frontend/node_modules/vite/bin/vite.js");
  execFileSync(process.execPath, [vite, "build", "--outDir", sortie, "--emptyOutDir", "--logLevel", "error"], {
    cwd: path.join(racine, "frontend"),
    // VITE_API_URL vide = mode local (même si frontend/.env définit l'URL)
    env: { ...process.env, VITE_API_URL: apiUrl },
    stdio: "inherit",
  });
  return sortie;
}

function servirStatique(dossier, port) {
  const serveur = createServer(async (req, res) => {
    const chemin = new URL(req.url, "http://x").pathname;
    const fichier = path.join(dossier, chemin === "/" ? "index.html" : chemin);
    try {
      const contenu = await readFile(fichier);
      res.writeHead(200, { "Content-Type": TYPES[path.extname(fichier)] ?? "application/octet-stream" });
      res.end(contenu);
    } catch {
      res.writeHead(200, { "Content-Type": "text/html" }); // repli SPA
      res.end(await readFile(path.join(dossier, "index.html")));
    }
  });
  return new Promise((resolve) => serveur.listen(port, "127.0.0.1", () => resolve(serveur)));
}

const fermer = (s) => new Promise((resolve) => s.close(resolve));

// Mode local : pas d'API, tout dans le navigateur
export async function demarrerLocal({ port = 4175 } = {}) {
  const dossier = construire("");
  const statique = await servirStatique(dossier, port);
  return {
    url: `http://127.0.0.1:${port}`,
    arreter: async () => {
      await fermer(statique);
      rmSync(dossier, { recursive: true, force: true });
    },
  };
}

// Mode API : frontend + API + base jetable
export async function demarrerApi({ portFront = 4174, portApi = 5055 } = {}) {
  const url = `http://127.0.0.1:${portFront}`;
  process.env.CORS_ORIGIN = url; // lu par app.js à l'import
  const { demarrer } = await import("../../backend/test/helpers.js");
  const api = await demarrer({ port: portApi });
  const dossier = construire(`http://127.0.0.1:${portApi}/api`);
  const statique = await servirStatique(dossier, portFront);
  return {
    url,
    api,
    arreter: async () => {
      await fermer(statique);
      await api.arreter();
      rmSync(dossier, { recursive: true, force: true });
    },
  };
}
