import { useState } from "react";
import type { Patient } from "@vox/shared-types";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/ui/form-field";
import { PatientInfoCard } from "@/components/shared/PatientInfoCard";
import { VitalsDisplay } from "@/components/shared/VitalsDisplay";
import { SymptomsDisplay } from "@/components/shared/SymptomsDisplay";
import { Pencil } from "lucide-react";
import { patientApi } from "@/services/api";

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

interface PatientDetailDialogProps {
  patient: Patient | null;
  open: boolean;
  onClose: () => void;
  onPatientUpdated?: (patient: Patient) => void;
}

export function PatientDetailDialog({
  patient,
  open,
  onClose,
  onPatientUpdated,
}: PatientDetailDialogProps) {
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  const [name, setName] = useState("");
  const [dob, setDob] = useState("");
  const [gender, setGender] = useState("");
  const [phone, setPhone] = useState("");
  const [bloodGroup, setBloodGroup] = useState("");
  const [emergencyContact, setEmergencyContact] = useState("");

  if (!patient) return null;

  function startEditing() {
    if (!patient) return;
    setName(patient.name);
    setDob(patient.dob ? patient.dob.slice(0, 10) : "");
    setGender(patient.gender || "");
    setPhone(patient.phone || "");
    setBloodGroup(patient.bloodGroup || "");
    setEmergencyContact(patient.emergencyContact || "");
    setSaveError("");
    setEditing(true);
  }

  async function handleSave() {
    if (!patient) return;
    setSaving(true);
    setSaveError("");
    try {
      const updated = await patientApi.update(patient.id, {
        name,
        dob: dob || undefined,
        gender,
        phone,
        bloodGroup,
        emergencyContact,
      });
      setEditing(false);
      onPatientUpdated?.(updated);
    } catch (err: any) {
      setSaveError(err.response?.data?.message || "Failed to update");
    } finally {
      setSaving(false);
    }
  }

  function handleClose() {
    setEditing(false);
    onClose();
  }

  const inputClass = "w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary";
  const selectClass = "flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-h-[85vh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <div>
              <DialogTitle>Patient Details</DialogTitle>
              <DialogDescription>
                {editing ? `Editing ${patient.name}` : `Full details for ${patient.name}`}
              </DialogDescription>
            </div>
            {!editing && (
              <Button variant="outline" size="sm" onClick={startEditing}>
                <Pencil className="mr-1.5 h-3.5 w-3.5" />
                Edit
              </Button>
            )}
          </div>
        </DialogHeader>

        {editing ? (
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Full Name" htmlFor="edit-name">
                <Input
                  id="edit-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </FormField>
              <FormField label="Date of Birth" htmlFor="edit-dob">
                <Input
                  id="edit-dob"
                  type="date"
                  value={dob}
                  onChange={(e) => setDob(e.target.value)}
                />
              </FormField>
              <FormField label="Gender" htmlFor="edit-gender">
                <select
                  id="edit-gender"
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                  className={selectClass}
                >
                  <option value="">Select gender</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </FormField>
              <FormField label="Phone" htmlFor="edit-phone">
                <Input
                  id="edit-phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 XXXXX XXXXX"
                />
              </FormField>
              <FormField label="Blood Group" htmlFor="edit-bloodGroup">
                <select
                  id="edit-bloodGroup"
                  value={bloodGroup}
                  onChange={(e) => setBloodGroup(e.target.value)}
                  className={selectClass}
                >
                  <option value="">Select blood group</option>
                  {BLOOD_GROUPS.map((bg) => (
                    <option key={bg} value={bg}>{bg}</option>
                  ))}
                </select>
              </FormField>
              <FormField label="Emergency Contact" htmlFor="edit-emergency">
                <Input
                  id="edit-emergency"
                  value={emergencyContact}
                  onChange={(e) => setEmergencyContact(e.target.value)}
                  placeholder="+91 XXXXX XXXXX"
                />
              </FormField>
            </div>

            {saveError && (
              <p className="text-sm text-red-500">{saveError}</p>
            )}

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setEditing(false)} disabled={saving}>
                Cancel
              </Button>
              <Button onClick={handleSave} disabled={saving}>
                {saving ? "Saving..." : "Save Changes"}
              </Button>
            </div>
          </div>
        ) : (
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
        )}
      </DialogContent>
    </Dialog>
  );
}
