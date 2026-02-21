import type { Vitals } from "@vox/shared-types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Heart,
  Thermometer,
  Droplets,
  Activity,
  Weight,
  Ruler,
} from "lucide-react";

interface VitalsDisplayProps {
  vitals: Vitals;
}

interface VitalItemProps {
  icon: React.ElementType;
  label: string;
  value: string | number | null | undefined;
  unit: string;
}

function VitalItem({ icon: Icon, label, value, unit }: VitalItemProps) {
  if (value == null) return null;
  return (
    <div className="flex items-center gap-2">
      <Icon className="h-4 w-4 text-muted-foreground" />
      <div>
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-sm font-medium">
          {value} <span className="text-xs text-muted-foreground">{unit}</span>
        </p>
      </div>
    </div>
  );
}

export function VitalsDisplay({ vitals }: VitalsDisplayProps) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Vitals</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-4">
          <VitalItem
            icon={Activity}
            label="Blood Pressure"
            value={vitals.bloodPressure}
            unit="mmHg"
          />
          <VitalItem
            icon={Heart}
            label="Heart Rate"
            value={vitals.heartRate}
            unit="bpm"
          />
          <VitalItem
            icon={Thermometer}
            label="Temperature"
            value={vitals.temperature}
            unit="°F"
          />
          <VitalItem
            icon={Droplets}
            label="SpO2"
            value={vitals.oxygenSat}
            unit="%"
          />
          <VitalItem
            icon={Droplets}
            label="Blood Glucose"
            value={vitals.bloodGlucose}
            unit="mg/dL"
          />
          <VitalItem
            icon={Weight}
            label="Weight"
            value={vitals.weight}
            unit="kg"
          />
          <VitalItem
            icon={Ruler}
            label="Height"
            value={vitals.height}
            unit="cm"
          />
        </div>
      </CardContent>
    </Card>
  );
}
