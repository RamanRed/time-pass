import type { Patient } from "@vox/shared-types";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { PatientInfoCard } from "@/components/shared/PatientInfoCard";
import { VitalsDisplay } from "@/components/shared/VitalsDisplay";
import { SymptomsDisplay } from "@/components/shared/SymptomsDisplay";

interface PatientDetailDialogProps {
  patient: Patient | null;
  open: boolean;
  onClose: () => void;
}

export function PatientDetailDialog({
  patient,
  open,
  onClose,
}: PatientDetailDialogProps) {
  if (!patient) return null;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-h-[85vh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Patient Details</DialogTitle>
          <DialogDescription>
            Full details for {patient.name}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <PatientInfoCard patient={patient} />
          {patient.vitals && <VitalsDisplay vitals={patient.vitals} />}
          {patient.vitals && patient.vitals.symptoms.length > 0 && (
            <SymptomsDisplay symptoms={patient.vitals.symptoms} />
          )}
          {patient.vitals?.notes && (
            <div>
              <p className="text-sm font-medium text-foreground">Notes</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {patient.vitals.notes}
              </p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
