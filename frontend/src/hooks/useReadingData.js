import { useMemo } from "react";
import { useLibrary } from "../context/LibraryContext";
import { calculerStats } from "../utils/stats";
import { evaluerBadges } from "../utils/badges";
import { calculerPortrait } from "../utils/portrait";

// Calculs dérivés mémoïsés (useMemo) : recalculés uniquement si leurs dépendances changent
export function useReadingData() {
  const { livres, citations, clubs, objectif } = useLibrary();

  const stats = useMemo(() => calculerStats(livres, objectif), [livres, objectif]);
  const badges = useMemo(
    () => evaluerBadges({ stats, citations, clubs }),
    [stats, citations, clubs],
  );
  const portrait = useMemo(() => calculerPortrait(livres, citations), [livres, citations]);

  return { livres, citations, clubs, stats, badges, portrait };
}
