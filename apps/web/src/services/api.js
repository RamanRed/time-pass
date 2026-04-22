import axios from "axios";
const api = axios.create({
    baseURL: "/api",
    headers: { "Content-Type": "application/json" },
});
// Attach token to every request
api.interceptors.request.use((config) => {
    const token = localStorage.getItem("token");
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});
// Auth
export const authApi = {
    getMe: () => api.get("/auth/me").then((r) => r.data.user),
    sendAadhaarOtp: (data) => api.post("/auth/aadhaar/send-otp", data).then((r) => r.data),
    verifyAadhaarOtp: (data) => api.post("/auth/aadhaar/verify-otp", data).then((r) => r.data),
    aadhaarOnboard: (data) => api.post("/auth/aadhaar/onboard", data).then((r) => r.data),
    updateProfile: (data) => api.patch("/auth/profile", data).then((r) => r.data.user),
};
// Patients
export const patientApi = {
    list: (status) => api
        .get("/patients", { params: status ? { status } : {} })
        .then((r) => r.data),
    getById: (id) => api.get(`/patients/${id}`).then((r) => r.data),
    searchByAadhaar: (aadhaar) => api.get("/patients/search", { params: { aadhaar } }).then((r) => r.data),
    create: (data) => api.post("/patients", data).then((r) => r.data),
    update: (id, data) => api.patch(`/patients/${id}`, data).then((r) => r.data),
    revisit: (id, data) => api.post(`/patients/${id}/revisit`, data).then((r) => r.data),
    updateStatus: (id, status) => api.patch(`/patients/${id}/status`, { status }).then((r) => r.data),
};
// Consults
export const consultApi = {
    create: (data) => api.post("/consults", data).then((r) => r.data),
    getById: (id) => api.get(`/consults/${id}`).then((r) => r.data),
    update: (id, data) => api.patch(`/consults/${id}`, data).then((r) => r.data),
    getByPatient: (patientId) => api.get(`/patients/${patientId}/consults`).then((r) => r.data),
    listByDoctor: () => api.get("/consults").then((r) => r.data),
};
// Follow-Ups
export const followUpApi = {
    list: (doctorId) => api.get("/follow-ups", { params: doctorId ? { doctorId } : {} }).then((r) => r.data),
    getByPatient: (patientId) => api.get(`/follow-ups/patient/${patientId}`).then((r) => r.data),
    getById: (id) => api.get(`/follow-ups/${id}`).then((r) => r.data),
    updateStatus: (id, status) => api.patch(`/follow-ups/${id}/status`, { status }).then((r) => r.data),
};
// AI
export const aiApi = {
    analyze: (data) => api.post("/ai/analyze", data).then((r) => r.data),
    transcribe: (audio, mimeType) => api.post("/ai/transcribe", { audio, mimeType }).then((r) => r.data),
    summarize: (data) => api.post("/ai/summarize", data).then((r) => r.data),
    suggest: (symptoms) => api.post("/ai/suggest", { symptoms }).then((r) => r.data),
    suggestConfirm: (data) => api.post("/ai/suggest/confirm", data).then((r) => r.data),
};
// Upload
export const uploadApi = {
    image: (file) => {
        const formData = new FormData();
        formData.append("file", file);
        return api
            .post("/upload/image", formData, {
            headers: { "Content-Type": "multipart/form-data" },
        })
            .then((r) => r.data.url);
    },
};
// Appointments
export const appointmentApi = {
    create: (data) => api.post("/appointments", data).then((r) => r.data),
    list: (params) => api.get("/appointments", { params }).then((r) => r.data),
    listMine: () => api.get("/appointments/my").then((r) => r.data),
    getById: (id) => api.get(`/appointments/${id}`).then((r) => r.data),
    update: (id, data) => api.patch(`/appointments/${id}`, data).then((r) => r.data),
    updateStatus: (id, status) => api.patch(`/appointments/${id}/status`, { status }).then((r) => r.data),
};
// Follow-Up Calls
export const followUpCallApi = {
    cancel: (id) => api.patch(`/followup-calls/${id}/cancel`).then((r) => r.data),
    list: (params) => api.get("/followup-calls", { params }).then((r) => r.data),
    getById: (id) => api.get(`/followup-calls/${id}`).then((r) => r.data),
};
// Stats
export const statsApi = {
    nurse: () => api.get("/stats/nurse").then((r) => r.data),
    doctor: () => api.get("/stats/doctor").then((r) => r.data),
    patient: () => api.get("/stats/patient").then((r) => r.data),
};
export default api;
