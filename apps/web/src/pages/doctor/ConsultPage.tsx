import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, Sparkles, ClipboardCheck, Search, Loader2 } from "lucide-react";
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
import { DiseaseSuggestionPanel } from "@/components/doctor/DiseaseSuggestionPanel";
import { usePatient } from "@/hooks/usePatient";
import { useConsult } from "@/hooks/useConsult";
import { useAiAnalyze } from "@/hooks/useAiAnalyze";
import { useSuggestPipeline } from "@/hooks/useSuggestPipeline";

export default function ConsultPage() {
  const { patientId } = useParams<{ patientId: string }>();
  const navigate = useNavigate();

  const { patient, isLoading: patientLoading } = usePatient(patientId);
  const { consult, createConsult, updateConsult, isLoading: consultLoading } = useConsult();
  const { analyze, isAnalyzing } = useAiAnalyze();
  const {
    suggestDiseases,
    confirmDiseases,
    isSuggesting,
    isConfirming,
    suggestResult,
    suggestError,
  } = useSuggestPipeline();

  const [transcript, setTranscript] = useState("");
  const [soap, setSoap] = useState({
    subjective: "",
    objective: "",
    assessment: "",
    plan: "",
  });
  const [cleanedSymptoms, setCleanedSymptoms] = useState<string[]>([]);
  const [icdSuggestions, setIcdSuggestions] = useState<IcdCode[]>([]);
  const [selectedIcds, setSelectedIcds] = useState<IcdCode[]>([]);
  const [patientSummary, setPatientSummary] = useState("");
  const [isFollowUpEnabled, setIsFollowUpEnabled] = useState(false);
  const [followUpDate, setFollowUpDate] = useState("");

  const initialStatusRef = useRef<string>("WAITING");
  const finalizedRef = useRef(false);

  // Initialize transcript from patient vitals once loaded
  useEffect(() => {
    if (patient?.vitals && !transcript) {
      setTranscript(
        `Patient presents with: ${patient.vitals.symptoms.join(", ")}. ${patient.vitals.notes || ""}`
      );
    }
  }, [patient]);

  useEffect(() => {
    if (patient && patient.status !== "IN_CONSULT" && initialStatusRef.current === "WAITING") {
      initialStatusRef.current = patient.status;
    }
  }, [patient]);

  const creatingRef = useRef(false);
  useEffect(() => {
    if (patient && !consult && patientId && !creatingRef.current) {
      creatingRef.current = true;
      createConsult(patientId).catch(() => {
        creatingRef.current = false;
      });
    }
  }, [patient, consult, patientId]);

  // Handle SPA navigation out
  useEffect(() => {
    return () => {
      if (!finalizedRef.current && creatingRef.current && patientId) {
        const revertTo = initialStatusRef.current === "EMERGENCY" ? "EMERGENCY" : "WAITING";
        const token = localStorage.getItem("token");
        fetch(`/api/patients/${patientId}/status`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({ status: revertTo }),
          keepalive: true,
        }).catch(() => { });
      }
    };
  }, [patientId]);

  // Handle browser tab closing or hard refresh
  useEffect(() => {
    const handleBeforeUnload = () => {
      if (!finalizedRef.current && creatingRef.current && patientId) {
        const revertTo = initialStatusRef.current === "EMERGENCY" ? "EMERGENCY" : "WAITING";
        const token = localStorage.getItem("token");
        fetch(`/api/patients/${patientId}/status`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({ status: revertTo }),
          keepalive: true,
        }).catch(() => { });
      }
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [patientId]);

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
      setCleanedSymptoms(result.cleanedSymptoms || []);
      setSoap(result.soap);
      setIcdSuggestions(result.icdSuggestions);
    } catch {
      // error handled by hook
    }
  }

  async function handleSuggestDiseases() {
    try {
      await suggestDiseases(cleanedSymptoms.join(", "));
    } catch {
      // error handled by hook
    }
  }

  function handleApplyDiseases(diseases: { code: string; description: string }[]) {
    // Merge into ICD suggestions (avoid duplicates)
    const existingCodes = new Set(icdSuggestions.map((s) => s.code));
    const newSuggestions = diseases
      .filter((d) => !existingCodes.has(d.code))
      .map((d) => ({ code: d.code, description: d.description }));
    setIcdSuggestions((prev) => [...prev, ...newSuggestions]);

    // Also add to selected ICDs (avoid duplicates)
    const existingSelected = new Set(selectedIcds.map((s) => s.code));
    const newSelected = diseases
      .filter((d) => !existingSelected.has(d.code))
      .map((d) => ({ code: d.code, description: d.description }));
    setSelectedIcds((prev) => [...prev, ...newSelected]);
  }

  async function handleGenerateEmr(selectedIcdCodes: string[]) {
    if (!suggestResult) return;
    try {
      await confirmDiseases(
        suggestResult.session_id,
        selectedIcdCodes,
        patient
          ? { name: patient.name, id: patient.id, gender: patient.gender }
          : undefined,
        patient?.vitals
          ? {
            bloodPressure: patient.vitals.bloodPressure,
            heartRate: patient.vitals.heartRate,
            temperature: patient.vitals.temperature,
            oxygenSat: patient.vitals.oxygenSat,
          }
          : undefined,
      );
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
        followUpDate: isFollowUpEnabled && followUpDate ? followUpDate : undefined,
        finalized: true,
      });
      finalizedRef.current = true;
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
    (!isFollowUpEnabled || followUpDate.trim() !== "") &&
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

          {cleanedSymptoms.length > 0 && (
            <div className="rounded-lg border border-primary/20 bg-primary/5 p-4">
              <div className="mb-2 flex items-center gap-2 text-sm font-medium text-primary">
                <ClipboardCheck className="h-4 w-4" />
                Identified Symptoms
              </div>
              <div className="flex flex-wrap gap-2">
                {cleanedSymptoms.map((symptom, i) => (
                  <span
                    key={i}
                    className="inline-flex items-center rounded-full border border-primary/30 bg-white px-3 py-1 text-sm text-gray-800"
                  >
                    {symptom}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Disease Suggestion Pipeline */}
          {cleanedSymptoms.length > 0 && !suggestResult && (
            <Button
              onClick={handleSuggestDiseases}
              disabled={isSuggesting}
              variant="outline"
              className="w-full"
            >
              {isSuggesting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Analyzing diseases... (this may take a moment)
                </>
              ) : (
                <>
                  <Search className="mr-2 h-4 w-4" />
                  Get Disease Suggestions
                </>
              )}
            </Button>
          )}

          {suggestError && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
              {suggestError}
            </div>
          )}

          {suggestResult && (
            <DiseaseSuggestionPanel
              result={suggestResult}
              onApplySelected={handleApplyDiseases}
              onGenerateEmr={handleGenerateEmr}
              isConfirming={isConfirming}
            />
          )}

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
            isFollowUpEnabled={isFollowUpEnabled}
            onSummaryChange={setPatientSummary}
            onFollowUpChange={setFollowUpDate}
            onFollowUpToggle={setIsFollowUpEnabled}
            onFinalize={handleFinalize}
            canFinalize={canFinalize}
          />
        </div>
      </div>
    </div>
  );
}
