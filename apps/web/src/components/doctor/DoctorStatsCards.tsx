import { Clock, Stethoscope, CheckCircle } from "lucide-react";
import { StatsCard } from "@/components/shared/StatsCard";
import { StatsGrid } from "@/components/shared/StatsGrid";
import type { DoctorStats } from "@/hooks/useStats";

interface DoctorStatsCardsProps {
  stats: DoctorStats | null;
}

export function DoctorStatsCards({ stats }: DoctorStatsCardsProps) {
  return (
    <StatsGrid>
      <StatsCard
        label="Waiting"
        value={stats?.waiting ?? 0}
        icon={Clock}
        iconColor="text-amber-600"
      />
      <StatsCard
        label="In Consult"
        value={stats?.inConsult ?? 0}
        icon={Stethoscope}
        iconColor="text-blue-600"
      />
      <StatsCard
        label="Completed Today"
        value={stats?.completedToday ?? 0}
        icon={CheckCircle}
        iconColor="text-green-600"
      />
    </StatsGrid>
  );
}
