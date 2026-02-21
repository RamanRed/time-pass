import { useNavigate } from "react-router-dom";
import { UserPlus, AlertCircle } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";
import { NurseStatsCards } from "@/components/nurse/NurseStatsCards";
import { PatientQueueTable } from "@/components/nurse/PatientQueueTable";
import { usePatients } from "@/hooks/usePatients";
import { useCreatePatient } from "@/hooks/useCreatePatient";
import { useStats } from "@/hooks/useStats";

export default function NurseDashboard() {
  const navigate = useNavigate();
  const { patients, isLoading, refetch } = usePatients();
  const { stats } = useStats("nurse");
  const { createPatient, isSubmitting: isCreatingEmergency } = useCreatePatient();

  const handleQuickEmergency = async () => {
    try {
      await createPatient({
        name: `Emergency Patient (${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})`,
        gender: "Other", // Required fields with placeholders
        status: "EMERGENCY",
        vitals: { symptoms: ["Emergency admission"], notes: "Created via Quick Add" }
      });
      refetch(); // Refresh the queue
    } catch (err) {
      console.error("Failed to quick-add emergency", err);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Nurse Dashboard"
        subtitle="Manage patient queue and triage"
        actionLabel="Add Patient"
        actionIcon={UserPlus}
        onAction={() => navigate("/nurse/add-patient")}
      >
        <Button
          variant="destructive"
          size="sm"
          onClick={handleQuickEmergency}
          disabled={isCreatingEmergency}
        >
          <AlertCircle className="mr-2 h-4 w-4" />
          {isCreatingEmergency ? "Adding..." : "Quick Emergency"}
        </Button>
      </PageHeader>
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
