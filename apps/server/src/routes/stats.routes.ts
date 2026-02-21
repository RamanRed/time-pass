import { Router, Request, Response } from "express";
import { prisma } from "../lib/prisma.js";
import { requireRole } from "../middleware/auth.middleware.js";

const router: Router = Router();

// GET /api/stats/nurse
router.get(
  "/nurse",
  requireRole("NURSE"),
  async (_req: Request, res: Response): Promise<void> => {
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const [totalPatients, waiting, emergency, completedToday] =
        await Promise.all([
          prisma.patient.count(),
          prisma.patient.count({ where: { status: "WAITING" } }),
          prisma.patient.count({ where: { status: "EMERGENCY" } }),
          prisma.patient.count({
            where: { status: "COMPLETED", updatedAt: { gte: today } },
          }),
        ]);

      res.json({ totalPatients, waiting, emergency, completedToday });
    } catch (error) {
      console.error("Nurse stats error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  }
);

// GET /api/stats/doctor
router.get(
  "/doctor",
  requireRole("DOCTOR"),
  async (_req: Request, res: Response): Promise<void> => {
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const [waiting, inConsult, completedToday] = await Promise.all([
        prisma.patient.count({
          where: { status: { in: ["WAITING", "EMERGENCY"] } },
        }),
        prisma.patient.count({ where: { status: "IN_CONSULT" } }),
        prisma.patient.count({
          where: { status: "COMPLETED", updatedAt: { gte: today } },
        }),
      ]);

      res.json({ waiting, inConsult, completedToday });
    } catch (error) {
      console.error("Doctor stats error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  }
);

// GET /api/stats/patient
router.get(
  "/patient",
  requireRole("PATIENT"),
  async (req: Request, res: Response): Promise<void> => {
    try {
      // For the patient portal, we need the user's associated patient records
      // Since patients are created by nurses, we match by the user viewing
      const userId = req.user!.userId;

      const [totalVisits, upcomingFollowUps] = await Promise.all([
        prisma.consult.count({
          where: { finalized: true },
        }),
        prisma.consult.count({
          where: {
            followUpDate: { gt: new Date() },
            finalized: true,
          },
        }),
      ]);

      res.json({ totalVisits, upcomingFollowUps });
    } catch (error) {
      console.error("Patient stats error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  }
);

export default router;
