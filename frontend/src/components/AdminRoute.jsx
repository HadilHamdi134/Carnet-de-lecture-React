import { Navigate, Outlet } from "react-router";
import { useAuth } from "../context/AuthContext";

// Réservé aux administrateurs : les lecteurs sont renvoyés vers leur carnet.
// (La vraie protection est côté serveur : chaque route /api/admin répond 403 à un lecteur.)
export default function AdminRoute() {
  const { user } = useAuth();
  return user?.role === "admin" ? <Outlet /> : <Navigate to="/" replace />;
}
