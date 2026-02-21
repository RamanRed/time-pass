import { BrowserRouter, Routes, Route } from "react-router-dom";
import SignInPage from "@/pages/auth/SignInPage";
import SignUpPage from "@/pages/auth/SignUpPage";
import { AuthGuard } from "@/components/shared/AuthGuard";
import { Layout } from "@/components/shared/Layout";
import { RoleRedirect } from "@/components/shared/RoleRedirect";
import NurseDashboard from "@/pages/nurse/NurseDashboard";
import AddPatient from "@/pages/nurse/AddPatient";
import DoctorDashboard from "@/pages/doctor/DoctorDashboard";
import ConsultPage from "@/pages/doctor/ConsultPage";
import PatientPortal from "@/pages/patient/PatientPortal";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public */}
        <Route path="/signin" element={<SignInPage />} />
        <Route path="/signup" element={<SignUpPage />} />

        {/* Protected */}
        <Route
          element={
            <AuthGuard>
              <Layout />
            </AuthGuard>
          }
        >
          <Route path="/nurse" element={<NurseDashboard />} />
          <Route path="/nurse/add-patient" element={<AddPatient />} />
          <Route path="/doctor" element={<DoctorDashboard />} />
          <Route path="/doctor/consult/:patientId" element={<ConsultPage />} />
          <Route path="/patient" element={<PatientPortal />} />
        </Route>

        {/* Catch-all */}
        <Route path="*" element={<RoleRedirect />} />
      </Routes>
    </BrowserRouter>
  );
}
