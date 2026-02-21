import { Router, Request, Response } from "express";
import { prisma } from "../lib/prisma.js";
import { requireRole } from "../middleware/auth.middleware.js";

const router = Router();

// GET /api/patients — list patients (optional ?status= filter)
router.get(
  "/",
  requireRole("NURSE", "DOCTOR"),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const { status } = req.query;
      const where = status ? { status: status as string } : {};
      const patients = await prisma.patient.findMany({
        where,
        include: { vitals: true },
        orderBy: { createdAt: "desc" },
      });
      res.json(patients);
    } catch (error) {
      console.error("List patients error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  }
);

// GET /api/patients/:id — single patient with vitals + consults
router.get(
  "/:id",
  requireRole("NURSE", "DOCTOR"),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const patient = await prisma.patient.findUnique({
        where: { id: req.params.id },
        include: { vitals: true, consults: { orderBy: { createdAt: "desc" } } },
      });
      if (!patient) {
        res.status(404).json({ message: "Patient not found" });
        return;
      }
      res.json(patient);
    } catch (error) {
      console.error("Get patient error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  }
);

// POST /api/patients — create patient + vitals in one transaction
router.post(
  "/",
  requireRole("NURSE"),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const { name, age, gender, phone, status, vitals } = req.body;

      if (!name || !age || !gender) {
        res.status(400).json({ message: "Name, age, and gender are required" });
        return;
      }

      const patient = await prisma.patient.create({
        data: {
          name,
          age: Number(age),
          gender,
          phone: phone || null,
          status: status || "WAITING",
          createdBy: req.user!.userId,
          vitals: vitals
            ? {
                create: {
                  bloodPressure: vitals.bloodPressure || null,
                  heartRate: vitals.heartRate ? Number(vitals.heartRate) : null,
                  temperature: vitals.temperature
                    ? Number(vitals.temperature)
                    : null,
                  oxygenSat: vitals.oxygenSat ? Number(vitals.oxygenSat) : null,
                  bloodGlucose: vitals.bloodGlucose
                    ? Number(vitals.bloodGlucose)
                    : null,
                  weight: vitals.weight ? Number(vitals.weight) : null,
                  height: vitals.height ? Number(vitals.height) : null,
                  symptoms: vitals.symptoms || [],
                  notes: vitals.notes || null,
                },
              }
            : undefined,
        },
        include: { vitals: true },
      });

      res.status(201).json(patient);
    } catch (error) {
      console.error("Create patient error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  }
);

// PATCH /api/patients/:id/status — update patient status
router.patch(
  "/:id/status",
  requireRole("NURSE", "DOCTOR"),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const { status } = req.body;
      const validStatuses = ["WAITING", "IN_CONSULT", "COMPLETED", "EMERGENCY"];
      if (!status || !validStatuses.includes(status)) {
        res.status(400).json({ message: "Invalid status" });
        return;
      }

      const patient = await prisma.patient.update({
        where: { id: req.params.id },
        data: { status },
        include: { vitals: true },
      });
      res.json(patient);
    } catch (error) {
      console.error("Update status error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  }
);

// GET /api/patients/:id/consults — consults for a patient
router.get(
  "/:id/consults",
  requireRole("DOCTOR", "PATIENT"),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const consults = await prisma.consult.findMany({
        where: { patientId: req.params.id },
        orderBy: { createdAt: "desc" },
      });
      res.json(consults);
    } catch (error) {
      console.error("Get patient consults error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  }
);

export default router;
