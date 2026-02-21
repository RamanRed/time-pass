import type { Patient } from "@vox/shared-types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { User, Phone, Droplets, AlertCircle } from "lucide-react";
import { getAge } from "@/lib/utils";
import { StatusBadge } from "./StatusBadge";

interface PatientInfoCardProps {
  patient: Patient;
}

export function PatientInfoCard({ patient }: PatientInfoCardProps) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base">Patient Info</CardTitle>
          <StatusBadge status={patient.status} />
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted">
            <User className="h-5 w-5 text-muted-foreground" />
          </div>
          <div>
            <p className="font-medium text-foreground">{patient.name}</p>
            <p className="text-sm text-muted-foreground">
              {getAge(patient.dob)} yrs &middot; {patient.gender}
            </p>
          </div>
        </div>
        {patient.phone && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Phone className="h-3.5 w-3.5" />
            {patient.phone}
          </div>
        )}
        {patient.aadhaarNumber && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <User className="h-3.5 w-3.5" />
            Aadhaar: {patient.aadhaarNumber}
          </div>
        )}
        {patient.bloodGroup && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Droplets className="h-3.5 w-3.5" />
            Blood Group: {patient.bloodGroup}
          </div>
        )}
        {patient.emergencyContact && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <AlertCircle className="h-3.5 w-3.5" />
            Emergency: {patient.emergencyContact}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
