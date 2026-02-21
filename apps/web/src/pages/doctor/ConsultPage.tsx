import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, Sparkles } from "lucide-react";
import type { IcdCode } from "@vox/shared-types";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/shared/PageHeader";
import { PatientInfoCard } from "@/components/shared/PatientInfoCard";
import { VitalsDisplay } from "@/components/shared/VitalsDisplay";
import { SymptomsDisplay } from "@/components/shared/SymptomsDisplay";
import { EmptyState } from "@/components/shared/EmptyState";
import { TranscriptPanel } from "@/components/doctor/TranscriptPanel";
import { SOAPEditor } from "@/components/doctor/SOAPEditor";
import { ICDSuggestions } from "@/components/doctor/ICDSuggestions";
import { ConsultActions } from "@/components/doctor/ConsultActions";
import { usePatient } from "@/hooks/usePatient";
import { useConsult } from "@/hooks/useConsult";
import { useAiAnalyze } from "@/hooks/useAiAnalyze";

export default function ConsultPage() {
  const { patientId } = useParams<{ patientId: string }>();
  const navigate = useNavigate();

  const { patient, isLoading: patientLoading } = usePatient(patientId);
  const { consult, createConsult, updateConsult, isLoading: consultLoading } = useConsult();
  const { analyze, isAnalyzing } = useAiAnalyze();

  const [transcript, setTranscript] = useState("");
  const [soap, setSoap] = useState({
    subjective: "",
    objective: "",
    assessment: "",
    plan: "",
  });
  const [icdSuggestions, setIcdSuggestions] = useState<IcdCode[]>([]);
  const [selectedIcds, setSelectedIcds] = useState<IcdCode[]>([]);
  const [patientSummary, setPatientSummary] = useState("");
  const [followUpDate, setFollowUpDate] = useState("");

  // Initialize transcript from patient vitals once loaded
  useEffect(() => {
    if (patient?.vitals && !transcript) {
      setTranscript(
        `Patient presents with: ${patient.vitals.symptoms.join(", ")}. ${patient.vitals.notes || ""}`
      );
    }
  }, [patient]);

  // Create consult record when patient loads (ref guard prevents double-fire in React 18 strict mode)
  const creatingRef = useRef(false);
  useEffect(() => {
    if (patient && !consult && patientId && !creatingRef.current) {
      creatingRef.current = true;
      createConsult(patientId).catch(() => {
        creatingRef.current = false;
      });
    }
  }, [patient, consult, patientId]);

  if (patientLoading) {
    return (
      <div className="flex items-center justify-center py-12 text-muted-foreground">
        Loading patient data...
      </div>
    );
  }

  if (!patient) {
    return (
      <div className="space-y-6">
        <Button variant="ghost" onClick={() => navigate("/doctor")}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Dashboard
        </Button>
        <EmptyState
          title="Patient not found"
          description="The patient you're looking for doesn't exist."
        />
      </div>
    );
  }

  async function handleAnalyze() {
    try {
      const result = await analyze({
        transcript,
        symptoms: patient!.vitals?.symptoms || [],
        vitals: patient!.vitals
          ? {
              bloodPressure: patient!.vitals.bloodPressure,
              heartRate: patient!.vitals.heartRate,
              temperature: patient!.vitals.temperature,
              oxygenSat: patient!.vitals.oxygenSat,
              bloodGlucose: patient!.vitals.bloodGlucose,
            }
          : undefined,
      });
      setSoap(result.soap);
      setIcdSuggestions(result.icdSuggestions);
    } catch {
      // error handled by hook
    }
  }

  function handleToggleIcd(code: IcdCode) {
    setSelectedIcds((prev) => {
      const exists = prev.some((c) => c.code === code.code);
      if (exists) return prev.filter((c) => c.code !== code.code);
      return [...prev, code];
    });
  }

  async function handleFinalize() {
    if (!consult) return;
    try {
      await updateConsult(consult.id, {
        transcript,
        soapSubjective: soap.subjective,
        soapObjective: soap.objective,
        soapAssessment: soap.assessment,
        soapPlan: soap.plan,
        icdCodes: selectedIcds,
        patientSummary: patientSummary || undefined,
        followUpDate: followUpDate || undefined,
        finalized: true,
      });
      navigate("/doctor");
    } catch {
      // error handled by hook
    }
  }

  const canFinalize =
    !!consult &&
    soap.subjective.trim() !== "" &&
    soap.assessment.trim() !== "" &&
    soap.plan.trim() !== "" &&
    !consultLoading;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate("/doctor")}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <PageHeader
          title={`Consultation — ${patient.name}`}
          subtitle="Review patient data, analyze, and finalize"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
        {/* Left column: Patient info */}
        <div className="space-y-4">
          <PatientInfoCard patient={patient} />
          {patient.vitals && <VitalsDisplay vitals={patient.vitals} />}
          {patient.vitals && patient.vitals.symptoms.length > 0 && (
            <SymptomsDisplay symptoms={patient.vitals.symptoms} />
          )}
        </div>

        {/* Right column: Consult workflow */}
        <div className="space-y-4">
          <TranscriptPanel
            transcript={transcript}
            onChange={setTranscript}
          />

          <Button
            onClick={handleAnalyze}
            disabled={isAnalyzing || !transcript.trim()}
            variant="outline"
            className="w-full"
          >
            <Sparkles className="mr-2 h-4 w-4" />
            {isAnalyzing ? "Analyzing..." : "Analyze with AI"}
          </Button>

          <SOAPEditor
            values={soap}
            onChange={(field, value) =>
              setSoap((prev) => ({ ...prev, [field]: value }))
            }
          />

          <ICDSuggestions
            suggestions={icdSuggestions}
            selected={selectedIcds}
            onToggle={handleToggleIcd}
          />

          <ConsultActions
            patientSummary={patientSummary}
            followUpDate={followUpDate}
            onSummaryChange={setPatientSummary}
            onFollowUpChange={setFollowUpDate}
            onFinalize={handleFinalize}
            canFinalize={canFinalize}
          />
        </div>
      </div>
    </div>
  );
}
