// Génère l'image (carte) d'une citation avec l'API Canvas : téléchargeable / partageable.
function decouperLignes(ctx, texte, largeurMax) {
  const mots = texte.split(/\s+/);
  const lignes = [];
  let courante = "";
  for (const mot of mots) {
    const test = courante ? `${courante} ${mot}` : mot;
    if (ctx.measureText(test).width > largeurMax && courante) {
      lignes.push(courante);
      courante = mot;
    } else {
      courante = test;
    }
  }
  if (courante) lignes.push(courante);
  return lignes;
}

export function creerCarteCitation({ texte, auteur, livre, couleur = "#8b4a2b" }) {
  const L = 1080;
  const H = 1080;
  const canvas = document.createElement("canvas");
  canvas.width = L;
  canvas.height = H;
  const ctx = canvas.getContext("2d");

  // Fond dégradé
  const grad = ctx.createLinearGradient(0, 0, L, H);
  grad.addColorStop(0, "#fbf5e9");
  grad.addColorStop(1, "#efe1c6");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, L, H);

  // Cadre
  ctx.strokeStyle = couleur;
  ctx.lineWidth = 6;
  ctx.strokeRect(50, 50, L - 100, H - 100);
  ctx.lineWidth = 2;
  ctx.strokeRect(68, 68, L - 136, H - 136);

  // Guillemet décoratif
  ctx.fillStyle = couleur;
  ctx.globalAlpha = 0.25;
  ctx.font = "bold 360px Georgia, serif";
  ctx.textAlign = "left";
  ctx.fillText("“", 100, 330);
  ctx.globalAlpha = 1;

  // Texte (taille adaptée à la longueur)
  const taille = texte.length > 220 ? 38 : texte.length > 120 ? 46 : 56;
  ctx.font = `italic ${taille}px Georgia, serif`;
  ctx.fillStyle = "#2b2118";
  ctx.textAlign = "center";
  const lignes = decouperLignes(ctx, texte, L - 260);
  const interligne = taille * 1.45;
  const hauteurBloc = lignes.length * interligne;
  let y = (H - hauteurBloc) / 2 + taille * 0.4;
  lignes.forEach((ligne) => {
    ctx.fillText(ligne, L / 2, y);
    y += interligne;
  });

  // Auteur / livre
  ctx.fillStyle = couleur;
  ctx.font = "bold 36px Georgia, serif";
  ctx.fillText(`— ${auteur || "Anonyme"}`, L / 2, H - 200);
  if (livre) {
    ctx.fillStyle = "#6b5b4b";
    ctx.font = "italic 28px Georgia, serif";
    ctx.fillText(livre, L / 2, H - 150);
  }

  ctx.fillStyle = "#9b8a76";
  ctx.font = "22px sans-serif";
  ctx.fillText("Carnet de lecture", L / 2, H - 100);

  return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
}

export async function telechargerCarte(donnees) {
  const blob = await creerCarteCitation(donnees);
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "citation.png";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Partage via la feuille de partage native, sinon copie du texte
export async function partagerCarte(donnees) {
  const blob = await creerCarteCitation(donnees);
  const fichier = new File([blob], "citation.png", { type: "image/png" });
  const texte = `« ${donnees.texte} » — ${donnees.auteur || "Anonyme"}`;
  if (navigator.canShare?.({ files: [fichier] })) {
    await navigator.share({ files: [fichier], text: texte, title: "Carnet de lecture" });
    return "partage";
  }
  await navigator.clipboard?.writeText(texte);
  return "copie";
}
