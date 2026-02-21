import express from "express";
import cors from "cors";
import authRoutes from "./routes/auth.routes.js";
import patientRoutes from "./routes/patient.routes.js";
import consultRoutes from "./routes/consult.routes.js";
import aiRoutes from "./routes/ai.routes.js";
import statsRoutes from "./routes/stats.routes.js";
import { authMiddleware, requireRole } from "./middleware/auth.middleware.js";

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors({ origin: "http://localhost:5173", credentials: true }));
app.use(express.json());

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/patients", authMiddleware, patientRoutes);
app.use("/api/consults", authMiddleware, consultRoutes);
app.use("/api/ai", authMiddleware, requireRole("DOCTOR"), aiRoutes);
app.use("/api/stats", authMiddleware, statsRoutes);

// Health check
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
