import { useNavigate } from "react-router-dom";
import { UserPlus } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { NurseStatsCards } from "@/components/nurse/NurseStatsCards";
import { PatientQueueTable } from "@/components/nurse/PatientQueueTable";
import { usePatients } from "@/hooks/usePatients";
import { useStats } from "@/hooks/useStats";

export default function NurseDashboard() {
  const navigate = useNavigate();
  const { patients, isLoading, refetch } = usePatients();
  const { stats } = useStats("nurse");

  return (
    <div className="space-y-6">
      <PageHeader
        title="Nurse Dashboard"
        subtitle="Manage patient queue and triage"
        actionLabel="Add Patient"
        actionIcon={UserPlus}
        onAction={() => navigate("/nurse/add-patient")}
      />
      <NurseStatsCards stats={stats} />
      <div>
        <h2 className="mb-3 text-lg font-medium text-foreground">
          Patient Queue
        </h2>
        {isLoading ? (
          <div className="flex items-center justify-center py-12 text-muted-foreground">
            Loading patients...
          </div>
        ) : (
          <PatientQueueTable patients={patients} />
        )}
      </div>
    </div>
  );
}
