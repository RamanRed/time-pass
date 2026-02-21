// ─── Enums ───

export type Role = "NURSE" | "DOCTOR" | "PATIENT";

export type PatientStatus = "WAITING" | "IN_CONSULT" | "COMPLETED" | "EMERGENCY";

export type AppointmentType = "followUpCall" | "inClinic" | "videoConsultation";

export type AppointmentReason =
  | "FollowUp"
  | "FeverCold"
  | "RoutineCheckUp"
  | "PainInjury"
  | "SkinIssues"
  | "DigestiveIssues"
  | "MentalHealth"
  | "Other";

export type AppointmentStatus = "pending" | "confirmed" | "completed" | "cancelled";

// ─── Auth ───

export interface AuthResponse {
  token: string;
  user: UserPublic;
}

export interface UserPublic {
  id: string;
  name: string;
  role: Role;
  phone?: string | null;
  email?: string | null;
  specialization?: string | null;
  photoUrl?: string | null;
  dob?: string | null;
  gender?: string | null;
  bloodGroup?: string | null;
  emergencyContact?: string | null;
}

export interface UpdateProfilePayload {
  name?: string;
  phone?: string;
  email?: string;
  specialization?: string;
  photoUrl?: string;
  dob?: string;
  gender?: string;
  bloodGroup?: string;
  emergencyContact?: string;
}

// ─── Aadhaar Auth ───

export interface AadhaarSendOtpPayload {
  aadhaarNumber: string;
}

export interface AadhaarVerifyOtpPayload {
  aadhaarNumber: string;
  otp: string;
}

export interface AadhaarOnboardPayload {
  aadhaarNumber: string;
  name: string;
  dob?: string;
  gender?: string;
  bloodGroup?: string;
  emergencyContact?: string;
}

export type AadhaarVerifyOtpResponse =
  | AuthResponse
  | { needsOnboarding: true; aadhaarNumber: string };

// ─── Patient ───

export interface Patient {
  id: string;
  name: string;
  aadhaarNumber?: string | null;
  dob?: string | null;
  gender: string;
  phone?: string | null;
  bloodGroup?: string | null;
  emergencyContact?: string | null;
  photoUrl?: string | null;
  status: PatientStatus;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  vitals?: Vitals | null;
}

export type PatientSearchResult =
  | { source: "patient"; patient: Patient }
  | { source: "user"; user: { name: string; dob?: string | null; gender?: string | null; bloodGroup?: string | null; emergencyContact?: string | null } };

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

export interface ConsultWithPatient extends Consult {
  patient: { id: string; name: string };
}

// ─── Appointment ───

export interface Appointment {
  id: string;
  patientId: string;
  patient?: { id: string; name: string };
  doctorId?: string | null;
  doctorName?: string | null;
  type: AppointmentType;
  reason?: AppointmentReason | null;
  symptoms?: string | null;
  preferredDate: string;
  timeSlot: string;
  mobile: string;
  status: AppointmentStatus;
  roomId?: string | null;
  videoLink?: string | null;
  createdAt: string;
  updatedAt: string;
}

// ─── API Responses ───

export interface ApiError {
  message: string;
}
