import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { PatientInfoForm } from "@/components/nurse/PatientInfoForm";
import { VitalsForm } from "@/components/nurse/VitalsForm";
import { SymptomsInput } from "@/components/nurse/SymptomsInput";
import { useCreatePatient } from "@/hooks/useCreatePatient";

export default function AddPatient() {
  const navigate = useNavigate();
  const { createPatient, isSubmitting, error } = useCreatePatient();

  const [patientInfo, setPatientInfo] = useState({
    name: "",
    age: "",
    gender: "",
    phone: "",
  });

  const [vitals, setVitals] = useState({
    bloodPressure: "",
    heartRate: "",
    temperature: "",
    oxygenSat: "",
    bloodGlucose: "",
    weight: "",
    height: "",
  });

  const [symptoms, setSymptoms] = useState<string[]>([]);
  const [notes, setNotes] = useState("");
  const [isEmergency, setIsEmergency] = useState(false);

  function handlePatientChange(field: string, value: string) {
    setPatientInfo((prev) => ({ ...prev, [field]: value }));
  }

  function handleVitalsChange(field: string, value: string) {
    setVitals((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    try {
      await createPatient({
        name: patientInfo.name,
        age: patientInfo.age,
        gender: patientInfo.gender,
        phone: patientInfo.phone || undefined,
        status: isEmergency ? "EMERGENCY" : "WAITING",
        vitals: { ...vitals, symptoms, notes },
      });
      navigate("/nurse");
    } catch {
      // error is set by the hook
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => navigate("/nurse")}
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <PageHeader
          title="Add Patient"
          subtitle="Register a new patient and record vitals"
        />
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Patient Info */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Patient Information</CardTitle>
          </CardHeader>
          <CardContent>
            <PatientInfoForm
              values={patientInfo}
              onChange={handlePatientChange}
            />
          </CardContent>
        </Card>

        {/* Vitals */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Vitals</CardTitle>
          </CardHeader>
          <CardContent>
            <VitalsForm values={vitals} onChange={handleVitalsChange} />
          </CardContent>
        </Card>

        {/* Symptoms */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Symptoms</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <SymptomsInput symptoms={symptoms} onChange={setSymptoms} />
            <Separator />
            <div className="space-y-2">
              <Label htmlFor="notes">Additional Notes</Label>
              <Textarea
                id="notes"
                placeholder="Any additional observations..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
              />
            </div>
          </CardContent>
        </Card>

        {/* Actions */}
        <Card>
          <CardContent className="flex items-center justify-between pt-6">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={isEmergency}
                onChange={(e) => setIsEmergency(e.target.checked)}
                className="h-4 w-4 rounded border-gray-300 text-red-600 focus:ring-red-500"
              />
              <span className="font-medium text-red-600">
                Mark as Emergency
              </span>
            </label>
            <div className="flex gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate("/nurse")}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Adding..." : "Add Patient"}
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  );
}
