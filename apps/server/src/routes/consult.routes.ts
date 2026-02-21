import { Router, Request, Response } from "express";
import { prisma } from "../lib/prisma.js";
import { requireRole } from "../middleware/auth.middleware.js";
import { PHIEncryption } from "../services/phi-encryption.js";
import { HIPAALogger } from "../services/hipaa-logger.js";

const router: Router = Router();

// Simple per-key lock to serialize concurrent consult creation for the same patient+doctor
const pendingCreates = new Map<string, Promise<unknown>>();

// ─── GET /api/consults ───────────────────────────────────────────────────────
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

      await HIPAALogger.logAccess(req.user!.userId, "consult_list", null, "READ");
      res.json(consults);
    } catch (error) {
      console.error("List consults error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  }
);

// ─── POST /api/consults ──────────────────────────────────────────────────────
router.post(
  "/",
  requireRole("DOCTOR"),
  async (req: Request, res: Response): Promise<void> => {
    const { patientId, transcript, isFollowUp, fulfilledFollowUpId } = req.body;

    if (!patientId) {
      res.status(400).json({ message: "patientId is required" });
      return;
    }

    const lockKey = `${patientId}:${req.user!.userId}`;

    const prev = pendingCreates.get(lockKey) ?? Promise.resolve();
    const current = prev.then(async () => {
      try {
        const existing = await prisma.consult.findFirst({
          where: {
            patientId,
            doctorId: req.user!.userId,
            finalized: false,
          },
          orderBy: { createdAt: "desc" },
        });

        if (existing) {
          await HIPAALogger.logAccess(req.user!.userId, "consult", existing.id, "READ", { context: "resume" });
          // Ensure patient status is IN_CONSULT when resuming
          await prisma.patient.update({
            where: { id: patientId },
            data: { status: "IN_CONSULT" },
          });
          res.json(existing);
          return;
        }

        await prisma.patient.update({
          where: { id: patientId },
          data: { status: "IN_CONSULT" },
        });

        // Encrypt transcript (clinical notes are PHI)
        const consult = await prisma.consult.create({
          data: {
            patientId,
            doctorId: req.user!.userId,
            transcript: transcript ? PHIEncryption.encrypt(transcript) : null,
            isFollowUp: isFollowUp || false,
            fulfilledFollowUpId: fulfilledFollowUpId || null,
          },
        });

        await HIPAALogger.logAccess(req.user!.userId, "consult", consult.id, "WRITE", { action: "create" });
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

// ─── GET /api/consults/:id ───────────────────────────────────────────────────
// HIPAA RBAC: Patient role can only access their own consults
router.get(
  "/:id",
  requireRole("DOCTOR", "PATIENT"),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const consultId = req.params.id as string;
      const userId = req.user!.userId;
      const userRole = req.user!.role;

      const consult = await prisma.consult.findUnique({
        where: { id: consultId },
      });

      if (!consult) {
        await HIPAALogger.logAccess(userId, "consult", consultId, "DENY", { reason: "Not found" });
        res.status(404).json({ message: "Consult not found" });
        return;
      }

      // HIPAA Access Control: patient can only read_own
      if (userRole === "PATIENT") {
        const user = await prisma.user.findUnique({ where: { id: userId } });
        const linkedPatient = await prisma.patient.findUnique({ where: { id: consult.patientId } });

        if (!user || !linkedPatient || user.aadhaarNumber !== linkedPatient.aadhaarNumber) {
          await HIPAALogger.logAccess(userId, "consult", consultId, "DENY", { reason: "RBAC — not own record" });
          res.status(403).json({ message: "Forbidden: You can only access your own records." });
          return;
        }
      }

      await HIPAALogger.logAccess(userId, "consult", consultId, "READ");
      res.json(consult);
    } catch (error) {
      console.error("Get consult error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  }
);

// ─── PATCH /api/consults/:id ─────────────────────────────────────────────────
router.patch(
  "/:id",
  requireRole("DOCTOR"),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const consultId = req.params.id as string;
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
        progressNote,
        prescription,
        symptoms,
      } = req.body;

      const data: Record<string, unknown> = {};

      // Encrypt all clinical narrative fields (HIPAA PHI at rest)
      if (transcript !== undefined) data.transcript = transcript ? PHIEncryption.encrypt(transcript) : null;
      if (soapSubjective !== undefined) data.soapSubjective = soapSubjective ? PHIEncryption.encrypt(soapSubjective) : null;
      if (soapObjective !== undefined) data.soapObjective = soapObjective ? PHIEncryption.encrypt(soapObjective) : null;
      if (soapAssessment !== undefined) data.soapAssessment = soapAssessment ? PHIEncryption.encrypt(soapAssessment) : null;
      if (soapPlan !== undefined) data.soapPlan = soapPlan ? PHIEncryption.encrypt(soapPlan) : null;
      if (patientSummary !== undefined) data.patientSummary = patientSummary ? PHIEncryption.encrypt(patientSummary) : null;

      // Non-PHI structured data stays plain for FHIR querying
      if (icdCodes !== undefined) data.icdCodes = icdCodes;
      if (followUpDate !== undefined) data.followUpDate = followUpDate ? new Date(followUpDate) : null;
      if (finalized !== undefined) data.finalized = finalized;
      if (progressNote !== undefined) data.progressNote = progressNote;
      if (prescription !== undefined) data.prescription = prescription;
      if (symptoms !== undefined) data.symptoms = symptoms;

      const consult = await prisma.consult.update({
        where: { id: consultId },
        data,
      });

      await HIPAALogger.logAccess(req.user!.userId, "consult", consultId, "WRITE", { action: "update" });

      // If finalized, handle patient status and FollowUp spawns/completions
      if (finalized) {
        await prisma.patient.update({
          where: { id: consult.patientId },
          data: { status: followUpDate ? "UNDER_TREATMENT" : "CURED" },
        });

        // Automatically spawn a new FollowUp if a date was strictly scheduled
        if (followUpDate) {
          await prisma.followUp.create({
            data: {
              patientId: consult.patientId,
              doctorId: consult.doctorId,
              baseConsultId: consult.id,
              followUpDate: new Date(followUpDate),
              status: "PENDING",
            }
          });
        }

        // If this consult was inherently a follow-up satisfying an older ticket, mark it completed
        if (consult.fulfilledFollowUpId) {
          await prisma.followUp.update({
            where: { id: consult.fulfilledFollowUpId },
            data: { status: "COMPLETED" },
          });
        }
      }

      res.json(consult);
    } catch (error) {
      console.error("Update consult error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  }
);

export default router;
