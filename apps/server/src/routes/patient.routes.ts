import { Router, Request, Response } from "express";
import { prisma } from "../lib/prisma.js";
import { requireRole } from "../middleware/auth.middleware.js";

const router: Router = Router();

// GET /api/patients/search?aadhaar= — find patient or user by Aadhaar
router.get(
  "/search",
  requireRole("NURSE", "DOCTOR"),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const { aadhaar } = req.query;
      if (!aadhaar || typeof aadhaar !== "string" || !/^\d{12}$/.test(aadhaar.trim())) {
        res.status(400).json({ message: "Valid 12-digit Aadhaar number is required" });
        return;
      }

      const aadhaarNumber = aadhaar.trim();

      // 1. Check Patient records (most recent visit)
      const patient = await prisma.patient.findUnique({
        where: { aadhaarNumber },
        include: { vitals: true },
      });

      if (patient) {
        res.json({ source: "patient", patient });
        return;
      }

      // 2. Check User records (registered but no patient visit yet)
      const user = await prisma.user.findUnique({
        where: { aadhaarNumber },
        select: { name: true, dob: true, gender: true, bloodGroup: true, emergencyContact: true },
      });

      if (user && user.name) {
        res.json({ source: "user", user });
        return;
      }

      res.status(404).json({ message: "No patient found with this Aadhaar number" });
    } catch (error) {
      console.error("Search patient error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  }
);

// GET /api/patients — list patients (optional ?status= filter)
router.get(
  "/",
  requireRole("NURSE", "DOCTOR"),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const { status } = req.query;
      const where: any = status ? { status: status as string } : {};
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
        where: { id: req.params.id as string },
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
      const { name, gender, phone, dob, aadhaarNumber, bloodGroup, emergencyContact, status, vitals } = req.body;

      if (!name || !gender) {
        res.status(400).json({ message: "Name and gender are required" });
        return;
      }

      // 1. Prepare vitals payload
      const vitalsPayload = vitals
        ? {
          bloodPressure: vitals.bloodPressure || null,
          heartRate: vitals.heartRate ? Number(vitals.heartRate) : null,
          temperature: vitals.temperature ? Number(vitals.temperature) : null,
          oxygenSat: vitals.oxygenSat ? Number(vitals.oxygenSat) : null,
          bloodGlucose: vitals.bloodGlucose ? Number(vitals.bloodGlucose) : null,
          weight: vitals.weight ? Number(vitals.weight) : null,
          height: vitals.height ? Number(vitals.height) : null,
          symptoms: vitals.symptoms || [],
          notes: vitals.notes || null,
        }
        : undefined;

      let patient;

      // 2. Upsert if we have an Aadhaar number, otherwise just Create
      if (aadhaarNumber) {
        patient = await prisma.patient.upsert({
          where: { aadhaarNumber },
          update: {
            name,
            gender,
            phone: phone || null,
            dob: dob ? new Date(dob) : null,
            bloodGroup: bloodGroup || null,
            emergencyContact: emergencyContact || null,
            status: status || "WAITING",
            // For returning patients, we update/create their current vitals
            vitals: vitalsPayload
              ? {
                upsert: {
                  create: vitalsPayload,
                  update: vitalsPayload,
                },
              }
              : undefined,
          },
          create: {
            name,
            gender,
            phone: phone || null,
            dob: dob ? new Date(dob) : null,
            aadhaarNumber,
            bloodGroup: bloodGroup || null,
            emergencyContact: emergencyContact || null,
            status: status || "WAITING",
            createdBy: req.user!.userId,
            vitals: vitalsPayload ? { create: vitalsPayload } : undefined,
          },
          include: { vitals: true },
        });
      } else {
        patient = await prisma.patient.create({
          data: {
            name,
            gender,
            phone: phone || null,
            dob: dob ? new Date(dob) : null,
            bloodGroup: bloodGroup || null,
            emergencyContact: emergencyContact || null,
            status: status || "WAITING",
            createdBy: req.user!.userId,
            vitals: vitalsPayload ? { create: vitalsPayload } : undefined,
          },
          include: { vitals: true },
        });
      }

      res.status(201).json(patient);
    } catch (error: any) {
      if (error?.code === "P2002") {
        const target = error.meta?.target;
        if (Array.isArray(target) && target.includes("aadhaarNumber")) {
          res.status(409).json({ message: "A patient with this Aadhaar number already exists" });
          return;
        }
        res.status(409).json({ message: "A patient with these details already exists" });
        return;
      }
      console.error("Create patient error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  }
);

// POST /api/patients/:id/revisit — re-queue a returning patient with new vitals
router.post(
  "/:id/revisit",
  requireRole("NURSE"),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const { name, gender, phone, dob, bloodGroup, emergencyContact, status, vitals } = req.body;

      // Update demographics + status
      const patientData: Record<string, unknown> = {
        status: status || "WAITING",
      };
      if (name !== undefined) patientData.name = name;
      if (dob !== undefined) patientData.dob = dob ? new Date(dob) : null;
      if (gender !== undefined) patientData.gender = gender;
      if (phone !== undefined) patientData.phone = phone || null;
      if (bloodGroup !== undefined) patientData.bloodGroup = bloodGroup || null;
      if (emergencyContact !== undefined) patientData.emergencyContact = emergencyContact || null;

      // Upsert vitals
      if (vitals) {
        patientData.vitals = {
          upsert: {
            create: {
              bloodPressure: vitals.bloodPressure || null,
              heartRate: vitals.heartRate ? Number(vitals.heartRate) : null,
              temperature: vitals.temperature ? Number(vitals.temperature) : null,
              oxygenSat: vitals.oxygenSat ? Number(vitals.oxygenSat) : null,
              bloodGlucose: vitals.bloodGlucose ? Number(vitals.bloodGlucose) : null,
              weight: vitals.weight ? Number(vitals.weight) : null,
              height: vitals.height ? Number(vitals.height) : null,
              symptoms: vitals.symptoms || [],
              notes: vitals.notes || null,
            },
            update: {
              bloodPressure: vitals.bloodPressure || null,
              heartRate: vitals.heartRate ? Number(vitals.heartRate) : null,
              temperature: vitals.temperature ? Number(vitals.temperature) : null,
              oxygenSat: vitals.oxygenSat ? Number(vitals.oxygenSat) : null,
              bloodGlucose: vitals.bloodGlucose ? Number(vitals.bloodGlucose) : null,
              weight: vitals.weight ? Number(vitals.weight) : null,
              height: vitals.height ? Number(vitals.height) : null,
              symptoms: vitals.symptoms || [],
              notes: vitals.notes || null,
              recordedAt: new Date(),
            },
          },
        };
      }

      const patient = await prisma.patient.update({
        where: { id: req.params.id },
        data: patientData,
        include: { vitals: true },
      });

      res.json(patient);
    } catch (error) {
      console.error("Revisit patient error:", error);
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
        where: { id: req.params.id as string },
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

// PATCH /api/patients/:id — update patient demographics
router.patch(
  "/:id",
  requireRole("NURSE"),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const { name, dob, gender, phone, bloodGroup, emergencyContact, aadhaarNumber, vitals } = req.body;

      const data: Record<string, unknown> = {};
      if (name !== undefined) data.name = name;
      if (dob !== undefined) data.dob = dob ? new Date(dob) : null;
      if (gender !== undefined) data.gender = gender;
      if (phone !== undefined) data.phone = phone || null;
      if (bloodGroup !== undefined) data.bloodGroup = bloodGroup || null;
      if (emergencyContact !== undefined) data.emergencyContact = emergencyContact || null;
      if (aadhaarNumber !== undefined) data.aadhaarNumber = aadhaarNumber || null;

      if (vitals !== undefined) {
        const vitalsPayload = {
          bloodPressure: vitals.bloodPressure || null,
          heartRate: vitals.heartRate ? Number(vitals.heartRate) : null,
          temperature: vitals.temperature ? Number(vitals.temperature) : null,
          oxygenSat: vitals.oxygenSat ? Number(vitals.oxygenSat) : null,
          bloodGlucose: vitals.bloodGlucose ? Number(vitals.bloodGlucose) : null,
          weight: vitals.weight ? Number(vitals.weight) : null,
          height: vitals.height ? Number(vitals.height) : null,
          symptoms: vitals.symptoms || [],
          notes: vitals.notes || null,
        };
        data.vitals = {
          upsert: {
            create: vitalsPayload,
            update: vitalsPayload,
          },
        };
      }

      if (Object.keys(data).length === 0) {
        res.status(400).json({ message: "No fields to update" });
        return;
      }

      const patient = await prisma.patient.update({
        where: { id: req.params.id as string },
        data,
        include: { vitals: true },
      });
      res.json(patient);
    } catch (error) {
      console.error("Update patient error:", error);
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
        where: { patientId: req.params.id as string },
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
