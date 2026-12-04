import express from "express";
import cors from "cors";
import helmet from "helmet";
import authRoutes from "./routes/auth.js";
import livreRoutes from "./routes/livres.js";
import citationRoutes from "./routes/citations.js";
import clubRoutes from "./routes/clubs.js";
import objectifRoutes from "./routes/objectif.js";
import historiqueRoutes from "./routes/historique.js";
import adminRoutes from "./routes/admin.js";
import { creerLimiteAuth } from "./middleware/rateLimit.js";
import { errorHandler, notFound } from "./middleware/errorHandler.js";

// app.js : construit l'application (sans écouter) -> facile à tester.
// server.js : connecte la base et démarre l'écoute.
const app = express();

app.use(helmet());
app.use(cors({ origin: process.env.CORS_ORIGIN?.split(",") ?? "http://localhost:5173" }));
app.use(express.json({ limit: "10kb" }));

app.get("/api/health", (_req, res) => res.json({ ok: true }));
app.use("/api/auth/login", creerLimiteAuth());
app.use("/api/auth/register", creerLimiteAuth());
app.use("/api/auth", authRoutes);
app.use("/api/livres", livreRoutes);
app.use("/api/citations", citationRoutes);
app.use("/api/clubs", clubRoutes);
app.use("/api/objectif", objectifRoutes);
app.use("/api/historique", historiqueRoutes);
app.use("/api/admin", adminRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
