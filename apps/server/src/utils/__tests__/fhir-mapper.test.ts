import { describe, it, expect } from "bun:test";
import { FHIRMapper } from "../fhir-mapper.js";
import { PatientStatus } from "@prisma/client";

describe("FHIRMapper Service", () => {
    it("should map Prisma Patient to FHIR Patient", () => {
        const mockPatient = {
            id: "pat-123",
            name: "Ranjit Chaudhary",
            aadhaarNumber: "123456789012",
            dob: new Date("1990-01-01T00:00:00Z"),
            gender: "MALE",
            phone: "9876543210",
            bloodGroup: "O+",
            emergencyContact: "Mom: 1234",
            photoUrl: null,
            status: PatientStatus.WAITING,
            consultSummary: null,
            createdBy: "doc-123",
            createdAt: new Date(),
            updatedAt: new Date(),
        };

        const fhirPatient = FHIRMapper.toPatient(mockPatient);

        expect(fhirPatient.resourceType).toBe("Patient");
        expect(fhirPatient.id).toBe("pat-123");
        expect(fhirPatient.gender).toBe("male");
        expect(fhirPatient.birthDate).toBe("1990-01-01");
        expect(fhirPatient.identifier[0].value).toBe("123456789012");
        expect(fhirPatient.name[0].family).toBe("Chaudhary");
        expect(fhirPatient.name[0].given[0]).toBe("Ranjit");
        expect(fhirPatient.telecom[0].value).toBe("9876543210");
    });

    it("should handle patients with missing optional fields", () => {
        const mockPatient = {
            id: "pat-456",
            name: "John",
            aadhaarNumber: null,
            dob: null,
            gender: "",
            phone: null,
            bloodGroup: null,
            emergencyContact: null,
            photoUrl: null,
            status: PatientStatus.WAITING,
            consultSummary: null,
            createdBy: "doc-123",
            createdAt: new Date(),
            updatedAt: new Date(),
        };

        const fhirPatient = FHIRMapper.toPatient(mockPatient);

        expect(fhirPatient.resourceType).toBe("Patient");
        expect(fhirPatient.name[0].family).toBe("John");
        expect(fhirPatient.telecom.length).toBe(0);
        expect(fhirPatient.birthDate).toBeUndefined();
    });
});
