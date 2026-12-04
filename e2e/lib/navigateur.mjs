import { chromium } from "playwright-core";

// Utilise le navigateur déjà installé (Edge, sinon Chrome) : rien à télécharger.
// E2E_BROWSER_PATH permet d'indiquer un exécutable précis.
export async function lancerNavigateur() {
  const args = ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]; // WebGL sans GPU
  if (process.env.E2E_BROWSER_PATH) return chromium.launch({ executablePath: process.env.E2E_BROWSER_PATH, args });
  for (const channel of ["msedge", "chrome"]) {
    try {
      return await chromium.launch({ channel, args });
    } catch {
      /* essaie le suivant */
    }
  }
  throw new Error("Aucun navigateur trouvé : installez Edge/Chrome ou définissez E2E_BROWSER_PATH.");
}

// Nouvelle page qui mémorise les erreurs JavaScript (les 4xx volontaires du serveur sont ignorés)
export async function nouvellePage(navigateur, options = {}) {
  const contexte = await navigateur.newContext({ viewport: { width: 1200, height: 900 }, acceptDownloads: true, ...options });
  const page = await contexte.newPage();
  page.erreurs = [];
  page.on("pageerror", (e) => page.erreurs.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error" && !m.text().includes("Failed to load resource")) page.erreurs.push(m.text());
  });
  return page;
}

export async function inscrire(page, url, { nom, email, motDePasse = "motdepasse123" }) {
  await page.goto(`${url}/inscription`);
  await page.fill('input[name="nom"]', nom);
  await page.fill('input[name="email"]', email);
  await page.fill('input[name="motDePasse"]', motDePasse);
  await page.fill('input[name="confirmation"]', motDePasse);
  await page.click('button[type="submit"]');
  await page.waitForURL(`${url}/`);
}
