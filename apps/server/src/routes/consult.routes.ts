import { Router, Request, Response } from "express";
import { prisma } from "../lib/prisma.js";
import { requireRole } from "../middleware/auth.middleware.js";

const router: Router = Router();

// Simple per-key lock to serialize concurrent consult creation for the same patient+doctor
const pendingCreates = new Map<string, Promise<unknown>>();

// GET /api/consults — list consults for current doctor
router.get(
  "/",
  requireRole("DOCTOR"),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const consults = await prisma.consult.findMany({
        where: { doctorId: req.user!.userId },
        include: { patient: { select: { id: true, name: true } } },
        orderBy: { createdAt: "desc" },
      });
      res.json(consults);
    } catch (error) {
      console.error("List consults error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  }
);

// POST /api/consults — create or resume a consult
router.post(
  "/",
  requireRole("DOCTOR"),
  async (req: Request, res: Response): Promise<void> => {
    const { patientId, transcript } = req.body;

    if (!patientId) {
      res.status(400).json({ message: "patientId is required" });
      return;
    }

    const lockKey = `${patientId}:${req.user!.userId}`;

    // Serialize concurrent requests for the same patient+doctor to prevent duplicate consults
    const prev = pendingCreates.get(lockKey) ?? Promise.resolve();
    const current = prev.then(async () => {
      try {
        // Check for an existing unfinalized consult by this doctor for this patient
        const existing = await prisma.consult.findFirst({
          where: {
            patientId,
            doctorId: req.user!.userId,
            finalized: false,
          },
          orderBy: { createdAt: "desc" },
        });

        if (existing) {
          res.json(existing);
          return;
        }

        // Set patient status to IN_CONSULT
        await prisma.patient.update({
          where: { id: patientId },
          data: { status: "IN_CONSULT" },
        });

        const consult = await prisma.consult.create({
          data: {
            patientId,
            doctorId: req.user!.userId,
            transcript: transcript || null,
          },
        });

        res.status(201).json(consult);
      } catch (error) {
        console.error("Create consult error:", error);
        if (!res.headersSent) {
          res.status(500).json({ message: "Internal server error" });
        }
      }
    });

    pendingCreates.set(lockKey, current.finally(() => {
      if (pendingCreates.get(lockKey) === current) {
        pendingCreates.delete(lockKey);
      }
    }));
  }
);

// GET /api/consults/:id — get single consult
router.get(
  "/:id",
  requireRole("DOCTOR", "PATIENT"),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const consult = await prisma.consult.findUnique({
        where: { id: req.params.id as string },
      });
      if (!consult) {
        res.status(404).json({ message: "Consult not found" });
        return;
      }
      res.json(consult);
    } catch (error) {
      console.error("Get consult error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  }
);

// PATCH /api/consults/:id — update SOAP/ICD/summary/finalize
router.patch(
  "/:id",
  requireRole("DOCTOR"),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const {
        transcript,
        soapSubjective,
        soapObjective,
        soapAssessment,
        soapPlan,
        icdCodes,
        patientSummary,
        followUpDate,
        finalized,
      } = req.body;

      const data: Record<string, unknown> = {};
      if (transcript !== undefined) data.transcript = transcript;
      if (soapSubjective !== undefined) data.soapSubjective = soapSubjective;
      if (soapObjective !== undefined) data.soapObjective = soapObjective;
      if (soapAssessment !== undefined) data.soapAssessment = soapAssessment;
      if (soapPlan !== undefined) data.soapPlan = soapPlan;
      if (icdCodes !== undefined) data.icdCodes = icdCodes;
      if (patientSummary !== undefined) data.patientSummary = patientSummary;
      if (followUpDate !== undefined) data.followUpDate = followUpDate ? new Date(followUpDate) : null;
      if (finalized !== undefined) data.finalized = finalized;

      const consult = await prisma.consult.update({
        where: { id: req.params.id as string },
        data,
      });

      // If finalized, set patient to COMPLETED
      if (finalized) {
        await prisma.patient.update({
          where: { id: consult.patientId },
          data: { status: "COMPLETED" },
        });
      }

      res.json(consult);
    } catch (error) {
      console.error("Update consult error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  }
);

export default router;
