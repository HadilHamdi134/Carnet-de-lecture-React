import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useLocalStorage } from "../hooks/useLocalStorage";
import { genererSel, hacherMotDePasse, verifierMotDePasse } from "../utils/security";
import { uid } from "../utils/helpers";
import { SESSION_MS } from "../utils/constants";
import { api, getToken, modeApi, setToken, setUnauthorizedHandler } from "../services/api";

// Les deux fournisseurs exposent la même forme : { user, loading, register, login, logout }
const AuthContext = createContext(null);

// ---------- Mode local : comptes dans localStorage (mot de passe haché + sel) ----------
function LocalAuthProvider({ children }) {
  const [users, setUsers] = useLocalStorage("carnet:users", []);
  const [sessionId, setSessionId] = useLocalStorage("carnet:session", null);
  // Date d'ouverture de la session : au bout de 7 jours, déconnexion automatique
  const [debut, setDebut] = useLocalStorage("carnet:session-debut", null);
  const expiree = Boolean(sessionId) && debut !== null && Date.now() - debut > SESSION_MS;

  useEffect(() => {
    if (expiree) {
      setSessionId(null);
      setDebut(null);
    } else if (sessionId && debut === null) {
      setDebut(Date.now()); // session ouverte avant l'ajout de cette règle
    }
  }, [expiree, sessionId, debut, setSessionId, setDebut]);

  const user = useMemo(() => {
    if (expiree) return null;
    const u = users.find((x) => x.id === sessionId);
    return u ? { id: u.id, nom: u.nom, email: u.email, role: "user" } : null;
  }, [users, sessionId, expiree]);

  const register = useCallback(
    async ({ nom, email, motDePasse }) => {
      const emailNorm = email.trim().toLowerCase();
      if (users.some((u) => u.email === emailNorm)) {
        throw new Error("Un compte existe déjà avec cet e-mail.");
      }
      const sel = genererSel();
      const hash = await hacherMotDePasse(motDePasse, sel);
      const nouveau = { id: uid(), nom: nom.trim(), email: emailNorm, sel, hash };
      setUsers((prev) => [...prev, nouveau]);
      setSessionId(nouveau.id);
      setDebut(Date.now());
    },
    [users, setUsers, setSessionId, setDebut],
  );

  const login = useCallback(
    async ({ email, motDePasse }) => {
      const u = users.find((x) => x.email === email.trim().toLowerCase());
      // Message identique dans les deux cas (ne pas révéler si l'e-mail existe)
      if (!u || !(await verifierMotDePasse(motDePasse, u.sel, u.hash))) {
        throw new Error("E-mail ou mot de passe incorrect.");
      }
      setSessionId(u.id);
      setDebut(Date.now());
    },
    [users, setSessionId, setDebut],
  );

  const logout = useCallback(() => {
    setSessionId(null);
    setDebut(null);
  }, [setSessionId, setDebut]);

  const value = useMemo(
    () => ({ user, loading: false, register, login, logout }),
    [user, register, login, logout],
  );
  return <AuthContext value={value}>{children}</AuthContext>;
}

// ---------- Mode API : le serveur hache (bcrypt) et renvoie un JWT ----------
function ApiAuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // Un token existe : on vérifie auprès du serveur avant de décider (évite un flash vers /connexion)
  const [loading, setLoading] = useState(() => Boolean(getToken()));

  const deconnecter = useCallback(() => {
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(deconnecter); // token expiré => retour à la connexion
    return () => setUnauthorizedHandler(null);
  }, [deconnecter]);

  useEffect(() => {
    if (!getToken()) return undefined;
    let annule = false;
    api.auth
      .me()
      .then(({ user: u }) => !annule && setUser(u))
      .catch(() => {}) // 401 : géré par le handler ; réseau : on reste déconnecté
      .finally(() => !annule && setLoading(false));
    return () => {
      annule = true;
    };
  }, []);

  // Renvoie l'utilisateur (le rôle décide de la page d'accueil : lecteur ou administrateur)
  const ouvrirSession = ({ token, user: u }) => {
    setToken(token);
    setUser(u);
    return u;
  };

  const modifierProfil = useCallback(async (body) => {
    const { user: u } = await api.auth.updateMe(body);
    setUser(u);
  }, []);

  const supprimerCompte = useCallback(
    async (motDePasse) => {
      await api.auth.deleteMe(motDePasse);
      deconnecter();
    },
    [deconnecter],
  );

  const register = useCallback(
    async ({ nom, email, motDePasse }) =>
      ouvrirSession(await api.auth.register({ nom: nom.trim(), email: email.trim(), motDePasse })),
    [],
  );
  const login = useCallback(
    async ({ email, motDePasse }) =>
      ouvrirSession(await api.auth.login({ email: email.trim(), motDePasse })),
    [],
  );

  const value = useMemo(
    () => ({ user, loading, register, login, logout: deconnecter, modifierProfil, supprimerCompte }),
    [user, loading, register, login, deconnecter, modifierProfil, supprimerCompte],
  );
  return <AuthContext value={value}>{children}</AuthContext>;
}

export const AuthProvider = modeApi ? ApiAuthProvider : LocalAuthProvider;

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth doit être utilisé dans <AuthProvider>");
  return ctx;
}
