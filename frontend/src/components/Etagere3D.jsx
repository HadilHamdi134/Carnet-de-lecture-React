import { useEffect, useMemo, useState } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { Line, OrbitControls } from "@react-three/drei";
import { couleurGenre } from "../utils/constants";

const LARGEUR = 5; // largeur utile d'une étagère
const HAUTEUR_RANGEE = 1.55;
const PROFONDEUR = 0.7;
const INCLINAISON = 0.2; // le dernier livre ajouté est légèrement penché

const hashId = (id) => [...String(id)].reduce((s, c) => (s * 31 + c.charCodeAt(0)) >>> 0, 7);

// Place chaque livre sur une rangée (retour à la ligne quand elle est pleine),
// puis l'emplacement « + » pour le prochain livre.
function disposer(livres) {
  const items = [];
  const debut = -LARGEUR / 2 + 0.2;
  let rangee = 0;
  let x = debut;
  livres.forEach((livre) => {
    const epaisseur = Math.min(0.62, 0.2 + (livre.totalPages / 1000) * 0.42);
    const hauteur = 0.85 + (hashId(livre.id) % 6) * 0.075;
    if (x + epaisseur > LARGEUR / 2 - 0.9) {
      rangee += 1;
      x = debut;
    }
    items.push({ livre, epaisseur, hauteur, rangee, x: x + epaisseur / 2 });
    x += epaisseur + 0.04;
  });
  // Emplacement du prochain livre (après un petit espace pour le livre penché)
  let xSlot = x + (items.length ? 0.4 : 0.1) + 0.28;
  if (xSlot + 0.28 > LARGEUR / 2 - 0.1) {
    rangee += 1;
    xSlot = debut + 0.28;
  }
  return { items, slot: { rangee, x: xSlot }, rangees: rangee + 1 };
}

// Ajuste la distance de la caméra pour que l'étagère reste entièrement visible
function AjusterCamera({ hauteur }) {
  const { camera, size } = useThree();
  useEffect(() => {
    const aspect = size.width / size.height;
    const tan = Math.tan((camera.fov * Math.PI) / 360);
    const selonHauteur = (hauteur + 1.2) / (2 * tan);
    const selonLargeur = (LARGEUR + 0.8) / (2 * tan * aspect);
    camera.position.set(0, hauteur / 2, Math.max(3.5, selonHauteur, selonLargeur));
    camera.updateProjectionMatrix();
  }, [camera, size, hauteur]);
  return null;
}

function Livre({ item, penche, survole, onSurvol, onClick }) {
  const { livre, epaisseur, hauteur, rangee, x } = item;
  const couleur = couleurGenre(livre.genre);
  const yBase = rangee * HAUTEUR_RANGEE + 0.05;
  // Livre penché : il pivote autour de son coin inférieur droit
  const pivotX = penche ? x + epaisseur / 2 + 0.1 : x;
  const decalage = penche ? -epaisseur / 2 : 0;

  return (
    <group
      position={[pivotX, yBase, survole ? 0.12 : 0]}
      rotation={[0, 0, penche ? -INCLINAISON : 0]}
      onPointerOver={(e) => {
        e.stopPropagation();
        onSurvol(livre);
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        onSurvol(null);
        document.body.style.cursor = "auto";
      }}
      onClick={(e) => {
        e.stopPropagation();
        onClick(livre);
      }}
    >
      <group position={[decalage, 0, 0]}>
        <mesh position={[0, hauteur / 2, 0]}>
          <boxGeometry args={[epaisseur, hauteur, PROFONDEUR * 0.8]} />
          <meshStandardMaterial color={couleur} roughness={0.75} emissive={couleur} emissiveIntensity={survole ? 0.3 : 0.05} />
        </mesh>
        {/* Bandeaux clairs sur la tranche */}
        <mesh position={[0, hauteur * 0.75, PROFONDEUR * 0.4 + 0.002]}>
          <planeGeometry args={[epaisseur * 0.8, 0.06]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.45} />
        </mesh>
        <mesh position={[0, hauteur * 0.25, PROFONDEUR * 0.4 + 0.002]}>
          <planeGeometry args={[epaisseur * 0.8, 0.03]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.45} />
        </mesh>
      </group>
    </group>
  );
}

// Emplacement pointillé « + » : cliquer pour ajouter un livre
function EmplacementAjout({ slot, onClick }) {
  const [survol, setSurvol] = useState(false);
  const t = 0.26;
  const y = slot.rangee * HAUTEUR_RANGEE + 0.05 + t + 0.04;
  const couleur = survol ? "#5b4a8c" : "#b09a72";
  return (
    <group
      position={[slot.x, y, 0]}
      onPointerOver={(e) => {
        e.stopPropagation();
        setSurvol(true);
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        setSurvol(false);
        document.body.style.cursor = "auto";
      }}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
    >
      <mesh>
        <planeGeometry args={[t * 2, t * 2]} />
        <meshBasicMaterial transparent opacity={0} />
      </mesh>
      <Line points={[[-t, -t, 0], [t, -t, 0], [t, t, 0], [-t, t, 0], [-t, -t, 0]]} color={couleur} lineWidth={2} dashed dashSize={0.07} gapSize={0.06} />
      <Line points={[[-0.1, 0, 0], [0.1, 0, 0]]} color={couleur} lineWidth={2} />
      <Line points={[[0, -0.1, 0], [0, 0.1, 0]]} color={couleur} lineWidth={2} />
    </group>
  );
}

export default function Etagere3D({ livres, onSelect, onAjouter }) {
  const [survol, setSurvol] = useState(null);
  const { items: itemsBruts, slot: slotBrut, rangees } = useMemo(() => disposer(livres), [livres]);
  const nbRangees = Math.max(2, rangees); // au moins deux étagères, même presque vide
  const hauteurTotale = nbRangees * HAUTEUR_RANGEE;
  // On remplit de haut en bas, comme la maquette : la rangée 0 est l'étagère du haut
  const { items, slot } = useMemo(
    () => ({
      items: itemsBruts.map((it) => ({ ...it, rangee: nbRangees - 1 - it.rangee })),
      slot: { ...slotBrut, rangee: nbRangees - 1 - slotBrut.rangee },
    }),
    [itemsBruts, slotBrut, nbRangees],
  );

  return (
    <div className="etagere-wrap">
      <Canvas camera={{ position: [0, hauteurTotale / 2, 9], fov: 40 }} dpr={[1, 2]}>
        <AjusterCamera hauteur={hauteurTotale} />
        <hemisphereLight args={["#ffffff", "#d8cdb8", 1.5]} />
        <directionalLight position={[3, hauteurTotale + 3, 6]} intensity={1.1} />

        {/* Planches */}
        {Array.from({ length: nbRangees }, (_, i) => (
          <mesh key={i} position={[0, i * HAUTEUR_RANGEE, 0]}>
            <boxGeometry args={[LARGEUR + 0.4, 0.1, PROFONDEUR + 0.1]} />
            <meshStandardMaterial color="#c9ad84" roughness={0.7} />
          </mesh>
        ))}

        {items.map((item, i) => (
          <Livre
            key={item.livre.id}
            item={item}
            penche={i === items.length - 1}
            survole={survol?.id === item.livre.id}
            onSurvol={setSurvol}
            onClick={onSelect}
          />
        ))}

        <EmplacementAjout slot={slot} onClick={onAjouter} />

        <OrbitControls
          target={[0, hauteurTotale / 2 - 0.1, 0]}
          enablePan={false}
          enableZoom={false}
          maxPolarAngle={Math.PI / 1.9}
          minPolarAngle={Math.PI / 2.2}
          minAzimuthAngle={-Math.PI / 6}
          maxAzimuthAngle={Math.PI / 6}
        />
      </Canvas>

      {/* Bulle visible seulement quand un livre est survolé ; cliquer ouvre sa fiche, glisser pivote */}
      <div className="etagere-info" role="status" hidden={!survol}>
        {survol && (
          <>
            <strong>{survol.titre}</strong> — {survol.auteur} · {survol.genre}
          </>
        )}
      </div>
    </div>
  );
}
