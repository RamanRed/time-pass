import { Router, Request, Response } from "express";
import { prisma } from "../lib/prisma.js";
import { requireRole } from "../middleware/auth.middleware.js";
import { PHIEncryption } from "../services/phi-encryption.js";
import { HIPAALogger } from "../services/hipaa-logger.js";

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

      await HIPAALogger.logAccess(req.user!.userId, "doctor_consults", null, "READ");

      // Decrypt sensitive info
      const decryptedConsults = consults.map(c => ({
        ...c,
        transcript: c.transcript ? PHIEncryption.decrypt(c.transcript) : null,
        soapSubjective: c.soapSubjective ? PHIEncryption.decrypt(c.soapSubjective) : null,
        soapObjective: c.soapObjective ? PHIEncryption.decrypt(c.soapObjective) : null,
        soapAssessment: c.soapAssessment ? PHIEncryption.decrypt(c.soapAssessment) : null,
        soapPlan: c.soapPlan ? PHIEncryption.decrypt(c.soapPlan) : null,
        patientSummary: c.patientSummary ? PHIEncryption.decrypt(c.patientSummary) : null,
      }));

      res.json(decryptedConsults);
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
          await HIPAALogger.logAccess(req.user!.userId, "consult", existing.id, "READ", { context: "Resume existing consult" });

          if (existing.transcript) existing.transcript = PHIEncryption.decrypt(existing.transcript) || existing.transcript;
          if (existing.soapSubjective) existing.soapSubjective = PHIEncryption.decrypt(existing.soapSubjective) || existing.soapSubjective;
          if (existing.soapObjective) existing.soapObjective = PHIEncryption.decrypt(existing.soapObjective) || existing.soapObjective;
          if (existing.soapAssessment) existing.soapAssessment = PHIEncryption.decrypt(existing.soapAssessment) || existing.soapAssessment;
          if (existing.soapPlan) existing.soapPlan = PHIEncryption.decrypt(existing.soapPlan) || existing.soapPlan;
          if (existing.patientSummary) existing.patientSummary = PHIEncryption.decrypt(existing.patientSummary) || existing.patientSummary;

          res.json(existing);
          return;
        }

        // Set patient status to IN_CONSULT
        await prisma.patient.update({
          where: { id: patientId },
          data: { status: "IN_CONSULT" },
        });

        const encryptedTranscript = transcript ? PHIEncryption.encrypt(transcript) : null;

        const consult = await prisma.consult.create({
          data: {
            patientId,
            doctorId: req.user!.userId,
            transcript: encryptedTranscript,
          },
        });

        await HIPAALogger.logAccess(req.user!.userId, "consult", consult.id, "WRITE", { action: "create" });

        // Decrypt before returning
        if (consult.transcript) consult.transcript = PHIEncryption.decrypt(consult.transcript) || consult.transcript;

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
// CRITICAL FIX: RBAC check for PATIENT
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
        include: { patient: { select: { id: true, aadhaarNumber: true } } }, // Fetch patient relation to check access
      });

      if (!consult) {
        await HIPAALogger.logAccess(userId, "consult", consultId, "DENY", { reason: "Not Found" });
        res.status(404).json({ message: "Consult not found" });
        return;
      }

      // RBAC Validation
      if (userRole === "PATIENT") {
        const user = await prisma.user.findUnique({ where: { id: userId } });

        const userAadhaar = user?.aadhaarNumber ? PHIEncryption.decrypt(user.aadhaarNumber) || user.aadhaarNumber : null;
        const patientAadhaar = consult.patient?.aadhaarNumber ? PHIEncryption.decrypt(consult.patient.aadhaarNumber) || consult.patient.aadhaarNumber : null;

        if (!user || userAadhaar !== patientAadhaar) {
          await HIPAALogger.logAccess(userId, "consult", consultId, "DENY", { reason: "RBAC mismatch on consult" });
          res.status(403).json({ message: "Forbidden: You do not have access to this consult." });
          return;
        }
      }

      await HIPAALogger.logAccess(userId, "consult", consultId, "READ");

      // Decrypt
      if (consult.transcript) consult.transcript = PHIEncryption.decrypt(consult.transcript) || consult.transcript;
      if (consult.soapSubjective) consult.soapSubjective = PHIEncryption.decrypt(consult.soapSubjective) || consult.soapSubjective;
      if (consult.soapObjective) consult.soapObjective = PHIEncryption.decrypt(consult.soapObjective) || consult.soapObjective;
      if (consult.soapAssessment) consult.soapAssessment = PHIEncryption.decrypt(consult.soapAssessment) || consult.soapAssessment;
      if (consult.soapPlan) consult.soapPlan = PHIEncryption.decrypt(consult.soapPlan) || consult.soapPlan;
      if (consult.patientSummary) consult.patientSummary = PHIEncryption.decrypt(consult.patientSummary) || consult.patientSummary;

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
      } = req.body;

      const data: Record<string, unknown> = {};

      // Encrypt incoming PHI
      if (transcript !== undefined) data.transcript = transcript ? PHIEncryption.encrypt(transcript) : null;
      if (soapSubjective !== undefined) data.soapSubjective = soapSubjective ? PHIEncryption.encrypt(soapSubjective) : null;
      if (soapObjective !== undefined) data.soapObjective = soapObjective ? PHIEncryption.encrypt(soapObjective) : null;
      if (soapAssessment !== undefined) data.soapAssessment = soapAssessment ? PHIEncryption.encrypt(soapAssessment) : null;
      if (soapPlan !== undefined) data.soapPlan = soapPlan ? PHIEncryption.encrypt(soapPlan) : null;

      if (icdCodes !== undefined) data.icdCodes = icdCodes; // Structured data, low sensitivity, leaving plaintext for FHIR queries
      if (patientSummary !== undefined) data.patientSummary = patientSummary ? PHIEncryption.encrypt(patientSummary) : null;
      if (followUpDate !== undefined) data.followUpDate = followUpDate ? new Date(followUpDate) : null;
      if (finalized !== undefined) data.finalized = finalized;

      const consult = await prisma.consult.update({
        where: { id: consultId },
        data,
      });

      await HIPAALogger.logAccess(req.user!.userId, "consult", consultId, "WRITE", { action: "update_soap" });

      // If finalized, set patient to COMPLETED
      if (finalized) {
        await prisma.patient.update({
          where: { id: consult.patientId },
          data: { status: "COMPLETED" },
        });
      }

      // Decrypt for response
      if (consult.transcript) consult.transcript = PHIEncryption.decrypt(consult.transcript) || consult.transcript;
      if (consult.soapSubjective) consult.soapSubjective = PHIEncryption.decrypt(consult.soapSubjective) || consult.soapSubjective;
      if (consult.soapObjective) consult.soapObjective = PHIEncryption.decrypt(consult.soapObjective) || consult.soapObjective;
      if (consult.soapAssessment) consult.soapAssessment = PHIEncryption.decrypt(consult.soapAssessment) || consult.soapAssessment;
      if (consult.soapPlan) consult.soapPlan = PHIEncryption.decrypt(consult.soapPlan) || consult.soapPlan;
      if (consult.patientSummary) consult.patientSummary = PHIEncryption.decrypt(consult.patientSummary) || consult.patientSummary;

      res.json(consult);
    } catch (error) {
      console.error("Update consult error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  }
);

export default router;
