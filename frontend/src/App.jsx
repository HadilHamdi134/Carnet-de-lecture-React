import { Navigate, Route, Routes } from "react-router";
import ProtectedRoute from "./components/ProtectedRoute";
import Layout from "./components/Layout";
import Dashboard from "./pages/Dashboard";
import Livres from "./pages/Livres";
import LivreDetail from "./pages/LivreDetail";
import Citations from "./pages/Citations";
import Etagere from "./pages/Etagere";
import Defi from "./pages/Defi";
import Clubs from "./pages/Clubs";
import Portrait from "./pages/Portrait";
import Login from "./pages/Login";
import Register from "./pages/Register";
import NotFound from "./pages/NotFound";

export default function App() {
  return (
    <Routes>
      <Route path="/connexion" element={<Login />} />
      <Route path="/inscription" element={<Register />} />

      {/* Routes protégées : ProtectedRoute (état global) > Layout (navigation) > page */}
      <Route element={<ProtectedRoute />}>
        <Route element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="livres" element={<Livres />} />
          <Route path="livres/:id" element={<LivreDetail />} />
          <Route path="citations" element={<Citations />} />
          <Route path="etagere" element={<Etagere />} />
          <Route path="defi" element={<Defi />} />
          <Route path="clubs" element={<Clubs />} />
          <Route path="portrait" element={<Portrait />} />
          <Route path="accueil" element={<Navigate to="/" replace />} />
        </Route>
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
