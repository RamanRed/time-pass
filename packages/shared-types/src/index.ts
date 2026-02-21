// ─── Enums ───

export type Role = "NURSE" | "DOCTOR" | "PATIENT";

export type PatientStatus = "WAITING" | "IN_CONSULT" | "COMPLETED" | "EMERGENCY";

// ─── Auth ───

export interface SignUpPayload {
  name: string;
  email: string;
  password: string;
  role: Role;
}

export interface SignInPayload {
  email: string;
  password: string;
}

export interface AuthResponse {
  token: string;
  user: UserPublic;
}

export interface UserPublic {
  id: string;
  name: string;
  email: string;
  role: Role;
}

// ─── Patient ───

export interface Patient {
  id: string;
  name: string;
  age: number;
  gender: string;
  phone?: string | null;
  photoUrl?: string | null;
  status: PatientStatus;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  vitals?: Vitals | null;
}

// ─── Vitals ───

export interface Vitals {
  id: string;
  patientId: string;
  bloodPressure?: string | null;
  heartRate?: number | null;
  temperature?: number | null;
  oxygenSat?: number | null;
  bloodGlucose?: number | null;
  weight?: number | null;
  height?: number | null;
  symptoms: string[];
  notes?: string | null;
  recordedAt: string;
}

// ─── Consult ───

export interface IcdCode {
  code: string;
  description: string;
}

export interface Consult {
  id: string;
  patientId: string;
  doctorId: string;
  transcript?: string | null;
  soapSubjective?: string | null;
  soapObjective?: string | null;
  soapAssessment?: string | null;
  soapPlan?: string | null;
  icdCodes?: IcdCode[] | null;
  patientSummary?: string | null;
  followUpDate?: string | null;
  finalized: boolean;
  createdAt: string;
  updatedAt: string;
}

// ─── API Responses ───

export interface ApiError {
  message: string;
}
