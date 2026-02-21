import { useState, useEffect } from "react";
import type { Consult } from "@vox/shared-types";
import { PageHeader } from "@/components/shared/PageHeader";
import { PatientStatsCards } from "@/components/patient/PatientStatsCards";
import { ConsultSummaryCard } from "@/components/patient/ConsultSummaryCard";
import { EmptyState } from "@/components/shared/EmptyState";
import { useStats } from "@/hooks/useStats";
import { consultApi } from "@/services/api";
import { FileText } from "lucide-react";

export default function PatientPortal() {
  const { stats } = useStats("patient");
  const [consults, setConsults] = useState<Consult[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // For demo purposes, fetch all consults that are finalized
    // In production, this would be scoped to the logged-in patient
    setIsLoading(true);
    consultApi
      .getByPatient("all")
      .then(setConsults)
      .catch(() => setConsults([]))
      .finally(() => setIsLoading(false));
  }, []);

  const finalizedConsults = consults.filter((c) => c.finalized);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Patient Portal"
        subtitle="View your consultation summaries and follow-ups"
      />
      <PatientStatsCards stats={stats} />

      <div>
        <h2 className="mb-3 text-lg font-medium text-foreground">
          Consultation History
        </h2>
        {isLoading ? (
          <div className="flex items-center justify-center py-12 text-muted-foreground">
            Loading consultations...
          </div>
        ) : finalizedConsults.length === 0 ? (
          <EmptyState
            icon={FileText}
            title="No consultations yet"
            description="Your consultation summaries will appear here after your doctor finalizes them."
          />
        ) : (
          <div className="space-y-4">
            {finalizedConsults.map((consult) => (
              <ConsultSummaryCard key={consult.id} consult={consult} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
