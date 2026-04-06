import { describe, it } from "node:test";
import assert from "node:assert/strict";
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

        assert.equal(fhirPatient.resourceType, "Patient");
        assert.equal(fhirPatient.id, "pat-123");
        assert.equal(fhirPatient.gender, "male");
        assert.equal(fhirPatient.birthDate, "1990-01-01");
        assert.equal(fhirPatient.identifier[0].value, "123456789012");
        assert.equal(fhirPatient.name[0].family, "Chaudhary");
        assert.equal(fhirPatient.name[0].given[0], "Ranjit");
        assert.equal(fhirPatient.telecom[0].value, "9876543210");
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

        assert.equal(fhirPatient.resourceType, "Patient");
        assert.equal(fhirPatient.name[0].family, "John");
        assert.equal(fhirPatient.telecom.length, 0);
        assert.equal(fhirPatient.birthDate, undefined);
    });
});
