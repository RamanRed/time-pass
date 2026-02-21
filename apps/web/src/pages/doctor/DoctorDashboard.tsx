import { PageHeader } from "@/components/shared/PageHeader";
import { DoctorStatsCards } from "@/components/doctor/DoctorStatsCards";
import { WaitingPatientsTable } from "@/components/doctor/WaitingPatientsTable";
import { usePatients } from "@/hooks/usePatients";
import { useStats } from "@/hooks/useStats";

export default function DoctorDashboard() {
  const { patients, isLoading } = usePatients("WAITING");
  const { stats } = useStats("doctor");

  // Also get emergency patients
  const { patients: emergencyPatients } = usePatients("EMERGENCY");
  const allWaiting = [...patients, ...emergencyPatients];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Doctor Dashboard"
        subtitle="View waiting patients and start consultations"
      />
      <DoctorStatsCards stats={stats} />
      <div>
        <h2 className="mb-3 text-lg font-medium text-foreground">
          Waiting Patients
        </h2>
        {isLoading ? (
          <div className="flex items-center justify-center py-12 text-muted-foreground">
            Loading patients...
          </div>
        ) : (
          <WaitingPatientsTable patients={allWaiting} />
        )}
      </div>
    </div>
  );
}
