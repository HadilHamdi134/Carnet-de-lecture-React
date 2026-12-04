// Hachage des mots de passe côté navigateur (Web Crypto API).
// Équivalent front de bcrypt : sel aléatoire + PBKDF2 (100 000 itérations).
// Le mot de passe en clair n'est JAMAIS stocké.
const encoder = new TextEncoder();

const toHex = (buffer) =>
  [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, "0")).join("");

export function genererSel() {
  return toHex(crypto.getRandomValues(new Uint8Array(16)));
}

export async function hacherMotDePasse(motDePasse, sel) {
  const cle = await crypto.subtle.importKey(
    "raw",
    encoder.encode(motDePasse),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: encoder.encode(sel), iterations: 100_000, hash: "SHA-256" },
    cle,
    256,
  );
  return toHex(bits);
}

export async function verifierMotDePasse(motDePasse, sel, hashAttendu) {
  return (await hacherMotDePasse(motDePasse, sel)) === hashAttendu;
}
